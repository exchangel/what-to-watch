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

<div class="top">
	<h1>Trash</h1>
	{#if thrown.length > 1}
		<button class="button" onclick={() => restore(thrown)}>Restore all</button>
	{/if}
</div>
<p class="intro">
	Films you said never to show. They stay here until you restore them, and they nudge your picks
	away from similar films.
</p>

{#if thrown.length}
	<ul class="list">
		{#each thrown as film (film.tmdbId)}
			<li>
				<img src={posterUrl(film.poster, 185)} alt="" width="46" height="69" />
				<span class="name">{film.title}{film.year ? ` (${film.year})` : ''}</span>
				<button class="button" onclick={() => restore([film])}>Restore</button>
			</li>
		{/each}
	</ul>
{:else if library.myFilms !== null}
	<p class="empty">Nothing here.</p>
{/if}

{#if skipped.length}
	<h2>Skipped this visit</h2>
	<p class="intro">These come back on their own next time you open the site.</p>
	<ul class="list">
		{#each skipped as film (film.tmdbId)}
			<li>
				<img src={posterUrl(film.poster, 185)} alt="" width="46" height="69" />
				<span class="name">{film.title}{film.year ? ` (${film.year})` : ''}</span>
				<button class="button" onclick={() => unskip(film)}>Bring back</button>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	h1 {
		font-size: 40px;
	}

	h2 {
		font-size: 30px;
		margin-top: 36px;
	}

	.intro,
	.empty {
		color: var(--dim);
		max-width: 60ch;
	}

	.list {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		max-width: 640px;
	}

	li {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 8px 0;
		border-bottom: 1px dotted var(--plum);
	}

	img {
		flex: none;
		width: 46px;
		min-height: 69px;
		background: var(--panel);
		height: auto;
		border: 1px solid var(--plum);
	}

	.name {
		flex: 1;
		font-family: var(--font-screen);
		font-size: 22px;
		line-height: 1.1;
	}
</style>
