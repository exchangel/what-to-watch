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
	<button class="button" onclick={onUndo}>Undo</button>
</div>

<style>
	.toast {
		position: fixed;
		left: 50%;
		bottom: 20px;
		transform: translateX(-50%);
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 8px 10px 8px 14px;
		background: var(--panel);
		border: 2px outset var(--plum-light);
		box-shadow: 4px 4px 0 var(--night);
	}
</style>
