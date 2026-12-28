<script lang="ts">
	import qrcode from 'qrcode-generator';
	import { library } from '#lib/library.svelte.js';
	import { formatCode } from '#lib/sync-code.js';

	// on a fresh device there is nothing to share yet, so it only offers to join.
	let { joinOnly = false }: { joinOnly?: boolean } = $props();

	let typed = $state('');
	let showCode = $state(false);
	let busy = $state(false);
	let copied = $state(false);

	const link = $derived(library.syncCode ? `${location.origin}/#sync=${library.syncCode}` : '');

	// the QR code as one path of dark squares, drawn on a light background so phones read it.
	const qr = $derived.by(() => {
		if (!link) return null;
		const code = qrcode(0, 'M');
		code.addData(link);
		code.make();
		const size = code.getModuleCount();
		let d = '';
		for (let row = 0; row < size; row++) {
			for (let col = 0; col < size; col++) {
				if (code.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`;
			}
		}
		return { size, d };
	});

	async function run(task: () => Promise<unknown>) {
		busy = true;
		try {
			await task();
		} finally {
			busy = false;
		}
	}

	async function link_() {
		await run(() => library.linkDevices());
		showCode = true;
	}

	async function join(event: SubmitEvent) {
		event.preventDefault();
		await run(async () => {
			if (await library.joinDevices(typed)) typed = '';
		});
	}

	async function copy() {
		await navigator.clipboard.writeText(link);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<section class="devices" aria-labelledby="devices-title">
	{#if library.syncCode}
		<h2 id="devices-title">Linked devices</h2>
		<p class="muted" aria-live="polite">
			{library.deviceSyncing ? 'Syncing…' : library.deviceStatus || 'Linked'}
		</p>

		{#if showCode && qr}
			<div class="share">
				<svg
					class="qr"
					viewBox="-2 -2 {qr.size + 4} {qr.size + 4}"
					role="img"
					aria-label="QR code that links a device"
				>
					<rect x="-2" y="-2" width={qr.size + 4} height={qr.size + 4} fill="#fff" />
					<path d={qr.d} fill="#000" />
				</svg>
				<div>
					<p>
						Scan this with your phone's camera, or open the link on it. You can also type the code
						on the other device.
					</p>
					<p class="code">{formatCode(library.syncCode)}</p>
					<button class="btn ghost small" onclick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
					<p class="muted">
						If you added the site to your iPhone's home screen, type the code in there: it keeps its
						films apart from Safari. Anyone with this code can see and change your films, so keep it
						to yourself.
					</p>
				</div>
			</div>
		{/if}

		<div class="actions">
			<button class="btn ghost small" onclick={() => (showCode = !showCode)}>
				{showCode ? 'Hide code' : 'Link another device'}
			</button>
			<button
				class="btn ghost small"
				disabled={library.deviceSyncing}
				onclick={() => run(() => library.syncDevices())}
			>
				Sync now
			</button>
			<button class="link" onclick={() => run(() => library.unlinkDevices())}>
				Stop syncing on this device
			</button>
		</div>
	{:else}
		<h2 id="devices-title">{joinOnly ? 'Already using it elsewhere?' : 'On your phone too'}</h2>
		<p>
			{#if joinOnly}
				On the other device, open My films and choose "Link a device". Then scan the code it shows,
				or type it here.
			{:else}
				Link your phone and it keeps the same films, ratings, trash and picks as this browser.
				Everything is locked with a code before it leaves this device, and only devices that have
				the code can read it.
			{/if}
		</p>
		<div class="actions">
			{#if !joinOnly}
				<button class="btn ghost small" disabled={busy} onclick={link_}>Link a device</button>
			{/if}
			<form onsubmit={join}>
				<label>
					{joinOnly ? 'Code' : 'Got a code?'}
					<input
						bind:value={typed}
						autocomplete="off"
						autocapitalize="characters"
						spellcheck="false"
						placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
					/>
				</label>
				<button class="btn ghost small" type="submit" disabled={busy || !typed.trim()}>Join</button>
			</form>
		</div>
		{#if library.deviceStatus}<p class="muted" role="alert">{library.deviceStatus}</p>{/if}
	{/if}
</section>

<style>
	.devices {
		max-width: 620px;
	}
	h2 {
		margin-top: 0;
	}
	.share {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
		margin: 12px 0 16px;
		padding: 14px;
		border: var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.share > div {
		flex: 1 1 220px;
	}
	.qr {
		flex: none;
		width: 180px;
		height: 180px;
		shape-rendering: crispEdges;
	}
	.code {
		font: 600 24px/1.2 var(--head);
		word-break: break-all;
	}
	.actions,
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px 14px;
	}
	input {
		display: block;
		width: 19em;
		max-width: 100%;
		text-transform: uppercase;
	}
</style>
