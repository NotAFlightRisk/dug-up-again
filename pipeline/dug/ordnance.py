"""Ordnance Survey's open data: a line for every street, and a point for every postcode."""

import json
import shutil
import urllib.request
import zipfile
from pathlib import Path

API = 'https://api.os.uk/downloads/v1/products'
FORMATS = {'OpenUSRN': 'GeoPackage', 'CodePointOpen': 'CSV'}


def version(product: str) -> str:
    with urllib.request.urlopen(f'{API}/{product}') as response:
        return json.load(response)['version']


def download(product: str, folder: Path) -> Path:
    target = folder / product
    target.mkdir(parents=True, exist_ok=True)
    url = f'{API}/{product}/downloads?area=GB&format={FORMATS[product]}&redirect'
    zipped = target / 'download.zip'
    with urllib.request.urlopen(url) as response, open(zipped, 'wb') as file:
        shutil.copyfileobj(response, file)
    with zipfile.ZipFile(zipped) as archive:
        archive.extractall(target)
    zipped.unlink()
    return target
