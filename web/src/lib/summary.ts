import { getSummary } from './api';

const loaded = new Map<number, Promise<string | null>>();

/** the short spoiler-free line for a film, asked for once per visit. */
export function loadSummary(tmdbId: number): Promise<string | null> {
	let summary = loaded.get(tmdbId);
	if (!summary) {
		// forget failures, so opening the film again tries again.
		summary = getSummary(tmdbId).catch((err: unknown) => {
			loaded.delete(tmdbId);
			throw err;
		});
		loaded.set(tmdbId, summary);
	}
	return summary;
}
