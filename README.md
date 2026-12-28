![what to watch](docs/cover.png)

# what to watch

Too many films on the list, no idea what to watch tonight. This looks at your Letterboxd history
and picks three films that fit you.

Your data stays in your browser. There are no accounts.

## How it picks

Every film is described by its genres, keywords, plot and director. The site looks for films close
to the ones you rated well, stays away from the ones you rated low or threw in the trash, and adds
a little for good ratings and for films on your watchlist. The three picks are kept different from
each other.

You can also name up to five films under "More like" and get picks close to those.

It can be added to a phone's home screen and works offline. To use the same films on two devices,
link them with a QR code. What they share is encrypted in the browser first.

## Run it

```sh
cd web
npm install
npm run dev
npm test
```

The film catalog is not in the repo. Without it your own films show up, but there are no picks.

## Where things are

| Folder      | What is in it                                                                |
| ----------- | ---------------------------------------------------------------------------- |
| `web/`      | the site, SvelteKit                                                          |
| `worker/`   | a Cloudflare Worker that finds films, reads diaries and links devices        |
| `pipeline/` | Python that builds the catalog, the ratings and the film descriptions        |

A push to `main` deploys what changed. The catalog is rebuilt once a day and kept on the `data`
branch. The repo needs the secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and
`TMDB_TOKEN`; the Worker needs `TMDB_TOKEN` too (`wrangler secret put TMDB_TOKEN`).

## Where the data comes from

- Film data and posters: [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is
  not endorsed or certified by TMDB.
- IMDb ratings: the [IMDb datasets](https://developer.imdb.com/non-commercial-datasets/).
- Letterboxd averages: public film pages. Your diary: your public RSS feed.

## License

MIT, see `LICENSE`.
