<script lang="ts">
	let { name }: { name: 'tonight' | 'films' | 'trash' } = $props();
</script>

<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
	{#if name === 'tonight'}
		<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path
			d="M8 5V19M16 5V19M3.5 12H8M16 12H20.5"
		/>
	{:else if name === 'films'}
		<path d="M4 6.5H20M4 12H20M4 17.5H14" />
	{:else}
		<path d="M4.5 7H19.5M9 7V4.5H15V7M6.5 7L7.5 20H16.5L17.5 7M10.5 11V16M13.5 11V16" />
	{/if}
</svg>
