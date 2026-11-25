export interface DiaryEntry {
	tmdbId: number;
	title: string;
	year: number | null;
	watchedDate: string | null;
	rating: number | null;
	rewatch: boolean;
	liked: boolean;
}

const ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'"
};

function decode(text: string): string {
	return text
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
		.replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
		.replace(/&(\w+);/g, (match, name: string) => ENTITIES[name] ?? match);
}

function tag(item: string, name: string): string | null {
	const match = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
	return match ? decode(match[1]).trim() : null;
}

// Workers have no DOMParser, and the feed is simple enough to read with a few regexes.
export function parseDiaryFeed(xml: string): DiaryEntry[] {
	const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
	return items.flatMap((item) => {
		// List and review items have no film id.
		const tmdbId = Number(tag(item, 'tmdb:movieId'));
		if (!tmdbId) return [];
		return [
			{
				tmdbId,
				title: tag(item, 'letterboxd:filmTitle') ?? '',
				year: Number(tag(item, 'letterboxd:filmYear')) || null,
				watchedDate: tag(item, 'letterboxd:watchedDate'),
				rating: Number(tag(item, 'letterboxd:memberRating')) || null,
				rewatch: tag(item, 'letterboxd:rewatch') === 'Yes',
				liked: tag(item, 'letterboxd:memberLike') === 'Yes'
			}
		];
	});
}

export const USERNAME = /^[A-Za-z0-9_]{2,40}$/;

export async function fetchDiary(username: string): Promise<DiaryEntry[] | undefined> {
	const res = await fetch(`https://letterboxd.com/${username}/rss/`, {
		headers: { 'User-Agent': 'Mozilla/5.0 (compatible; what-to-watch)' }
	});
	if (res.status === 404) return undefined;
	if (!res.ok) throw new Error(`Letterboxd RSS ${res.status}`);
	return parseDiaryFeed(await res.text());
}
