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
		<button class="btn ghost small" onclick={() => input.click()}>Choose the ZIP file</button>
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
		padding: 32px 20px;
		border: 1.5px dashed var(--ink);
		border-radius: var(--radius);
		background: var(--surface);
		text-align: center;
	}
	.drop.dragging {
		border-style: solid;
		background: var(--pastel);
	}
	.status {
		margin-inline: auto;
		font: 600 20px/1.2 var(--head);
	}
	.bar {
		max-width: 420px;
		height: 14px;
		margin: 0 auto;
		border: var(--border);
	}
	.bar div {
		height: 100%;
		background: var(--accent);
	}
	.error {
		margin-top: 12px;
		color: var(--warn);
	}
</style>
