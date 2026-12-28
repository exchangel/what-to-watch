<script lang="ts">
	import { posterUrl } from '#lib/api.js';
	import type { ListedFilm } from '#lib/types.js';
	import FilmDetail from './FilmDetail.svelte';
	import Scores from './Scores.svelte';

	let { films }: { films: ListedFilm[] } = $props();

	let open = $state<ListedFilm | null>(null);

	// rendering thousands of posters at once is slow, so show them in pages.
	const PAGE = 60;
	let shown = $state(PAGE);
	$effect(() => {
		void films;
		shown = PAGE;
	});
</script>

<ul class="grid">
	{#each films.slice(0, shown) as film (film.tmdbId)}
		<li>
			<button class="poster" onclick={() => (open = film)} aria-label="About {film.title}">
				{#if film.poster}
					<img src={posterUrl(film.poster, 185)} alt="" loading="lazy" width="185" height="278" />
				{:else}
					{film.title}
				{/if}
			</button>
			<div class="info">
				<p class="title">{film.title}</p>
				<p class="meta">
					{[film.directors[0], film.year, film.runtime && `${film.runtime}\u00a0min`]
						.filter(Boolean)
						.join(', ')}
					{#if film.rating}<span title="Your rating">★{film.rating}</span>{/if}
				</p>
				<Scores {film} />
			</div>
		</li>
	{/each}
</ul>

{#if open}
	<FilmDetail film={open} onClose={() => (open = null)} />
{/if}

{#if shown < films.length}
	<div class="more">
		<button class="btn ghost small" onclick={() => (shown += PAGE)}>
			Show more ({films.length - shown} left)
		</button>
	</div>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		overflow: hidden;
	}
	.poster {
		border-width: 0 0 1.5px;
	}
	.info {
		padding: 10px 12px 12px;
	}
	.title {
		margin: 0 0 2px;
		font: 600 17px/1.15 var(--head);
	}
	.more {
		margin-top: 24px;
		text-align: center;
	}
</style>
