import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { NotAnExportError, parseExport } from './letterboxd-zip';

function makeZip(files: Record<string, string>) {
	return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}

const watched = `Date,Name,Year,Letterboxd URI
2023-01-10,Dune,2021,https://boxd.it/abc
2022-05-02,"Paris, Texas",1984,https://boxd.it/def
`;

describe('parseExport', () => {
	it('merges watched, diary, ratings, likes and watchlist', () => {
		const zip = makeZip({
			'watched.csv': watched,
			'diary.csv': `Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date
2024-03-01,Dune,2021,https://boxd.it/diary1,4.5,Yes,,2024-02-28
`,
			'ratings.csv': `Date,Name,Year,Letterboxd URI,Rating
2024-03-01,Dune,2021,https://boxd.it/abc,4.5
`,
			'likes/films.csv': `Date,Name,Year,Letterboxd URI
2024-03-01,Dune,2021,https://boxd.it/abc
`,
			'watchlist.csv': `Date,Name,Year,Letterboxd URI
2020-07-07,Stalker,1979,https://boxd.it/ghi
`
		});

		const entries = parseExport(zip);
		expect(entries).toHaveLength(3);

		const dune = entries.find((e) => e.name === 'Dune')!;
		expect(dune).toMatchObject({
			year: 2021,
			uri: 'https://boxd.it/abc',
			watched: true,
			watchedDate: '2024-02-28',
			rating: 4.5,
			liked: true,
			rewatch: true,
			inWatchlist: false
		});

		expect(entries.find((e) => e.name === 'Paris, Texas')?.watched).toBe(true);
		expect(entries.find((e) => e.name === 'Stalker')).toMatchObject({
			watched: false,
			inWatchlist: true,
			watchlistAdded: '2020-07-07'
		});
	});

	it('works when the files sit inside a folder', () => {
		const entries = parseExport(makeZip({ 'letterboxd-me/watched.csv': watched }));
		expect(entries).toHaveLength(2);
	});

	it('ignores the deleted folder', () => {
		const zip = makeZip({
			'watched.csv': watched,
			'deleted/watchlist.csv': `Date,Name,Year,Letterboxd URI
2020-01-01,Gone,2000,https://boxd.it/x
`
		});
		expect(parseExport(zip).map((e) => e.name)).not.toContain('Gone');
	});

	it('rejects files that are not an export', () => {
		expect(() => parseExport(strToU8('hello'))).toThrow(NotAnExportError);
		expect(() => parseExport(makeZip({ 'notes.csv': 'a,b\n1,2\n' }))).toThrow(NotAnExportError);
	});
});
