<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import Logo from '#lib/components/Logo.svelte';
	import Toast from '#lib/components/Toast.svelte';
	import { setSetting } from '#lib/db.js';
	import { library } from '#lib/library.svelte.js';
	import { toast } from '#lib/toast.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => void library.load());

	$effect(() => {
		const filters = $state.snapshot(library.filters);
		if (library.settingsLoaded) void setSetting('filters', filters);
	});

	const links = $derived([
		{ href: resolve('/'), label: 'Tonight' },
		{ href: resolve('/films'), label: 'My films' },
		{
			href: resolve('/trash'),
			label: library.trash.length ? `Trash (${library.trash.length})` : 'Trash'
		}
	]);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=VT323&display=swap" rel="stylesheet" />
</svelte:head>

<svelte:window onfocus={() => library.syncIfStale()} />

<div class="page">
	<header>
		<Logo />
		{#if library.myFilms?.length}
			<nav aria-label="Pages">
				{#each links as link (link.href)}
					<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
						{link.label}
					</a>
				{/each}
			</nav>
		{/if}
	</header>

	<main>
		{@render children()}
	</main>

	<footer>
		<p>
			Your films never leave this browser. Film data and posters from
			<a href="https://www.themoviedb.org/">TMDB</a>. This product uses the TMDB API but is not
			endorsed or certified by TMDB.
		</p>
	</footer>
</div>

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
	.page {
		max-width: 1100px;
		margin: 0 auto;
		padding: 24px 16px 40px;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px 24px;
		padding-bottom: 20px;
		margin-bottom: 28px;
		border-bottom: 2px dotted var(--plum);
	}

	nav {
		display: flex;
	}

	/* Like the tabs on an old settings dialog. */
	nav a {
		font-family: var(--font-screen);
		font-size: 22px;
		line-height: 1;
		color: var(--dim);
		text-decoration: none;
		background: var(--night);
		border: 2px outset var(--plum);
		padding: 5px 14px 3px;
	}

	nav a:hover {
		color: var(--phosphor);
	}

	nav a[aria-current='page'] {
		color: var(--night);
		background: var(--phosphor);
		border-style: inset;
	}

	footer {
		margin-top: 56px;
		padding-top: 16px;
		border-top: 2px dotted var(--plum);
		color: var(--dim);
		font-size: 11px;
		max-width: 60ch;
	}
</style>
