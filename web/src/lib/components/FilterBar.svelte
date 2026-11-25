<script lang="ts">
	import { isDefault, type Filters } from '#lib/filters.js';

	let {
		filters = $bindable(),
		genres,
		hasCatalog,
		onReset
	}: { filters: Filters; genres: string[]; hasCatalog: boolean; onReset: () => void } = $props();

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
			key: 'minRt',
			label: 'RT',
			options: [60, 75, 90].map((v) => [v, `${v}%+`])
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

	// Clicking a genre cycles it: any -> must have -> must not have -> any.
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

	const numberOrNull = (value: string) => (value ? Number(value) : null);
</script>

<section class="filters" aria-label="Filters">
	<div class="row">
		<div class="tabs" role="radiogroup" aria-label="Which films">
			{#each lists as list (list.value)}
				<button
					role="radio"
					aria-checked={filters.list === list.value}
					class:active={filters.list === list.value}
					onclick={() => (filters.list = list.value)}
				>
					{list.label}
				</button>
			{/each}
		</div>

		<label>
			From
			<input
				type="number"
				inputmode="numeric"
				placeholder="1900"
				value={filters.yearFrom ?? ''}
				onchange={(e) => (filters.yearFrom = numberOrNull(e.currentTarget.value))}
			/>
		</label>
		<label>
			to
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

		{#if !isDefault(filters)}
			<button class="link" onclick={onReset}>Reset filters</button>
		{/if}
	</div>

	<div class="row scores">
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
			<span class="hint">Genres (click to include, again to exclude):</span>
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
</section>

<style>
	.filters {
		background: var(--panel);
		border: 2px solid var(--plum);
		padding: 12px 14px;
		margin-bottom: 24px;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 18px;
	}

	label {
		color: var(--dim);
		font-size: 12px;
	}

	input,
	select {
		font: 13px var(--font-body);
		color: var(--text);
		background: var(--night);
		border: 2px inset var(--plum-light);
		padding: 2px 4px;
		margin-left: 4px;
	}

	input {
		width: 5.5em;
	}

	.tabs {
		display: flex;
	}

	.tabs button {
		font: 13px var(--font-body);
		color: var(--dim);
		background: var(--night);
		border: 2px outset var(--plum);
		padding: 3px 10px;
		cursor: pointer;
	}

	.tabs button.active {
		color: var(--night);
		background: var(--phosphor);
		border-style: inset;
	}

	.link {
		font: 12px var(--font-body);
		color: var(--phosphor);
		background: none;
		border: none;
		text-decoration: underline;
		cursor: pointer;
		margin-left: auto;
	}

	.scores {
		margin-top: 10px;
	}

	.check input {
		width: auto;
		margin: 0 4px 0 0;
		vertical-align: middle;
	}

	.genres {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 12px;
		padding-top: 10px;
		border-top: 1px dotted var(--plum);
	}

	.hint {
		width: 100%;
		color: var(--dim);
		font-size: 11px;
	}

	.genre {
		font: 12px var(--font-body);
		color: var(--dim);
		background: none;
		border: 1px solid var(--plum);
		padding: 1px 7px;
		cursor: pointer;
	}

	.genre.in {
		color: var(--night);
		background: var(--phosphor);
		border-color: var(--phosphor);
	}

	.genre.out {
		color: var(--dim);
		text-decoration: line-through;
		border-style: dashed;
	}
</style>
