import type { CatalogFilm, Film, ListedFilm, MyFilm, Ratings } from './types';

const NO_RATINGS: Ratings = {
	imdbRating: null,
	imdbVotes: null,
	rt: null,
	lbRating: null,
	lbVotes: null,
	lbSlug: null
};

// The catalog is built daily and shipped next to the site. Locally it usually isn't there.
export async function loadCatalog(): Promise<CatalogFilm[]> {
	try {
		const res = await fetch('/catalog.json');
		return res.ok ? ((await res.json()) as CatalogFilm[]) : [];
	} catch {
		return [];
	}
}

export function withoutRatings(film: CatalogFilm): Film {
	const { imdbRating, imdbVotes, rt, lbRating, lbVotes, lbSlug, ...rest } = film;
	void [imdbRating, imdbVotes, rt, lbRating, lbVotes, lbSlug];
	return rest;
}

function ratingsOf(film: CatalogFilm | undefined): Ratings {
	if (!film) return NO_RATINGS;
	const { imdbRating, imdbVotes, rt, lbRating, lbVotes, lbSlug } = film;
	return { imdbRating, imdbVotes, rt, lbRating, lbVotes, lbSlug };
}

export function combine(myFilms: MyFilm[], catalog: CatalogFilm[]): ListedFilm[] {
	const byId = new Map(catalog.map((f) => [f.tmdbId, f]));
	const mine = new Set(myFilms.map((f) => f.tmdbId));

	const listed: ListedFilm[] = myFilms.map(({ source, ...film }) => {
		void source;
		return { ...film, ...ratingsOf(byId.get(film.tmdbId)), mine: true };
	});

	for (const film of catalog) {
		if (mine.has(film.tmdbId)) continue;
		listed.push({
			...film,
			watched: false,
			watchedDate: null,
			rating: null,
			liked: false,
			rewatch: false,
			inWatchlist: false,
			watchlistAdded: null,
			mine: false
		});
	}
	return listed;
}
