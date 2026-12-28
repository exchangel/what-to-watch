import { applyFilters } from './filters';
import { library } from './library.svelte';
import { anchorsFor, buildTaste, closeness, pickDiverse, rank, type Pick } from './recommend';
import { showToast } from './toast.svelte';

const CARDS = 3;

// the three cards and what happened to them this visit. skips are forgotten on reload,
// the trash is not.
class Tonight {
	cards = $state.raw<Pick[]>([]);
	history = $state.raw<Pick[][]>([]);
	skipped = $state.raw<number[]>([]);

	taste = $derived(library.vectors ? buildTaste(library.films, library.vectors) : null);

	// the slow part: how close every catalog film is to the seeds, or to my taste.
	#near = $derived.by(() => {
		const v = library.vectors;
		if (!v || !this.taste) return null;
		const seeds = anchorsFor(v, library.seeds, 1);
		return seeds.length ? closeness(v, seeds, seeds.length) : closeness(v, this.taste.liked, 5);
	});

	#unlike = $derived.by(() => {
		const v = library.vectors;
		if (!v || !this.taste) return null;
		const trash = anchorsFor(v, [...library.trashIds], 0.5);
		return closeness(v, [...this.taste.disliked, ...trash], 1);
	});

	ranked = $derived.by(() => {
		const v = library.vectors;
		if (!v || !this.#near || !this.#unlike) return null;
		const seeds = new Set(library.seeds);
		const candidates = applyFilters(library.films, library.filters, true).filter(
			(f) => !f.watched && !library.trashIds.has(f.tmdbId) && !seeds.has(f.tmdbId)
		);
		return rank(candidates, v, this.#near, this.#unlike);
	});

	// films already on a card this visit, so shuffle always brings new ones.
	#seen = new Set<number>();
	#dealtFor = '';

	/** deals three new cards when the filters or seeds change. */
	update() {
		const key = JSON.stringify([library.filters, library.seeds]);
		if (!this.ranked || (key === this.#dealtFor && this.cards.length)) return;
		this.#dealtFor = key;
		this.#deal();
	}

	#deal() {
		if (!this.ranked || !library.vectors) return;
		if (this.cards.length) this.history = [...this.history, this.cards];
		this.cards = pickDiverse(this.ranked, library.vectors, CARDS, [], this.#unavailable());
		this.cards.forEach((p) => this.#seen.add(p.film.tmdbId));
	}

	#unavailable() {
		return new Set([...this.#seen, ...this.skipped]);
	}

	#replace(index: number): Pick[] {
		const before = this.cards;
		if (!this.ranked || !library.vectors) return before;
		const others = before.filter((_, i) => i !== index);
		const [next] = pickDiverse(this.ranked, library.vectors, 1, others, this.#unavailable());
		const cards = [...before];
		if (next) {
			cards[index] = next;
			this.#seen.add(next.film.tmdbId);
		} else {
			cards.splice(index, 1);
		}
		this.cards = cards;
		return before;
	}

	skip(index: number) {
		const film = this.cards[index].film;
		this.skipped = [...this.skipped, film.tmdbId];
		const before = this.#replace(index);
		showToast(`Skipped ${film.title}`, () => {
			this.skipped = this.skipped.filter((id) => id !== film.tmdbId);
			this.cards = before;
		});
	}

	async neverShow(index: number) {
		const film = this.cards[index].film;
		const before = this.#replace(index);
		await library.throwAway(film.tmdbId);
		showToast(`Moved ${film.title} to the trash`, async () => {
			await library.restore([film.tmdbId]);
			this.cards = before;
		});
	}

	shuffle() {
		this.#deal();
		showToast('Shuffled', () => this.previous());
	}

	previous() {
		const last = this.history.at(-1);
		if (!last) return;
		this.history = this.history.slice(0, -1);
		this.cards = last;
	}

	unskip(tmdbId: number) {
		this.skipped = this.skipped.filter((id) => id !== tmdbId);
		this.#seen.delete(tmdbId);
	}
}

export const tonight = new Tonight();
