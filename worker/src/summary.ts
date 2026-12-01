// A line or two about a film that doesn't give anything away. The tagline is written to
// sell the film without spoiling it, so it comes first. Without one, the opening of the
// overview usually only sets up the story.

const MAX_LENGTH = 200;

// Words that tend to start describing how the story goes on, rather than how it starts.
const GIVES_AWAY =
	/\b(eventually|ultimately|finally|in the end|turns out|later|until|only to|discovers? that|realizes? that|learns? that|dies|death of|killed|kills|murdered|twist|revealed?)\b/i;

export function sentences(text: string): string[] {
	return (
		text
			.replace(/\s+/g, ' ')
			.trim()
			// Split after . ! ? when the next sentence starts, but not after "Mr." or "Dr." and the like.
			.split(/(?<!\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs)\.)(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[A-Z0-9])/)
			.map((s) => s.trim())
			.filter(Boolean)
	);
}

export function shortSummary(
	tagline: string | null | undefined,
	overview: string | null | undefined
) {
	const line = tagline?.replace(/\s+/g, ' ').trim();
	if (line) return line;

	// One or two sentences, and only one if the first is already long.
	let summary = '';
	for (const sentence of sentences(overview ?? '').slice(0, 2)) {
		if (GIVES_AWAY.test(sentence)) break;
		const next = summary ? `${summary} ${sentence}` : sentence;
		if (next.length > MAX_LENGTH) break;
		summary = next;
		if (summary.length > MAX_LENGTH / 2) break;
	}
	return summary || null;
}
