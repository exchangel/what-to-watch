<script lang="ts">
	import { loadSummary } from '#lib/summary.js';

	let { tmdbId }: { tmdbId: number } = $props();

	const summary = $derived(loadSummary(tmdbId));
</script>

{#await summary}
	<p class="summary muted">Loading…</p>
{:then text}
	{#if text}<p class="summary">{text}</p>{/if}
{:catch}
	<p class="summary muted">Couldn't load the summary.</p>
{/await}

<style>
	.summary {
		margin: 10px 0;
		max-width: 46ch;
	}
</style>
