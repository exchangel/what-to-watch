import { expect, it } from 'vitest';
import { parseDiaryFeed, USERNAME } from './rss';

const feed = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel>
<item>
	<title>Paris, Texas, 1984 - ★★★★½</title>
	<letterboxd:watchedDate>2024-05-01</letterboxd:watchedDate>
	<letterboxd:rewatch>Yes</letterboxd:rewatch>
	<letterboxd:filmTitle>Paris, Texas</letterboxd:filmTitle>
	<letterboxd:filmYear>1984</letterboxd:filmYear>
	<letterboxd:memberRating>4.5</letterboxd:memberRating>
	<letterboxd:memberLike>Yes</letterboxd:memberLike>
	<tmdb:movieId>655</tmdb:movieId>
	<description><![CDATA[<p>Great.</p>]]></description>
</item>
<item>
	<title>Tom &amp; Jerry, 2021</title>
	<letterboxd:watchedDate>2024-04-02</letterboxd:watchedDate>
	<letterboxd:rewatch>No</letterboxd:rewatch>
	<letterboxd:filmTitle>Tom &amp; Jerry</letterboxd:filmTitle>
	<letterboxd:filmYear>2021</letterboxd:filmYear>
	<tmdb:movieId>587807</tmdb:movieId>
</item>
<item>
	<title>My favourite list</title>
	<description>A list, not a film</description>
</item>
</channel></rss>`;

it('reads diary entries and skips lists', () => {
	expect(parseDiaryFeed(feed)).toEqual([
		{
			tmdbId: 655,
			title: 'Paris, Texas',
			year: 1984,
			watchedDate: '2024-05-01',
			rating: 4.5,
			rewatch: true,
			liked: true
		},
		{
			tmdbId: 587807,
			title: 'Tom & Jerry',
			year: 2021,
			watchedDate: '2024-04-02',
			rating: null,
			rewatch: false,
			liked: false
		}
	]);
});

it('only accepts plain usernames', () => {
	expect(USERNAME.test('some_user1')).toBe(true);
	expect(USERNAME.test('../admin')).toBe(false);
	expect(USERNAME.test('a b')).toBe(false);
});
