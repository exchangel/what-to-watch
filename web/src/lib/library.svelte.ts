import { replaceState } from '$app/navigation';
import { ApiError } from './api';
import { combine, loadCatalog, loadVectors } from './catalog';
import { getSetting, listMyFilms, setSetting } from './db';
import { EmptyRoomError, forgetSync, syncDevices } from './device-sync';
import { defaultFilters, restoreFilters, type Filters } from './filters';
import type { ImportResult } from './import';
import type { ExportEntry } from './letterboxd-zip';
import type { Vectors } from './recommend';
import { newCode, normalizeCode, WrongCodeError } from './sync-code';
import { syncDiary, UnknownUserError, type SyncResult } from './sync';
import { showToast } from './toast.svelte';
import { listTrash, putBackInTrash, restoreFromTrash, addToTrash, type TrashEntry } from './trash';
import type { CatalogFilm, MyFilm } from './types';

const RESYNC_AFTER_MS = 60_000;
// waits for a moment after a change, so a burst of changes is sent once.
const SEND_AFTER_MS = 2_000;

// everything the pages share. lives for the whole visit, so moving between pages is instant.
class Library {
	myFilms = $state.raw<MyFilm[] | null>(null);
	catalog = $state.raw<CatalogFilm[]>([]);
	catalogLoaded = $state(false);
	vectors = $state.raw<Vectors | null>(null);
	vectorsLoaded = $state(false);
	filters = $state<Filters>(structuredClone(defaultFilters));
	seeds = $state.raw<number[]>([]);
	trash = $state.raw<TrashEntry[]>([]);
	username = $state<string | null>(null);
	unmatched = $state.raw<ExportEntry[]>([]);
	syncStatus = $state('');
	// linking devices: the shared code, and how the last sync with the other devices went.
	syncCode = $state<string | null>(null);
	deviceStatus = $state('');
	deviceSyncing = $state(false);
	// true once saved settings are read back, so saving them can't overwrite them with defaults.
	settingsLoaded = $state(false);

	films = $derived(this.myFilms ? combine(this.myFilms, this.catalog) : []);
	byId = $derived(new Map(this.films.map((f) => [f.tmdbId, f])));
	trashIds = $derived(new Set(this.trash.map((t) => t.tmdbId)));

	#loading: Promise<void> | undefined;
	#lastSync = 0;
	#lastDeviceSync = 0;
	#catalogReady: Promise<void> | undefined;
	#deviceQueue: Promise<unknown> = Promise.resolve();
	#sendTimer: ReturnType<typeof setTimeout> | undefined;

	load() {
		this.#loading ??= this.#load();
		return this.#loading;
	}

