<script lang="ts">
	import { posterUrl } from '#lib/api.js';
	import type { ListedFilm } from '#lib/types.js';
	import Scores from './Scores.svelte';
	import Summary from './Summary.svelte';

	let {
		film,
		onAnother,
		onClose
	}: { film: ListedFilm; onAnother?: () => void; onClose: () => void } = $props();

	let closeButton = $state<HTMLButtonElement>();
	$effect(() => closeButton?.focus());

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="reveal" role="dialog" aria-modal="true" aria-labelledby="pick-title">
	{#key film.tmdbId}
		<div class="pick">
			<div class="poster">
				{#if film.poster}
					<img src={posterUrl(film.poster, 342)} alt="" width="342" height="513" />
				{/if}
			</div>
			<div class="info">
				<p>tonight</p>
				<h2 id="pick-title">{film.title}</h2>
				<p class="meta">
					{[film.directors.join(' & '), film.year, film.runtime && `${film.runtime}\u00a0min`]
						.filter(Boolean)
						.join(', ')}
				</p>
				{#if film.genres.length}<p class="meta">{film.genres.join(', ')}</p>{/if}
				<Summary tmdbId={film.tmdbId} />
				<Scores {film} />
				<p class="meta">
					<a href="https://letterboxd.com/tmdb/{film.tmdbId}/" target="_blank" rel="noopener">
						Open on Letterboxd
					</a>
				</p>
				<div class="actions">
					{#if onAnother}
						<button class="btn" onclick={onAnother}>Pick another</button>
					{/if}
					<button class="btn ghost small" bind:this={closeButton} onclick={onClose}>Close</button>
				</div>
			</div>
		</div>
	{/key}
</div>

<style>
	.reveal {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: 20px;
		background: var(--pastel);
		overflow-y: auto;
	}
	.pick {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 24px;
		width: min(760px, 100%);
	}
	.pick .poster {
		width: min(260px, 56vw);
		background: var(--surface);
	}
	.info {
		flex: 1 1 260px;
		max-width: 380px;
	}
	h2 {
		margin: 0 0 10px;
		font-size: clamp(36px, 7vw, 54px);
		line-height: 1;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 18px;
	}
</style>
