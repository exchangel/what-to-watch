<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import DeviceSync from './DeviceSync.svelte';
	import ImportPanel from './ImportPanel.svelte';
	import UsernameForm from './UsernameForm.svelte';
	import { library } from '#lib/library.svelte.js';
	import type { ImportResult } from '#lib/import.js';

	async function onImported(result: ImportResult) {
		await library.imported(result);
		await goto(resolve('/'));
	}
</script>

<section class="intro">
	<h1>What are we watching tonight?</h1>
	<p>
		Bring in your Letterboxd history and get three films that fit you. It stays in this browser.
	</p>

	<h2>Your username</h2>
	<p>Brings in your latest diary entries, and new ones every time you visit.</p>
	<UsernameForm username={library.username} onSave={(name: string) => library.saveUsername(name)} />
	{#if library.syncStatus}<p class="muted">{library.syncStatus}</p>{/if}

	<h2>Your full history</h2>
	<p>For everything you ever watched, and your watchlist:</p>
	<ol>
		<li>On Letterboxd, open Settings and go to the Data tab</li>
		<li>Click "Export your data" and save the ZIP</li>
		<li>Drop the ZIP below</li>
	</ol>
	<ImportPanel {onImported} />
	{#if library.myFilms?.length}
		<p><a class="btn ghost small" href={resolve('/films')}>Back to my films</a></p>
	{:else}
		<div class="devices"><DeviceSync joinOnly /></div>
	{/if}
</section>

<style>
	.intro {
		max-width: 620px;
	}
	h1 {
		margin-bottom: 14px;
	}
	ol {
		padding-left: 1.6em;
	}
	.devices {
		margin-top: 40px;
	}
</style>
