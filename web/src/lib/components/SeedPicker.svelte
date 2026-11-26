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

	// Only films with a vector can be seeds, which is every film in the catalog.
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
		<p class="hint">No film with that title in the catalog.</p>
	{/if}

	{#if seedFilms.length}
		<div class="chips">
			{#each seedFilms as film (film.tmdbId)}
				<button class="chip" onclick={() => remove(film)} aria-label="Remove {film.title}">
					{film.title} <span aria-hidden="true">x</span>
				</button>
			{/each}
			<button class="link" onclick={clear}>Use my whole history instead</button>
		</div>
	{/if}
</div>

<style>
	.seeds {
		position: relative;
		margin-bottom: 14px;
	}

	.search {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}

	.search span {
		font-family: var(--font-screen);
		font-size: 26px;
		color: var(--phosphor);
		white-space: nowrap;
	}

	input {
		flex: 0 1 22em;
		min-width: 0;
		font: 14px var(--font-body);
		color: var(--text);
		background: var(--night);
		border: 2px inset var(--plum-light);
		padding: 4px 8px;
	}

	.matches {
		position: absolute;
		z-index: 20;
		left: 0;
		top: 100%;
		width: min(30em, 100%);
		list-style: none;
		margin: 2px 0 0;
		padding: 2px;
		background: var(--panel);
		border: 2px outset var(--plum-light);
		box-shadow: 4px 4px 0 var(--night);
	}

	.matches button {
		display: block;
		width: 100%;
		text-align: left;
		font: 13px var(--font-body);
		color: var(--text);
		background: none;
		border: none;
		padding: 4px 8px;
		cursor: pointer;
	}

	.matches button:hover,
	.matches button:focus-visible {
		color: var(--night);
		background: var(--phosphor);
		outline: none;
	}

	.hint {
		margin: 6px 0 0;
		font-size: 12px;
		color: var(--dim);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 8px;
		margin-top: 10px;
	}

	.chip {
		font: 12px var(--font-body);
		color: var(--night);
		background: var(--phosphor);
		border: 2px outset var(--phosphor);
		padding: 1px 8px;
		cursor: pointer;
	}

	.link {
		font: 12px var(--font-body);
		color: var(--dim);
		background: none;
		border: none;
		text-decoration: underline;
		cursor: pointer;
	}
</style>