	async #load() {
		// the catalog is a few megabytes, so show my films first and add it when it arrives.
		this.#catalogReady = loadCatalog().then((catalog) => {
			this.catalog = catalog;
			this.catalogLoaded = true;
		});
		this.myFilms = await listMyFilms();
		this.filters = restoreFilters(await getSetting<Filters>('filters'));
		this.seeds = (await getSetting<number[]>('seeds')) ?? [];
		this.unmatched = (await getSetting<ExportEntry[]>('unmatched')) ?? [];
		this.username = (await getSetting<string>('username')) ?? null;
		this.syncCode = (await getSetting<string>('syncCode')) ?? null;
		this.trash = await listTrash();
		this.settingsLoaded = true;

		// opened from the link another device shows, which carries the code after the #.
		const linked = location.hash.match(/^#sync=([0-9A-Za-z-]+)$/)?.[1];
		// an empty URL keeps the page and drops the #, so the code doesn't linger in the address bar.
		if (linked) void replaceState('', {});

		await this.#catalogReady;
		if (linked && normalizeCode(linked) !== this.syncCode) void this.joinDevices(linked);
		else void this.syncDevices();
		void this.sync();
		this.vectors = await loadVectors(this.catalog);
		this.vectorsLoaded = true;
	}

	async refresh() {
		this.myFilms = await listMyFilms();
		this.changed();
	}

	/** something linked devices share changed here, so send it to them soon. */
	changed() {
		if (!this.syncCode) return;
		clearTimeout(this.#sendTimer);
		this.#sendTimer = setTimeout(() => void this.syncDevices(), SEND_AFTER_MS);
	}

	// after another device sent something. doesn't call changed(), that would only echo it back.
	async #reload() {
		this.myFilms = await listMyFilms();
		this.trash = await listTrash();
		this.seeds = (await getSetting<number[]>('seeds')) ?? [];
		this.username = (await getSetting<string>('username')) ?? null;
	}

	/** one at a time, so two syncs never merge against the same starting point. */
	syncDevices(join = false): Promise<boolean> {
		const run = this.#deviceQueue.then(() => this.#syncDevices(join));
		this.#deviceQueue = run.catch(() => undefined);
		return run;
	}

	async #syncDevices(join: boolean): Promise<boolean> {
		const code = this.syncCode;
		if (!code) return false;
		await this.#catalogReady;
		this.#lastDeviceSync = Date.now();
		this.deviceSyncing = true;
		try {
			const { changed } = await syncDevices(code, this.catalog, { join });
			if (changed) await this.#reload();
			this.deviceStatus = `Synced at ${new Date().toLocaleTimeString(undefined, { timeStyle: 'short' })}`;
			return true;
		} catch (err) {
			if (err instanceof EmptyRoomError || err instanceof WrongCodeError) {
				this.deviceStatus = err.message;
			} else if (err instanceof TypeError || err instanceof ApiError) {
				this.deviceStatus = "Couldn't reach the other devices. Your films are still here.";
			} else {
				console.error(err);
				this.deviceStatus = `Syncing failed: ${err instanceof Error ? err.message : String(err)}`;
			}
			return false;
		} finally {
			this.deviceSyncing = false;
		}
	}

	/** starts sharing this device's films under a new code. */
	async linkDevices() {
		this.syncCode = newCode();
		await setSetting('syncCode', this.syncCode);
		void navigator.storage?.persist?.();
		await this.syncDevices();
	}

	/** joins devices that already share a code. false if the code is wrong or unknown. */
	async joinDevices(input: string): Promise<boolean> {
		const code = normalizeCode(input);
		if (!code) {
			this.deviceStatus = "That doesn't look like a code. It has 20 letters and digits.";
			return false;
		}
		const previous = this.syncCode;
		this.syncCode = code;
		if (await this.syncDevices(true)) {
			await setSetting('syncCode', code);
			void navigator.storage?.persist?.();
			return true;
		}
		this.syncCode = previous;
		return false;
	}

	/** this device stops syncing. the others keep going, and nothing is removed anywhere. */
	async unlinkDevices() {
		clearTimeout(this.#sendTimer);
		await this.#deviceQueue;
		await forgetSync();
		this.syncCode = null;
		this.deviceStatus = '';
	}

	async sync(): Promise<SyncResult | undefined> {
		if (!this.username) return;
		this.#lastSync = Date.now();
		this.syncStatus = 'Checking your diary...';
		try {
			const result = await syncDiary(this.username, this.catalog);
			await this.refresh();
			this.syncStatus = `Synced with ${this.username}'s diary`;
			return result;
		} catch (err) {
			if (err instanceof UnknownUserError) {
				this.syncStatus = err.message;
			} else if (err instanceof TypeError || err instanceof ApiError) {
				// fetch throws a TypeError when the network is down.
				this.syncStatus = "Couldn't reach Letterboxd. Your films are still here, try again later.";
			} else {
				console.error(err);
				this.syncStatus = `Syncing failed: ${err instanceof Error ? err.message : String(err)}`;
			}
		}
	}

	syncIfStale() {
		if (Date.now() - this.#lastSync > RESYNC_AFTER_MS) void this.sync();
		if (Date.now() - this.#lastDeviceSync > RESYNC_AFTER_MS) void this.syncDevices();
	}

	async saveUsername(name: string) {
		const previous = this.username;
		this.username = name;
		await setSetting('username', name);
		this.changed();

		const result = await this.sync();
		if (!result) return;
		showToast(
			result.added ? `Added ${result.added} films from ${name}'s diary` : `Saved ${name}`,
			async () => {
				this.username = previous;
				await setSetting('username', previous);
				this.changed();
				await result.undo();
				await this.refresh();
				this.syncStatus = '';
			}
		);
	}

	async imported(result: ImportResult) {
		this.unmatched = result.unmatched;
		await setSetting('unmatched', result.unmatched);
		await this.refresh();
	}

	resetFilters() {
		const previous = $state.snapshot(this.filters);
		this.filters = structuredClone(defaultFilters);
		showToast('Filters reset', () => (this.filters = previous));
	}

	async setSeeds(seeds: number[]) {
		this.seeds = seeds;
		await setSetting('seeds', seeds);
		this.changed();
	}

	async throwAway(tmdbId: number) {
		await addToTrash(tmdbId);
		this.trash = await listTrash();
		this.changed();
	}

	async restore(tmdbIds: number[]): Promise<TrashEntry[]> {
		const removed = await restoreFromTrash(tmdbIds);
		this.trash = await listTrash();
		this.changed();
		return removed;
	}

	async putBack(entries: TrashEntry[]) {
		await putBackInTrash(entries);
		this.trash = await listTrash();
		this.changed();
	}
}

export const library = new Library();
