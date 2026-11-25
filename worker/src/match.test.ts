import { describe, expect, it } from 'vitest';
import { normalizeTitle, pickBestMatch, type SearchResult } from './match';

const film = (id: number, title: string, date: string, original = title): SearchResult => ({
	id,
	title,
	original_title: original,
	release_date: date
});

describe('normalizeTitle', () => {
	it('ignores case, accents and punctuation', () => {
		expect(normalizeTitle('Amélie')).toBe('amelie');
		expect(normalizeTitle('Mission: Impossible – Fallout')).toBe('mission impossible fallout');
		expect(normalizeTitle('Fast & Furious')).toBe('fast and furious');
	});
});

describe('pickBestMatch', () => {
	it('prefers the same title in the same year', () => {
		const results = [film(1, 'Dune', '1984-12-14'), film(2, 'Dune', '2021-09-15')];
		expect(pickBestMatch(results, 'Dune', 2021)?.id).toBe(2);
	});

	it('accepts a year that is off by one', () => {
		const results = [film(3, 'Burning', '2018-05-17')];
		expect(pickBestMatch(results, 'Burning', 2019)?.id).toBe(3);
	});

	it('matches on the original title', () => {
		const results = [film(4, 'Spirited Away', '2001-07-20', 'Sen to Chihiro no Kamikakushi')];
		expect(pickBestMatch(results, 'Sen to Chihiro no Kamikakushi', 2001)?.id).toBe(4);
	});

	it('takes a lone result in the right year even if the title differs', () => {
		const results = [film(5, 'Birdman or (The Unexpected Virtue of Ignorance)', '2014-10-17')];
		expect(pickBestMatch(results, 'Birdman', 2014)?.id).toBe(5);
	});

	it('gives up when several results fit and none has the title', () => {
		const results = [film(6, 'Something', '2010-01-01'), film(7, 'Other', '2010-02-01')];
		expect(pickBestMatch(results, 'Missing', 2010)).toBeUndefined();
	});

	it('ignores results far from the year', () => {
		expect(pickBestMatch([film(8, 'Solaris', '1972-03-20')], 'Solaris', 2002)).toBeUndefined();
	});
});
