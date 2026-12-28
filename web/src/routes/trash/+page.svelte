<script lang="ts">
	import { posterUrl } from '#lib/api.js';
	import { library } from '#lib/library.svelte.js';
	import { showToast } from '#lib/toast.svelte.js';
	import { tonight } from '#lib/tonight.svelte.js';
	import type { ListedFilm } from '#lib/types.js';

	const thrown = $derived(library.trash.flatMap((t) => library.byId.get(t.tmdbId) ?? []));
	const skipped = $derived(tonight.skipped.flatMap((id) => library.byId.get(id) ?? []));

	async function restore(films: ListedFilm[]) {
		const removed = await library.restore(films.map((f) => f.tmdbId));
		const message =
			films.length === 1 ? `Restored ${films[0].title}` : `Restored ${films.length} films`;
		showToast(message, () => library.putBack(removed));
	}

	function unskip(film: ListedFilm) {
		tonight.unskip(film.tmdbId);
		showToast(`${film.title} can come up again`, () => {
			tonight.skipped = [...tonight.skipped, film.tmdbId];
		});
	}
</script>

<svelte:head>
	<title>Trash - What to Watch</title>
</svelte:head>

<div class="top-row">
	<h1>Trash</h1>
	{#if thrown.length > 1}
		<button class="btn ghost small" onclick={() => restore(thrown)}>Restore all</button>
	{/if}
</div>
<p class="muted">Films you never want to see. Films like these come up less often too.</p>

{#if thrown.length}
	<ul class="list">
		{#each thrown as film (film.tmdbId)}
			<li>
				<img src={posterUrl(film.poster, 185)} alt="" width="46" height="69" />
				<span class="name">{film.title}{film.year ? ` (${film.year})` : ''}</span>
				<button class="btn ghost small" onclick={() => restore([film])}>Restore</button>
			</li>
		{/each}
	</ul>
{:else if library.myFilms !== null}
	<p class="muted">Nothing here.</p>
{/if}

{#if skipped.length}
	<h2>Skipped this visit</h2>
	<p class="muted">These come back the next time you open the site.</p>
	<ul class="list">
		{#each skipped as film (film.tmdbId)}
			<li>
				<img src={posterUrl(film.poster, 185)} alt="" width="46" height="69" />
				<span class="name">{film.title}{film.year ? ` (${film.year})` : ''}</span>
				<button class="btn ghost small" onclick={() => unskip(film)}>Bring back</button>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.top-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.list {
		max-width: 640px;
	}
	li {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 8px 0;
		border-top: 1px solid var(--line);
	}
	img {
		flex: none;
		width: 46px;
		height: 69px;
		object-fit: cover;
		background: var(--pastel);
	}
	.name {
		flex: 1;
		min-width: 0;
		font: 600 18px/1.2 var(--head);
	}
</style>
