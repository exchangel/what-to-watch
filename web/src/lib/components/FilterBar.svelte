<script lang="ts">
	import { untrack } from 'svelte';
	import { isDefault, type Filters } from '#lib/filters.js';

	let {
		filters = $bindable(),
		genres,
		hasCatalog,
		showLists = true,
		onReset
	}: {
		filters: Filters;
		genres: string[];
		hasCatalog: boolean;
		showLists?: boolean;
		onReset: () => void;
	} = $props();

	const lists: { value: Filters['list']; label: string }[] = $derived([
		{ value: 'all', label: 'All mine' },
		{ value: 'watched', label: 'Watched' },
		{ value: 'watchlist', label: 'Watchlist' },
		...(hasCatalog ? [{ value: 'discover' as const, label: 'Not seen yet' }] : [])
	]);

	const scoreFilters = [
		{
			key: 'minLb',
			label: 'Letterboxd',
			options: [3, 3.5, 3.8, 4].map((v) => [v, `${v}+`])
		},
		{
			key: 'minImdb',
			label: 'IMDb',
			options: [6, 6.5, 7, 7.5, 8].map((v) => [v, `${v}+`])
		},
		{
			key: 'minVotes',
			label: 'Votes',
			options: [
				[1000, '1k+'],
				[10000, '10k+'],
				[100000, '100k+']
			]
		}
	] as const;

	// clicking a genre cycles it: any -> must have -> must not have -> any.
	function cycleGenre(genre: string) {
		const { includeGenres: inc, excludeGenres: exc } = filters;
		if (inc.includes(genre)) {
			filters.includeGenres = inc.filter((g) => g !== genre);
			filters.excludeGenres = [...exc, genre];
		} else if (exc.includes(genre)) {
			filters.excludeGenres = exc.filter((g) => g !== genre);
		} else {
			filters.includeGenres = [...inc, genre];
		}
	}

	function genreState(genre: string) {
		if (filters.includeGenres.includes(genre)) return 'in';
		if (filters.excludeGenres.includes(genre)) return 'out';
		return 'any';
	}

	// starts open when something is set, after that it stays the way i left it
	let open = $state(!isDefault(untrack(() => filters)));

	const numberOrNull = (value: string) => (value ? Number(value) : null);
</script>

<section class="filters" aria-label="Filters">
	{#if showLists}
		<div class="seg" role="radiogroup" aria-label="Which films">
			{#each lists as list (list.value)}
				<button
					role="radio"
					aria-checked={filters.list === list.value}
					onclick={() => (filters.list = list.value)}
				>
					{list.label}
				</button>
			{/each}
		</div>
	{/if}

	<details bind:open>
		<summary>Filters{isDefault(filters) ? '' : ' (on)'}</summary>
		<div class="fields">
			<label>
				From year
				<input
					type="number"
					inputmode="numeric"
					placeholder="1900"
					value={filters.yearFrom ?? ''}
					onchange={(e) => (filters.yearFrom = numberOrNull(e.currentTarget.value))}
				/>
			</label>
			<label>
				To year
				<input
					type="number"
					inputmode="numeric"
					placeholder={String(new Date().getFullYear())}
					value={filters.yearTo ?? ''}
					onchange={(e) => (filters.yearTo = numberOrNull(e.currentTarget.value))}
				/>
			</label>
			<label>
				Max length
				<select
					value={filters.maxRuntime ?? ''}
					onchange={(e) => (filters.maxRuntime = numberOrNull(e.currentTarget.value))}
				>
					<option value="">Any</option>
					<option value="90">90 min</option>
					<option value="100">100 min</option>
					<option value="120">2 hours</option>
					<option value="150">2.5 hours</option>
				</select>
			</label>
		</div>

		<div class="fields">
			{#each scoreFilters as score (score.key)}
				<label>
					{score.label}
					<select
						value={filters[score.key] ?? ''}
						onchange={(e) => (filters[score.key] = numberOrNull(e.currentTarget.value))}
					>
						<option value="">Any</option>
						{#each score.options as [value, label] (value)}
							<option {value}>{label}</option>
						{/each}
					</select>
				</label>
			{/each}
			<label class="check">
				<input type="checkbox" bind:checked={filters.keepUnrated} />
				Keep films with no score yet
			</label>
		</div>

		{#if genres.length}
			<div class="genres">
				<span class="hint">Genres: tap once to include, twice to exclude</span>
				{#each genres as genre (genre)}
					{@const state = genreState(genre)}
					<button
						class="genre {state}"
						aria-label="{genre}: {state === 'in'
							? 'included'
							: state === 'out'
								? 'excluded'
								: 'not filtered'}"
						onclick={() => cycleGenre(genre)}
					>
						{#if state === 'in'}+{:else if state === 'out'}-{/if}{genre}
					</button>
				{/each}
			</div>
		{/if}
		{#if !isDefault(filters)}
			<button class="link" onclick={onReset}>Reset filters</button>
		{/if}
	</details>
</section>

<style>
	.filters {
		margin-bottom: 24px;
	}
	.seg {
		margin-bottom: 8px;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 10px 14px;
		margin-bottom: 12px;
	}
	label {
		font-size: 12px;
	}
	label input[type='number'],
	label select {
		display: block;
		width: 7.5em;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
	}
	.genres {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.hint {
		width: 100%;
		font-size: 12px;
	}
	.genre {
		min-height: 44px;
		padding: 6px 12px;
		border: 1px solid var(--ink);
		border-radius: 99px;
		background: none;
		color: inherit;
		font: 400 13px/1.3 var(--text);
		cursor: pointer;
	}
	.genre.in {
		background: var(--pastel);
	}
	.genre.out {
		border-style: dashed;
		text-decoration: line-through;
	}
</style>
