from ratings import parse_letterboxd_page, parse_omdb_rt

FILM_PAGE = """<html><head>
<script type="application/ld+json">
/* <![CDATA[ */
{"name":"Stalker","aggregateRating":{"@type":"AggregateRating","ratingValue":4.39,"ratingCount":420111,"worstRating":0.5}}
/* ]]> */
</script></head></html>"""


def test_reads_letterboxd_rating():
    assert parse_letterboxd_page(FILM_PAGE) == {"rating": 4.39, "votes": 420111}


def test_letterboxd_page_without_rating():
    page = FILM_PAGE.replace(
        ',"aggregateRating":{"@type":"AggregateRating","ratingValue":4.39,'
        '"ratingCount":420111,"worstRating":0.5}',
        "",
    )
    assert parse_letterboxd_page(page) is None
    assert parse_letterboxd_page("<html></html>") is None


def test_reads_rotten_tomatoes_from_omdb():
    data = {
        "Ratings": [
            {"Source": "Internet Movie Database", "Value": "8.0/10"},
            {"Source": "Rotten Tomatoes", "Value": "100%"},
        ]
    }
    assert parse_omdb_rt(data) == 100
    assert parse_omdb_rt({"Ratings": []}) is None
