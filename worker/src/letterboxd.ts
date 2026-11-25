const ALLOWED_HOSTS = ['boxd.it', 'letterboxd.com', 'www.letterboxd.com'];

export function parseTmdbId(html: string): number | undefined {
	const type = html.match(/data-tmdb-type="(\w+)"/)?.[1];
	const id = html.match(/data-tmdb-id="(\d+)"/)?.[1];
	if (!id || (type && type !== 'movie')) return undefined;
	return Number(id);
}

// Film pages on Letterboxd carry the TMDB id, so a boxd.it link can be turned into an exact match.
export async function tmdbIdFromLetterboxd(uri: string): Promise<number | undefined> {
	let url: URL;
	try {
		url = new URL(uri);
	} catch {
		return undefined;
	}
	if (url.protocol !== 'https:' || !ALLOWED_HOSTS.includes(url.hostname)) return undefined;

	const res = await fetch(url, {
		headers: { 'User-Agent': 'Mozilla/5.0 (compatible; what-to-watch)' }
	});
	if (!res.ok) return undefined;
	return parseTmdbId(await res.text());
}
