<script lang="ts">
	import type { Ratings } from '#lib/types.js';

	let { film }: { film: Ratings } = $props();
</script>

{#if film.imdbRating !== null || film.rt !== null || film.lbRating !== null}
	<span class="scores">
		{#if film.lbRating !== null}<span title="Letterboxd average">
				LB {film.lbRating.toFixed(1)}
			</span>{/if}
		{#if film.imdbRating !== null}<span title="IMDb rating">
				IMDb {film.imdbRating.toFixed(1)}
			</span>{/if}
		{#if film.rt !== null}<span title="Rotten Tomatoes critics score">RT {film.rt}%</span>{/if}
	</span>
{/if}

<style>
	.scores {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px 10px;
		font-family: var(--font-screen);
		font-size: 17px;
		line-height: 1.2;
		color: var(--phosphor);
	}
</style>
