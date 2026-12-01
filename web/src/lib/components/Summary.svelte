<script lang="ts">
	import { loadSummary } from '#lib/summary.js';

	let { tmdbId }: { tmdbId: number } = $props();

	const summary = $derived(loadSummary(tmdbId));
</script>

{#await summary}
	<p class="summary waiting">Reading the back of the box...</p>
{:then text}
	{#if text}<p class="summary">{text}</p>{/if}
{:catch}
	<p class="summary waiting">Couldn't load what it's about.</p>
{/await}

<style>
	.summary {
		margin: 10px 0;
		font-style: italic;
		max-width: 46ch;
	}

	.waiting {
		color: var(--dim);
	}
</style>
