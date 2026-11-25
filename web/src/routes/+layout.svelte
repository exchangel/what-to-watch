<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import Logo from '#lib/components/Logo.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link href="https://fonts.googleapis.com/css2?family=VT323&display=swap" rel="stylesheet" />
</svelte:head>

<div class="page">
	<header>
		<Logo />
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

<style>
	.page {
		max-width: 1100px;
		margin: 0 auto;
		padding: 24px 16px 40px;
	}

	header {
		padding-bottom: 20px;
		margin-bottom: 28px;
		border-bottom: 2px dotted var(--plum);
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
