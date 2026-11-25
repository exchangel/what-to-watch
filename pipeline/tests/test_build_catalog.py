from datetime import date, timedelta

import build_catalog
import ratings
from build_catalog import pick_work, to_public, update_letterboxd


def days_ago(n: int) -> str:
    return (date.today() - timedelta(days=n)).isoformat()


def test_pick_work_does_missing_first_then_oldest():
    cache = {
        "a": {"fetched": days_ago(1)},
        "b": {"fetched": days_ago(100)},
        "c": {"fetched": days_ago(200)},
    }
    keys = ["a", "b", "c", "d", "e"]
    assert pick_work(keys, cache, stale_days=30, limit=10) == ["d", "e", "c", "b"]
    assert pick_work(keys, cache, stale_days=30, limit=3) == ["d", "e", "c"]


def test_to_public_merges_ratings_and_drops_private_fields():
    film = {
        "tmdbId": 1398,
        "imdbId": "tt0079944",
        "title": "Stalker",
        "year": 1979,
        "runtime": 162,
        "genres": ["Drama"],
        "countries": ["SU"],
        "language": "ru",
        "directors": ["Andrei Tarkovsky"],
        "cast": [],
        "poster": "/x.jpg",
        "overview": "long text",
        "keywords": ["zone"],
        "tmdbVotes": 2000,
        "fetched": days_ago(1),
    }
    public = to_public(
        film,
        imdb={"tt0079944": (8.0, 150000)},
        rt={"tt0079944": {"rt": 100, "fetched": days_ago(1)}},
        lb={"1398": {"rating": 4.39, "votes": 420111, "slug": "stalker", "fetched": days_ago(1)}},
    )
    assert public["imdbRating"] == 8.0
    assert public["imdbVotes"] == 150000
    assert public["rt"] == 100
    assert public["lbRating"] == 4.39
    assert public["lbSlug"] == "stalker"
    assert "overview" not in public and "fetched" not in public


def test_to_public_without_ratings():
    film = {key: None for key in ["tmdbId", "imdbId", "title", "year", "runtime", "poster"]}
    film.update(genres=[], countries=[], language="en", directors=[], cast=[])
    public = to_public(film, imdb={}, rt={}, lb={})
    assert public["imdbRating"] is None and public["rt"] is None and public["lbRating"] is None


def test_update_letterboxd_stops_when_blocked(monkeypatch):
    def fake_rating(session, tmdb_id):
        if tmdb_id == 3:
            raise ratings.LetterboxdBlocked("429")
        return {"rating": 4.0, "votes": 10, "slug": f"film-{tmdb_id}"}

    monkeypatch.setattr(ratings, "letterboxd_rating", fake_rating)
    monkeypatch.setattr(build_catalog, "LETTERBOXD_DELAY", 0)
    monkeypatch.setattr(build_catalog, "LETTERBOXD_WORKERS", 1)

    lb = {}
    update_letterboxd(["1", "2", "3", "4"], lb)
    assert sorted(lb) == ["1", "2"]
    assert lb["1"]["rating"] == 4.0
