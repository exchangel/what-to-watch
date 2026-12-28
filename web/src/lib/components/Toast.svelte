<script lang="ts">
	let {
		message,
		onUndo,
		onDismiss
	}: { message: string; onUndo: () => void; onDismiss: () => void } = $props();

	$effect(() => {
		void message;
		const timer = setTimeout(onDismiss, 7000);
		return () => clearTimeout(timer);
	});
</script>

<div class="toast" role="status">
	<span>{message}</span>
	<button class="btn ghost small" onclick={onUndo}>Undo</button>
</div>

<style>
	.toast {
		position: fixed;
		inset: auto 12px calc(var(--menu) + 16px + env(safe-area-inset-bottom));
		z-index: 60;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		width: fit-content;
		margin: 0 auto;
		padding: 8px 8px 8px 14px;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
</style>
