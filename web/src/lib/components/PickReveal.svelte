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

<!-- The room goes dark and only the picked poster is lit. -->
<div class="dim" role="dialog" aria-modal="true" aria-labelledby="pick-title">
	{#key film.tmdbId}
		<div class="pick">
			<div class="poster">
				{#if film.poster}
					<img src={posterUrl(film.poster, 342)} alt="" width="342" height="513" />
				{/if}
			</div>
			<div class="info">
				<p class="tonight">Tonight</p>
				<h2 id="pick-title">{film.title}</h2>
				<p class="meta">
					{[film.directors.join(' & '), film.year, film.runtime && `${film.runtime}\u00a0min`]
						.filter(Boolean)
						.join(', ')}
				</p>
				{#if film.genres.length}<p class="meta">{film.genres.join(', ')}</p>{/if}
				<Summary tmdbId={film.tmdbId} />
				<p class="scores"><Scores {film} /></p>
				<p class="meta">
					<a href="https://letterboxd.com/tmdb/{film.tmdbId}/" target="_blank" rel="noopener">
						Open on Letterboxd
					</a>
				</p>
				<div class="actions">
					{#if onAnother}
						<button class="button primary" onclick={onAnother}>Pick another</button>
					{/if}
					<button class="button" bind:this={closeButton} onclick={onClose}>Close</button>
				</div>
			</div>
		</div>
	{/key}
</div>

<style>
	.dim {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: 16px;
		overflow-y: auto;
		background: rgb(8 3 8 / 0.95);
		animation: lights-down 0.5s ease-out;
	}

	.pick {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 28px;
		width: min(760px, 100%);
	}

	.poster {
		width: min(260px, 60vw);
		aspect-ratio: 2 / 3;
		background: var(--panel);
		box-shadow:
			0 0 0 2px var(--plum-light),
			0 0 40px 6px rgb(154 70 134 / 0.6);
		animation: flicker-on 0.45s steps(1);
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.info {
		flex: 1 1 260px;
		max-width: 380px;
	}

	.tonight {
		margin: 0 0 4px;
		color: var(--amber);
		font-family: var(--font-screen);
		font-size: 24px;
	}

	h2 {
		font-size: clamp(40px, 7vw, 60px);
		margin-bottom: 10px;
	}

	.meta {
		margin: 0 0 4px;
		color: var(--dim);
	}

	.scores {
		margin: 10px 0;
	}

	.actions {
		display: flex;
		gap: 10px;
		margin-top: 20px;
	}

	@keyframes lights-down {
		from {
			opacity: 0;
		}
	}

	/* A quick stutter like an old tube warming up. */
	@keyframes flicker-on {
		0% {
			opacity: 0;
		}
		20% {
			opacity: 0.8;
		}
		35% {
			opacity: 0.2;
		}
		55% {
			opacity: 1;
		}
	}
</style>
