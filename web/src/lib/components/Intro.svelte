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
		Bring in your Letterboxd history. It stays in this browser and is only sent anywhere if you link
		another device, encrypted.
	</p>

	<h2>Your username</h2>
	<p>Your latest diary entries come in right away, and new ones show up every time you visit.</p>
	<UsernameForm username={library.username} onSave={(name: string) => library.saveUsername(name)} />
	{#if library.syncStatus}<p class="status">{library.syncStatus}</p>{/if}

	<h2>Your full history</h2>
	<p>The diary feed only has your recent entries. For everything, including your watchlist:</p>
	<ol>
		<li>On Letterboxd, open Settings and go to the Data tab</li>
		<li>Click "Export your data" and save the ZIP</li>
		<li>Drop the ZIP below</li>
	</ol>
	<ImportPanel {onImported} />
	{#if library.myFilms?.length}
		<p><a class="button" href={resolve('/films')}>Back to my films</a></p>
	{:else}
		<div class="devices"><DeviceSync joinOnly /></div>
	{/if}
</section>

<style>
	.intro {
		max-width: 620px;
	}

	h1 {
		font-size: clamp(34px, 6vw, 48px);
		margin-bottom: 12px;
	}

	h2 {
		font-size: 30px;
		margin: 32px 0 6px;
	}

	ol {
		padding-left: 1.4em;
		margin: 14px 0 24px;
	}

	li::marker {
		font-family: var(--font-screen);
		font-size: 20px;
		color: var(--phosphor);
	}

	.devices {
		margin-top: 40px;
	}

	.status {
		color: var(--dim);
		font-size: 12px;
		margin: 8px 0 0;
	}

	a.button {
		display: inline-block;
		text-decoration: none;
	}
</style>
