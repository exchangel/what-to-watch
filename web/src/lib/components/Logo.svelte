<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<a href={resolve('/')} class="logo" aria-label="What to Watch, home">
	<span class="name">What to Watch</span><span class="cursor" aria-hidden="true"></span>
</a>

<style>
	.logo {
		display: inline-flex;
		align-items: baseline;
		text-decoration: none;
	}

	.name {
		font-family: var(--font-screen);
		font-size: clamp(40px, 8vw, 64px);
		line-height: 1;
		letter-spacing: 0.02em;
		color: var(--phosphor);
		text-shadow:
			0 0 4px rgb(231 184 218 / 0.8),
			0 0 18px rgb(154 70 134 / 0.7),
			3px 3px 0 var(--plum);
	}

	.cursor {
		width: 0.5em;
		height: 0.8em;
		margin-left: 6px;
		font-size: clamp(40px, 8vw, 64px);
		background: var(--phosphor);
		box-shadow: var(--glow);
		animation: blink 1.1s steps(1) infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
</style>
