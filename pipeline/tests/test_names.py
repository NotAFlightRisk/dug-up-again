import pytest

from dug import names


@pytest.mark.parametrize(
    ('recorded', 'tidied'),
    [
        ('PRINCESS CRESCENT', 'Princess Crescent'),
        ("ST JOHN'S  WOOD", "St John's Wood"),
        ('STOKE-ON-TRENT', 'Stoke-on-Trent'),
        ("O'CONNELL WAY", "O'Connell Way"),
        ('A38 NEAR KING GEORGE VI AVENUE', 'A38 near King George VI Avenue'),
        ('Already Nice LANE', 'Already Nice LANE'),
    ],
)
def test_streets_stop_shouting(recorded, tidied):
    assert names.tidy(recorded) == tidied


@pytest.mark.parametrize(
    ('recorded', 'tidied'),
    [
        ('LONDON BOROUGH OF HACKNEY', 'Hackney'),
        ('CITY OF LONDON CORPORATION', 'City of London'),
        ('ST. HELENS COUNCIL', 'St Helens'),
        ('EAST RIDING OF YORKSHIRE COUNCIL', 'East Riding of Yorkshire'),
        ('BATH AND NORTH EAST SOMERSET COUNCIL', 'Bath and North East Somerset'),
    ],
)
def test_councils_lose_their_titles(recorded, tidied):
    assert names.council(recorded) == tidied


def test_companies_lose_the_legal_bits():
    assert names.company('CADENT GAS LIMITED') == 'Cadent Gas'


def test_slugs_are_plain():
    assert names.slug("St John's & St Mark's Road") == 'st-johns-and-st-marks-road'
