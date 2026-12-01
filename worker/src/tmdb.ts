import type { SearchResult } from './match';
import { shortSummary } from './summary';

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

interface MovieDetails {
	id: number;
	imdb_id: string | null;
	title: string;
	release_date: string;
	runtime: number | null;
	genres: { name: string }[];
	production_countries: { iso_3166_1: string }[];
	original_language: string;
	poster_path: string | null;
	credits: {
		cast: { name: string }[];
		crew: { name: string; job: string }[];
	};
}

export class TmdbError extends Error {}

async function tmdb<T>(
	path: string,
	token: string,
	params: Record<string, string> = {}
): Promise<T> {
	const url = new URL(`https://api.themoviedb.org/3${path}`);
	for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

	const res = await fetch(url, {
		headers: { Authorization: `Bearer ${token}` }
	});
	if (!res.ok) throw new TmdbError(`TMDB ${res.status} for ${path}`);
	return res.json();
}

export async function searchMovies(
	token: string,
	query: string,
	year?: number
): Promise<SearchResult[]> {
	const params: Record<string, string> = { query, include_adult: 'false' };
	if (year) params.year = String(year);
	const data = await tmdb<{ results: SearchResult[] }>('/search/movie', token, params);
	return data.results;
}

export async function getFilm(token: string, id: number): Promise<Film | undefined> {
	let movie: MovieDetails;
	try {
		movie = await tmdb<MovieDetails>(`/movie/${id}`, token, {
			append_to_response: 'credits'
		});
	} catch (err) {
		if (err instanceof TmdbError && err.message.startsWith('TMDB 404')) return undefined;
		throw err;
	}

	return {
		tmdbId: movie.id,
		imdbId: movie.imdb_id || null,
		title: movie.title,
		year: Number(movie.release_date?.slice(0, 4)) || null,
		runtime: movie.runtime || null,
		genres: movie.genres.map((g) => g.name),
		countries: movie.production_countries.map((c) => c.iso_3166_1),
		language: movie.original_language,
		directors: movie.credits.crew.filter((c) => c.job === 'Director').map((c) => c.name),
		cast: movie.credits.cast.slice(0, 5).map((c) => c.name),
		poster: movie.poster_path
	};
}

/** Undefined when TMDB has no such film, null when it has nothing safe to say about it. */
export async function getSummary(token: string, id: number): Promise<string | null | undefined> {
	try {
		const movie = await tmdb<{ tagline: string | null; overview: string | null }>(
			`/movie/${id}`,
			token
		);
		return shortSummary(movie.tagline, movie.overview);
	} catch (err) {
		if (err instanceof TmdbError && err.message.startsWith('TMDB 404')) return undefined;
		throw err;
	}
}
