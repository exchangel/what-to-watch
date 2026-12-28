import time

import requests

API = "https://api.themoviedb.org/3"


class Tmdb:
    def __init__(self, token: str):
        self.session = requests.Session()
        self.session.headers["Authorization"] = f"Bearer {token}"

    def get(self, path: str, **params) -> dict | None:
        for attempt in range(4):
            res = self.session.get(API + path, params=params, timeout=30)
            if res.status_code == 404:
                return None
            if res.status_code == 429:
                time.sleep(2**attempt)
                continue
            res.raise_for_status()
            return res.json()
        raise RuntimeError(f"TMDB kept rate limiting {path}")

    def well_known_ids(self, min_votes: int, limit: int) -> list[int]:
        """Films with at least min_votes, most voted first.

        Discover stops at 500 pages, so the years are walked in small ranges.
        """
        found: dict[int, int] = {}
        this_year = time.gmtime().tm_year
        ranges = [(1900, 1949), (1950, 1969), (1970, 1979), (1980, 1989)]
        ranges += [(y, y) for y in range(1990, this_year + 1)]

        for start, end in ranges:
            page, pages = 1, 1
            while page <= min(pages, 500):
                data = self.get(
                    "/discover/movie",
                    sort_by="vote_count.desc",
                    include_adult="false",
                    **{
                        "vote_count.gte": min_votes,
                        "primary_release_date.gte": f"{start}-01-01",
                        "primary_release_date.lte": f"{end}-12-31",
                    },
                    page=page,
                )
                pages = data["total_pages"]
                for film in data["results"]:
                    found[film["id"]] = film["vote_count"]
                page += 1

        ranked = sorted(found, key=found.get, reverse=True)
        return ranked[:limit]

    def film(self, tmdb_id: int) -> dict | None:
        movie = self.get(f"/movie/{tmdb_id}", append_to_response="credits,keywords")
        if not movie:
            return None
        crew = movie["credits"]["crew"]
        return {
            "tmdbId": movie["id"],
            "imdbId": movie.get("imdb_id") or None,
            "title": movie["title"],
            "year": int(movie["release_date"][:4]) if movie.get("release_date") else None,
            "runtime": movie.get("runtime") or None,
            "genres": [g["name"] for g in movie["genres"]],
            "countries": [c["iso_3166_1"] for c in movie["production_countries"]],
            "language": movie["original_language"],
            "directors": [c["name"] for c in crew if c["job"] == "Director"],
            "cast": [c["name"] for c in movie["credits"]["cast"][:5]],
            "poster": movie.get("poster_path"),
            # only used to build embeddings, not shipped to the site.
            "overview": movie.get("overview") or "",
            "keywords": [k["name"] for k in movie["keywords"]["keywords"]],
            "tmdbVotes": movie["vote_count"],
        }
