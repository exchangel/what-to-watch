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
	<button class="btn ghost small" type="submit">{username ? 'Update' : 'Save'}</button>
</form>

<style>
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px;
	}
	input {
		display: block;
		width: 14em;
		max-width: 100%;
	}
</style>
