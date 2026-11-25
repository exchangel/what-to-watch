import { expect, it } from 'vitest';
import { parseTmdbId } from './letterboxd';

it('reads the tmdb id from a film page', () => {
	const html = '<body class="film" data-tmdb-type="movie" data-tmdb-id="550">';
	expect(parseTmdbId(html)).toBe(550);
});

it('skips tv entries', () => {
	const html = '<body data-tmdb-type="tv" data-tmdb-id="1399">';
	expect(parseTmdbId(html)).toBeUndefined();
});

it('returns nothing when the id is missing', () => {
	expect(parseTmdbId('<body>')).toBeUndefined();
});
