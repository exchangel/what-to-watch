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

export type ListedFilm = Film & UserFilm;
