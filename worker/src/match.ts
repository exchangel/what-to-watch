export interface SearchResult {
	id: number;
	title: string;
	original_title: string;
	release_date?: string;
}

export function normalizeTitle(title: string): string {
	return title
		.normalize('NFKD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.replace(/&/g, 'and')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

function releaseYear(result: SearchResult): number | undefined {
	const year = Number(result.release_date?.slice(0, 4));
	return year || undefined;
}

// Letterboxd and TMDB sometimes disagree on the year by one (festival vs. cinema release),
// so a year off by one still counts.
export function pickBestMatch(
	results: SearchResult[],
	title: string,
	year?: number
): SearchResult | undefined {
	const wanted = normalizeTitle(title);
	const sameTitle = (r: SearchResult) =>
		normalizeTitle(r.title) === wanted || normalizeTitle(r.original_title) === wanted;

	if (!year) return results.find(sameTitle);

	const yearGap = (r: SearchResult) => {
		const y = releaseYear(r);
		return y ? Math.abs(y - year) : Infinity;
	};
	const close = results.filter((r) => yearGap(r) <= 1);

	return (
		close.find((r) => sameTitle(r) && yearGap(r) === 0) ??
		close.find(sameTitle) ??
		// Titles often differ slightly (subtitles, translations). One result in the right year is safe enough.
		(close.length === 1 ? close[0] : undefined)
	);
}
