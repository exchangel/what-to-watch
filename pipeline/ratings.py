import csv
import gzip
import io
import json
import re

import requests

IMDB_RATINGS = "https://datasets.imdbws.com/title.ratings.tsv.gz"
USER_AGENT = "Mozilla/5.0 (compatible; what-to-watch)"


def imdb_ratings() -> dict[str, tuple[float, int]]:
    """imdb id -> (rating, votes) from the daily IMDb dataset."""
    res = requests.get(IMDB_RATINGS, timeout=120)
    res.raise_for_status()
    text = gzip.decompress(res.content).decode()
    rows = csv.DictReader(io.StringIO(text), delimiter="\t")
    return {r["tconst"]: (float(r["averageRating"]), int(r["numVotes"])) for r in rows}


def parse_omdb_rt(data: dict) -> int | None:
    for rating in data.get("Ratings", []):
        if rating["Source"] == "Rotten Tomatoes":
            return int(rating["Value"].rstrip("%"))
    return None


class OmdbRefused(Exception):
    """The key is wrong, not activated yet, or out of requests for today."""


def rotten_tomatoes(imdb_id: str, api_key: str) -> int | None:
    res = requests.get(
        "https://www.omdbapi.com/", params={"i": imdb_id, "apikey": api_key}, timeout=30
    )
    if res.status_code == 401:
        raise OmdbRefused(res.json().get("Error", res.text))
    res.raise_for_status()
    data = res.json()
    if data.get("Error") == "Request limit reached!":
        raise OmdbRefused(data["Error"])
    return parse_omdb_rt(data)


LD_JSON = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


def parse_letterboxd_page(html: str) -> dict | None:
    """Average rating and count from the JSON-LD block on a film page."""
    match = LD_JSON.search(html)
    if not match:
        return None
    # The JSON is wrapped in /* <![CDATA[ */ comments.
    body = re.sub(r"/\*.*?\*/", "", match.group(1))
    rating = json.loads(body).get("aggregateRating")
    if not rating:
        return None
    return {"rating": rating["ratingValue"], "votes": rating["ratingCount"]}


class LetterboxdBlocked(Exception):
    pass


def letterboxd_rating(session: requests.Session, tmdb_id: int) -> dict | None:
    res = session.get(
        f"https://letterboxd.com/tmdb/{tmdb_id}/",
        headers={"User-Agent": USER_AGENT},
        timeout=30,
    )
    if res.status_code == 404:
        return None
    if res.status_code in (403, 429):
        raise LetterboxdBlocked(str(res.status_code))
    res.raise_for_status()
    page = parse_letterboxd_page(res.text) or {}
    slug = re.search(r"/film/([^/]+)/", res.url)
    return {**page, "slug": slug.group(1) if slug else None}
