![what to watch](docs/cover.png)

# what to watch

Too many films on the list, no idea what to watch tonight. This looks at your Letterboxd history
and picks three films that fit you.

**[Open the site](https://what-to-watch.leventb151.workers.dev/)**

| | |
| --- | --- |
| **What it is for** | Stop scrolling and get three films for tonight |
| **Made with** | SvelteKit, TypeScript, Cloudflare Workers, Python (PyTorch, NumPy) |
| **How it works** | Once a day Python turns about 20,000 films into vectors from genres, keywords, plot and director. The browser compares them (cosine similarity) with the films you rated above your own average, takes points off for films close to ones you disliked, and corrects ratings that only a few people gave. The last step keeps the three picks different from each other and never takes two by the same director |
| **Hardest part** | Comparing 20,000 films on a phone. PCA cuts each vector from 384 to 128 numbers and each number is stored in one byte, so the whole file is 2.5 MB |
| **Tests** | Vitest for the ranking, the filters, the Letterboxd import and merging two devices, pytest for the catalog and the vectors. The site and the worker are only deployed when type check and tests pass |
| **Status** | In use, works offline. No accounts, the history stays in the browser |

## More

You can name up to five films under "More like" and get picks close to those.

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

A push to `main` deploys what changed. The catalog is rebuilt once a day and kept in the
GitHub Actions cache. The repo needs the secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and
`TMDB_TOKEN`; the Worker needs `TMDB_TOKEN` too (`wrangler secret put TMDB_TOKEN`).

## Where the data comes from

- Film data and posters: [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is
  not endorsed or certified by TMDB.
- IMDb ratings: the [IMDb datasets](https://developer.imdb.com/non-commercial-datasets/).
- Letterboxd averages: public film pages. Your diary: your public RSS feed.

## License

[MIT](LICENSE) for the code. The film data belongs to the sources above and is not in this repo.
