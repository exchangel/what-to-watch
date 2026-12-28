"""Builds the shared film catalog. Runs daily on GitHub Actions.

    python build_catalog.py <data dir>

Everything fetched is cached in <data dir>/cache, so each run only does the
new and the stale parts. Letterboxd is read slowly within a time limit, so its
scores fill up over a few days, most popular films first.
"""

import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

import requests

import ratings
from tmdb import Tmdb

CATALOG_SIZE = 20_000
MIN_VOTES = 100
FILM_REFRESHES_PER_RUN = 1500
# three readers, each waiting a second between pages: about two pages a second.
LETTERBOXD_WORKERS = 3
LETTERBOXD_DELAY = 1.0
LETTERBOXD_MINUTES = 60
STALE_DAYS = {"films": 60, "letterboxd": 60}

PUBLIC_FIELDS = [
    "tmdbId", "imdbId", "title", "year", "runtime", "genres",
    "countries", "language", "directors", "cast", "poster",
]  # fmt: skip


def log(message: str) -> None:
    print(message, flush=True)


def load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def save(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def pick_work(keys: list[str], cache: dict, stale_days: int, limit: int) -> list[str]:
    """Missing entries first (in the given order), then the oldest ones."""
    cutoff = (date.today() - timedelta(days=stale_days)).isoformat()
    missing = [k for k in keys if k not in cache]
    stale = sorted(
        (k for k in keys if k in cache and cache[k]["fetched"] < cutoff),
        key=lambda k: cache[k]["fetched"],
    )
    return (missing + stale)[:limit]


def to_public(film: dict, imdb: dict, lb: dict) -> dict:
    imdb_rating, imdb_votes = imdb.get(film["imdbId"], (None, None))
    lb_entry = lb.get(str(film["tmdbId"]), {})
    return {
        **{key: film[key] for key in PUBLIC_FIELDS},
        "imdbRating": imdb_rating,
        "imdbVotes": imdb_votes,
        "lbRating": lb_entry.get("rating"),
        "lbVotes": lb_entry.get("votes"),
        "lbSlug": lb_entry.get("slug"),
    }


def update_films(tmdb: Tmdb, ids: list[str], films: dict) -> None:
    missing = sum(1 for i in ids if i not in films)
    todo = pick_work(ids, films, STALE_DAYS["films"], missing + FILM_REFRESHES_PER_RUN)
    log(f"Fetching {len(todo)} films from TMDB ({missing} new)")

    today = date.today().isoformat()
    with ThreadPoolExecutor(max_workers=8) as pool:
        for tmdb_id, film in zip(todo, pool.map(lambda i: tmdb.film(int(i)), todo), strict=True):
            if film:
                films[tmdb_id] = {**film, "fetched": today}


def update_letterboxd(ids: list[str], lb: dict) -> None:
    todo = pick_work(ids, lb, STALE_DAYS["letterboxd"], len(ids))
    log(f"{len(todo)} Letterboxd pages to read, giving it {LETTERBOXD_MINUTES} minutes")

    today = date.today().isoformat()
    deadline = time.monotonic() + LETTERBOXD_MINUTES * 60
    blocked = threading.Event()
    local = threading.local()

    def read(tmdb_id: str) -> bool:
        if blocked.is_set() or time.monotonic() > deadline:
            return False
        if not hasattr(local, "session"):
            local.session = requests.Session()
        try:
            page = ratings.letterboxd_rating(local.session, int(tmdb_id))
            lb[tmdb_id] = {**(page or {}), "fetched": today}
            return True
        except ratings.LetterboxdBlocked as err:
            if not blocked.is_set():
                blocked.set()
                log(f"Letterboxd is refusing requests ({err}), stopping for today")
        except requests.RequestException as err:
            log(f"Letterboxd failed for {tmdb_id}: {err}")
        finally:
            time.sleep(LETTERBOXD_DELAY)
        return False

    with ThreadPoolExecutor(max_workers=LETTERBOXD_WORKERS) as pool:
        done = sum(pool.map(read, todo))
    log(f"Read {done} Letterboxd pages, {len(todo) - done} left for the next run")


def coverage(catalog: list[dict], field: str) -> str:
    have = sum(1 for f in catalog if f[field] is not None)
    return f"{field} {have}/{len(catalog)} ({have / max(len(catalog), 1):.0%})"


def main(data_dir: Path) -> None:
    cache_dir = data_dir / "cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    films = load(cache_dir / "films.json")
    lb = load(cache_dir / "letterboxd.json")

    tmdb = Tmdb(os.environ["TMDB_TOKEN"])
    ids = [str(i) for i in tmdb.well_known_ids(MIN_VOTES, CATALOG_SIZE)]
    log(f"{len(ids)} films make the cut")

    update_films(tmdb, ids, films)
    save(cache_dir / "films.json", films)
    ids = [i for i in ids if i in films]

    update_letterboxd(ids, lb)
    save(cache_dir / "letterboxd.json", lb)

    imdb = ratings.imdb_ratings()
    catalog = [to_public(films[i], imdb, lb) for i in ids]
    save(data_dir / "catalog.json", catalog)

    for field in ("imdbRating", "lbRating"):
        log(coverage(catalog, field))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
