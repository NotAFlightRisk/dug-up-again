"""The extracts, in a private bucket or a local folder, which DuckDB treats the same."""

import hashlib
import json
import os
import urllib.request

import duckdb

from dug.extract import KINDS

API = 'https://api.cloudflare.com/client/v4'
STORE = os.environ.get('DUG_STORE', 'store').rstrip('/')
KEEPS = 6 * 60 * 60


def connect(path=':memory:', **config) -> duckdb.DuckDBPyConnection:
    db = duckdb.connect(path, config=config)
    db.execute("set timezone = 'Europe/London'")
    if STORE.startswith('s3://'):
        bucket = STORE.removeprefix('s3://').split('/')[0]
        key, secret, session = credentials(bucket, 'object-read-write')
        account = os.environ['CLOUDFLARE_ACCOUNT_ID']
        db.execute('install httpfs; load httpfs')
        db.execute(
            f"""
            create secret (
              type s3, provider config, scope 's3://{bucket}', region 'auto',
              endpoint '{account}.r2.cloudflarestorage.com', url_style 'path',
              key_id '{key}', secret '{secret}', session_token '{session}'
            )
            """
        )
    else:
        for kind in KINDS:
            os.makedirs(f'{STORE}/{kind}', exist_ok=True)
    return db


def credentials(bucket: str, permission: str) -> tuple[str, str, str]:
    """Keys that only open one bucket and stop working in a few hours"""
    account = os.environ['CLOUDFLARE_ACCOUNT_ID']
    parent = call('/user/tokens/verify')['id']
    made = call(
        f'/accounts/{account}/r2/temp-access-credentials',
        {
            'bucket': bucket,
            'parentAccessKeyId': parent,
            'permission': permission,
            'ttlSeconds': KEEPS,
        },
    )
    return made['accessKeyId'], made['secretAccessKey'], made['sessionToken']


def call(path: str, body: dict | None = None) -> dict:
    request = urllib.request.Request(
        API + path,
        data=json.dumps(body).encode() if body else None,
        headers={
            'Authorization': f'Bearer {os.environ["CLOUDFLARE_API_TOKEN"]}',
            'Content-Type': 'application/json',
        },
    )
    with urllib.request.urlopen(request) as response:
        return json.load(response)['result']


def extract_path(kind: str, month: str, etag: str) -> str:
    """Named after the ETag it came from, so a republished month is a new file"""
    return f'{STORE}/{kind}/{month}.{hashlib.md5(etag.encode()).hexdigest()[:12]}.parquet'


def listed(db: duckdb.DuckDBPyConnection, pattern: str) -> set[str]:
    return {
        file
        for (file,) in db.execute('select file from glob(?)', [f'{STORE}/{pattern}']).fetchall()
    }
