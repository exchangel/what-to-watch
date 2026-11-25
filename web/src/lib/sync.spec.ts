import { expect, it } from 'vitest';
import type { DiaryEntry } from './api';
import { mergeDiaryEntry } from './sync';
import type { UserFilm } from './types';

const entry = (over: Partial<DiaryEntry> = {}): DiaryEntry => ({
	tmdbId: 1,
	title: 'Stalker',
	year: 1979,
	watchedDate: '2024-05-01',
	rating: 4.5,
	rewatch: false,
	liked: false,
	...over
});

const existing: UserFilm = {
	tmdbId: 1,
	watched: false,
	watchedDate: null,
	rating: null,
	liked: true,
	rewatch: false,
	inWatchlist: true,
	watchlistAdded: '2020-01-01',
	source: 'zip'
};

it('creates a watched film from a diary entry', () => {
	expect(mergeDiaryEntry(entry())).toMatchObject({
		watched: true,
		watchedDate: '2024-05-01',
		rating: 4.5,
		source: 'rss'
	});
});

it('moves a watchlist film to watched and keeps the like', () => {
	expect(mergeDiaryEntry(entry(), existing)).toMatchObject({
		watched: true,
		inWatchlist: false,
		liked: true,
		watchlistAdded: '2020-01-01',
		source: 'zip'
	});
});

it('keeps the older rating when an unrated rewatch comes in', () => {
	const rated = { ...existing, watched: true, watchedDate: '2023-01-01', rating: 5 };
	expect(mergeDiaryEntry(entry({ rating: null, rewatch: true }), rated)).toMatchObject({
		rating: 5,
		rewatch: true,
		watchedDate: '2024-05-01'
	});
});

it('does not let an old diary entry override a newer one', () => {
	const newer = { ...existing, watched: true, watchedDate: '2025-01-01', rating: 3 };
	expect(mergeDiaryEntry(entry(), newer)).toMatchObject({ watchedDate: '2025-01-01', rating: 3 });
});
