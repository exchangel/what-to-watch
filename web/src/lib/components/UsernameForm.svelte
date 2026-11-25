<script lang="ts">
	let { username, onSave }: { username: string | null; onSave: (username: string) => void } =
		$props();

	let value = $derived(username ?? '');
</script>

<form
	onsubmit={(e) => {
		e.preventDefault();
		const name = value.trim().replace(/^@/, '');
		if (name) onSave(name);
	}}
>
	<label>
		Letterboxd username
		<input
			bind:value
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			placeholder="yourname"
		/>
	</label>
	<button class="button" type="submit">{username ? 'Update' : 'Save'}</button>
</form>

<style>
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	label {
		color: var(--dim);
		font-size: 12px;
	}

	input {
		font: 14px var(--font-body);
		color: var(--text);
		background: var(--night);
		border: 2px inset var(--plum-light);
		padding: 3px 6px;
		margin-left: 6px;
		width: 12em;
	}
</style>
