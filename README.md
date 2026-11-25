# What to Watch

A small site that looks at your Letterboxd history and suggests what to watch tonight.

Your data stays in your browser. There are no accounts. The server side only builds a shared film catalog and proxies a couple of APIs that can't be called from the browser directly.

Still a work in progress.

## Layout

- `web/` - the site (SvelteKit, static build)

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

## Deploying

Every push to `main` builds the site and deploys it to Cloudflare as a static-assets Worker (see `web/wrangler.jsonc` and `.github/workflows/deploy.yml`). The workflow needs two repo secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Data sources

Film data and posters come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
