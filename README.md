# What to Watch

A small site that looks at your Letterboxd history and suggests what to watch tonight.

Your data stays in your browser. There are no accounts. The server side only builds a shared film catalog and proxies a couple of APIs that can't be called from the browser directly.

## How picks work

Every film in the catalog gets a vector built from its genres, keywords, plot summary and director, so films that are alike end up close together. The site compares those with the films you rated well (measured against your own average rating), pushes away from ones you rated low or threw in the trash, adds a bit for good IMDb and Letterboxd scores and for films on your watchlist, and then picks three that aren't too much alike.

If you name a few films under "More like", the picks follow those films instead of your whole history.

## Layout

- `web/` - the site (SvelteKit, static build)
- `worker/` - a Cloudflare Worker that matches films on TMDB and reads Letterboxd diary feeds
- `pipeline/` - Python scripts that build the catalog, its ratings and the film vectors

## Running locally

```sh
cd web
npm install
npm run dev
```

Other useful commands, all from `web/`:

```sh
npm run check   # type check
npm run lint
npm test
npm run build   # static output goes to web/build
```

The catalog isn't in the repo, so locally the site runs without it: your own films work, picks and the "Not seen yet" list don't.

For the pipeline:

```sh
cd pipeline
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
ruff check
pytest
```

## Deploying

- Every push to `main` that touches `web/` builds the site and deploys it to Cloudflare as a static-assets Worker (`web/wrangler.jsonc`, `.github/workflows/deploy.yml`).
- Pushes that touch `worker/` deploy the API Worker (`.github/workflows/worker.yml`).
- Once a day `.github/workflows/catalog.yml` rebuilds the catalog and the vectors, keeps them on the `data` branch and redeploys the site with them.

Repo secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `TMDB_TOKEN`. The API Worker needs the same TMDB token, set with `wrangler secret put TMDB_TOKEN`.

## Data sources

- Film data and posters come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
- IMDb ratings come from the [IMDb datasets](https://developer.imdb.com/non-commercial-datasets/).
- Letterboxd averages are read from public film pages, and your diary from your public Letterboxd RSS feed.
