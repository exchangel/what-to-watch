<script lang="ts">
	import { library } from '#lib/library.svelte.js';
	import { showToast } from '#lib/toast.svelte.js';
	import type { ListedFilm } from '#lib/types.js';

	const MAX_SEEDS = 5;

	let query = $state('');

	const simplify = (text: string) =>
		text
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '')
			.toLowerCase();

	const seedFilms = $derived(library.seeds.flatMap((id) => library.byId.get(id) ?? []));

	// only films with a vector can be seeds, which is every film in the catalog.
	const matches = $derived.by(() => {
		const q = simplify(query.trim());
		const v = library.vectors;
		if (q.length < 2 || !v) return [];
		const found = library.films.filter(
			(f) =>
				v.rowOf.has(f.tmdbId) && !library.seeds.includes(f.tmdbId) && simplify(f.title).includes(q)
		);
		const votes = (f: ListedFilm) => f.imdbVotes ?? f.lbVotes ?? 0;
		return found
			.sort(
				(a, b) =>
					Number(simplify(b.title).startsWith(q)) - Number(simplify(a.title).startsWith(q)) ||
					votes(b) - votes(a)
			)
			.slice(0, 8);
	});

	function add(film: ListedFilm) {
		void library.setSeeds([...library.seeds, film.tmdbId]);
		query = '';
	}

	function remove(film: ListedFilm) {
		const before = library.seeds;
		void library.setSeeds(before.filter((id) => id !== film.tmdbId));
		showToast(`Removed ${film.title}`, () => library.setSeeds(before));
	}

	function clear() {
		const before = library.seeds;
		void library.setSeeds([]);
		showToast('Back to your whole history', () => library.setSeeds(before));
	}
</script>

<div class="seeds">
	<label class="search">
		<span>More like</span>
		<input
			bind:value={query}
			placeholder={seedFilms.length >= MAX_SEEDS ? 'Up to 5 films' : 'a film you have in mind'}
			disabled={seedFilms.length >= MAX_SEEDS}
			autocomplete="off"
			spellcheck="false"
		/>
	</label>

	{#if matches.length}
		<ul class="matches" aria-label="Films to pick from">
			{#each matches as film (film.tmdbId)}
				<li>
					<button onclick={() => add(film)}>
						{film.title}{film.year ? ` (${film.year})` : ''}
					</button>
				</li>
			{/each}
		</ul>
	{:else if query.trim().length >= 2}
		<p class="muted">No film with that title in the catalog.</p>
	{/if}

	{#if seedFilms.length}
		<div class="chips">
			{#each seedFilms as film (film.tmdbId)}
				<button class="chip" onclick={() => remove(film)} aria-label="Remove {film.title}">
					{film.title} <span aria-hidden="true">×</span>
				</button>
			{/each}
			<button class="link" onclick={clear}>Use my whole history instead</button>
		</div>
	{/if}
</div>

<style>
	.seeds {
		position: relative;
		max-width: 520px;
		margin-bottom: 14px;
	}
	.search span {
		display: block;
		margin-bottom: 6px;
	}
	.matches {
		position: absolute;
		inset: 100% 0 auto;
		z-index: 10;
		margin: 4px 0 0;
		padding: 0;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		list-style: none;
		overflow: hidden;
	}
	.matches button {
		width: 100%;
		min-height: 44px;
		padding: 8px 12px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.matches li + li {
		border-top: 1px solid var(--line);
	}
	.matches button:hover,
	.matches button:focus-visible {
		background: var(--pastel);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 12px;
		margin-top: 10px;
	}
	.chip {
		min-height: 44px;
		padding: 6px 14px;
		border: var(--border);
		border-radius: 99px;
		background: var(--pastel);
		color: inherit;
		font: 500 13px/1.3 var(--text);
		cursor: pointer;
	}
</style>
