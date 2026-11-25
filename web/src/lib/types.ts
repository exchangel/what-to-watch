export interface Film {
	tmdbId: number;
	imdbId: string | null;
	title: string;
	year: number | null;
	runtime: number | null;
	genres: string[];
	countries: string[];
	language: string;
	directors: string[];
	cast: string[];
	poster: string | null;
}

export interface UserFilm {
	tmdbId: number;
	watched: boolean;
	watchedDate: string | null;
	rating: number | null;
	liked: boolean;
	rewatch: boolean;
	inWatchlist: boolean;
	watchlistAdded: string | null;
	source: 'zip' | 'rss';
}

export interface Ratings {
	imdbRating: number | null;
	imdbVotes: number | null;
	rt: number | null;
	lbRating: number | null;
	lbVotes: number | null;
	lbSlug: string | null;
}

export type CatalogFilm = Film & Ratings;

export type MyFilm = Film & UserFilm;

// What the lists show: a catalog film, plus what the user did with it if anything.
export type ListedFilm = CatalogFilm & Omit<UserFilm, 'source'> & { mine: boolean };
