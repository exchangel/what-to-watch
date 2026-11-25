<script lang="ts">
	import { importExport, type ImportProgress, type ImportResult } from '#lib/import.js';
	import { NotAnExportError } from '#lib/letterboxd-zip.js';

	let { onImported }: { onImported: (result: ImportResult) => void } = $props();

	let progress = $state<ImportProgress | null>(null);
	let error = $state('');
	let dragging = $state(false);
	let input: HTMLInputElement;

	async function start(file: File | undefined) {
		if (!file || progress) return;
		error = '';
		try {
			progress = { done: 0, total: 0 };
			const result = await importExport(file, (p) => (progress = p));
			onImported(result);
		} catch (err) {
			error =
				err instanceof NotAnExportError
					? err.message
					: "The import stopped before it finished. Check your connection and drop the ZIP again. Films that were already matched won't be looked up twice.";
		} finally {
			progress = null;
			input.value = '';
		}
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		void start(event.dataTransfer?.files[0]);
	}
</script>

<div
	class="drop"
	class:dragging
	role="region"
	aria-label="Import your Letterboxd export"
	ondragover={(e) => {
		e.preventDefault();
		dragging = true;
	}}
	ondragleave={() => (dragging = false)}
	ondrop={onDrop}
>
	{#if progress}
		<p class="status" aria-live="polite">
			{#if progress.total}
				Matched {progress.done} of {progress.total} films
			{:else}
				Reading your export
			{/if}
		</p>
		<div
			class="bar"
			role="progressbar"
			aria-valuemin={0}
			aria-valuemax={progress.total}
			aria-valuenow={progress.done}
		>
			<div style:width="{progress.total ? (progress.done / progress.total) * 100 : 0}%"></div>
		</div>
	{:else}
		<p class="status">Drop your export here</p>
		<button class="button" onclick={() => input.click()}>Choose the ZIP file</button>
	{/if}

	<input
		bind:this={input}
		class="visually-hidden"
		type="file"
		accept=".zip,application/zip"
		tabindex="-1"
		onchange={() => start(input.files?.[0])}
	/>
</div>

{#if error}
	<p class="error" role="alert">{error}</p>
{/if}

<style>
	.drop {
		border: 2px dashed var(--plum-light);
		background: var(--panel);
		padding: 36px 20px;
		text-align: center;
	}

	.drop.dragging {
		border-style: solid;
		border-color: var(--amber);
	}

	.status {
		margin: 0 0 14px;
		font-family: var(--font-screen);
		font-size: 28px;
		color: var(--phosphor);
		text-shadow: var(--glow);
	}

	.bar {
		height: 14px;
		max-width: 420px;
		margin: 0 auto;
		border: 2px inset var(--plum-light);
		background: var(--night);
	}

	/* Chunky segments, like an old installer. */
	.bar div {
		height: 100%;
		background: repeating-linear-gradient(to right, var(--phosphor) 0 10px, transparent 10px 12px);
		transition: width 0.2s linear;
	}

	.error {
		color: var(--amber);
		max-width: 60ch;
	}
</style>
