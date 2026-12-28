<script lang="ts">
	// only the latin letters film titles need, kept in the app so it looks right offline
	import '@fontsource/familjen-grotesk/latin-600.css';
	import '@fontsource/familjen-grotesk/latin-ext-600.css';
	import '@fontsource/dm-mono/latin-400.css';
	import '@fontsource/dm-mono/latin-ext-400.css';
	import '@fontsource/dm-mono/latin-500.css';
	import '@fontsource/dm-mono/latin-ext-500.css';
	import '../theme.css';
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import { setSetting } from '#lib/db.js';
	import { library } from '#lib/library.svelte.js';
	import { toast } from '#lib/toast.svelte.js';
	import { version } from '../../package.json';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => void library.load());

	$effect(() => {
		const filters = $state.snapshot(library.filters);
		if (library.settingsLoaded) void setSetting('filters', filters);
	});

	const links = $derived([
		{ href: resolve('/'), icon: 'tonight', label: 'Tonight' },
		{ href: resolve('/films'), icon: 'films', label: 'My films' },
		{
			href: resolve('/trash'),
			icon: 'trash',
			label: library.trash.length ? `Trash (${library.trash.length})` : 'Trash'
		}
	] as const);
</script>

<svelte:window onfocus={() => library.syncIfStale()} />

<header class="top">
	<Logo />
	{#if library.myFilms?.length}
		<nav class="menu-bar" aria-label="Pages">
			<div class="menu">
				{#each links as link (link.href)}
					<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
						<Icon name={link.icon} />
						{link.label}
					</a>
				{/each}
			</div>
		</nav>
	{/if}
	<span class="version">ww {version}</span>
</header>

<main>
	{@render children()}

	<footer>
		<p>
			Your films stay in this browser. If you link another device, they are encrypted before they
			are sent. Film data and posters from <a href="https://www.themoviedb.org/">TMDB</a>. This
			product uses the TMDB API but is not endorsed or certified by TMDB.
		</p>
		<p class="made">
			made by levent berk in dresden · <a href="https://github.com/exchangel/what-to-watch">code</a> ·
			data: tmdb, imdb, letterboxd
		</p>
	</footer>
</main>

{#if toast.current}
	{#key toast.current.id}
		<Toast
			message={toast.current.message}
			onUndo={() => {
				void toast.current?.undo();
				toast.current = null;
			}}
			onDismiss={() => (toast.current = null)}
		/>
	{/key}
{/if}

<style>
	main {
		max-width: 1080px;
	}
	footer {
		margin-top: 48px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
		font-size: 12px;
	}
	.made {
		margin-top: 0;
	}
</style>
