<script lang="ts">
	import type { Ratings } from '#lib/types.js';

	let { film }: { film: Ratings } = $props();
</script>

{#if film.imdbRating !== null || film.lbRating !== null}
	<span class="scores">
		{#if film.lbRating !== null}<span title="Letterboxd average">
				LB {film.lbRating.toFixed(1)}
			</span>{/if}
		{#if film.imdbRating !== null}<span title="IMDb rating">
				IMDb {film.imdbRating.toFixed(1)}
			</span>{/if}
	</span>
{/if}

<style>
	.scores {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0 12px;
		font-size: 12px;
		font-weight: 500;
	}
</style>
