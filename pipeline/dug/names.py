"""Turn Street Manager's shouting into names a person would use."""

import re
from functools import cache

SMALL = {
    'and', 'at', 'by', 'cum', 'de', 'for', 'from', 'in', 'into', 'la', 'le', 'near', 'next', 'of',
    'off', 'on', 'or', 'over', 'the', 'to', 'under', 'upon', 'via', 'with',
}  # fmt: skip
ACRONYMS = {'UK', 'NE', 'NW', 'SE', 'SW'}
NUMERAL = re.compile(r'(?=[IVX])(X{0,2})(IX|IV|V?I{0,3})')
ROAD = re.compile(r'[A-Z]{1,3}\d+[A-Z]?(\([A-Z]\))?')
LEGAL = re.compile(r'[\[(].*|\b(ltd|limited|plc|inc)\b\.?', re.I)
COUNCIL = re.compile(
    r'^(London Borough|Royal Borough|City) of (?!London)|^Metro (?=West)'
    r'| (Metropolitan )?(County|City|Borough|District)? ?(Metropolitan District )?Council$'
    r'| Corporation$|\s*\(.*\)$'
)


def word(text, first):
    upper = text.upper()
    if ROAD.fullmatch(upper) or upper in ACRONYMS or (NUMERAL.fullmatch(upper) and not first):
        return upper
    if not first and text.lower() in SMALL:
        return text.lower()
    lower = re.sub(
        r"^(o'|d'|mc)?(\w)", lambda m: (m[1] or '').capitalize() + m[2].upper(), text.lower()
    )
    return re.sub(r'(?<=[(/&.])\w', lambda m: m[0].upper(), lower)


@cache
def tidy(name):
    """PRINCESS CRESCENT to Princess Crescent. Names already in mixed case are left be."""
    name = ' '.join((name or '').split())
    if not name.isupper():
        return name
    parts = re.split(r'([ -])', name)
    return ''.join(p if p in ' -' else word(p, i == 0) for i, p in enumerate(parts))


@cache
def company(name):
    return ' '.join(LEGAL.sub('', tidy(name)).split()).strip(' -,')


@cache
def council(name):
    return COUNCIL.sub('', tidy(name).replace(' & ', ' and ').replace('St. ', 'St ')).strip()


@cache
def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace("'", '').replace('&', 'and')).strip('-')
