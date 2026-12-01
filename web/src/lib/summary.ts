import { getSummary } from './api';

const loaded = new Map<number, Promise<string | null>>();

/** The short spoiler-free line for a film, asked for once per visit. */
export function loadSummary(tmdbId: number): Promise<string | null> {
	let summary = loaded.get(tmdbId);
	if (!summary) {
		// Forget failures, so opening the film again tries again.
		summary = getSummary(tmdbId).catch((err: unknown) => {
			loaded.delete(tmdbId);
			throw err;
		});
		loaded.set(tmdbId, summary);
	}
	return summary;
}
