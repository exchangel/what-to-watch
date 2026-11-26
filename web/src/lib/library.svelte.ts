import { ApiError } from './api';
import { combine, loadCatalog, loadVectors } from './catalog';
import { getSetting, listMyFilms, setSetting } from './db';
import { defaultFilters, restoreFilters, type Filters } from './filters';
import type { ImportResult } from './import';
import type { ExportEntry } from './letterboxd-zip';
import type { Vectors } from './recommend';
import { syncDiary, UnknownUserError, type SyncResult } from './sync';
import { showToast } from './toast.svelte';
import { listTrash, putBackInTrash, restoreFromTrash, addToTrash, type TrashEntry } from './trash';
import type { CatalogFilm, MyFilm } from './types';

const RESYNC_AFTER_MS = 60_000;

// Everything the pages share. Lives for the whole visit, so moving between pages is instant.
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
	// True once saved settings are read back, so saving them can't overwrite them with defaults.
	settingsLoaded = $state(false);

	films = $derived(this.myFilms ? combine(this.myFilms, this.catalog) : []);
	byId = $derived(new Map(this.films.map((f) => [f.tmdbId, f])));
	trashIds = $derived(new Set(this.trash.map((t) => t.tmdbId)));

	#loading: Promise<void> | undefined;
	#lastSync = 0;

	load() {
		this.#loading ??= this.#load();
		return this.#loading;
	}

	async #load() {
		// The catalog is a few megabytes, so show my films first and add it when it arrives.
		const catalogLoading = loadCatalog();
		this.myFilms = await listMyFilms();
		this.filters = restoreFilters(await getSetting<Filters>('filters'));
		this.seeds = (await getSetting<number[]>('seeds')) ?? [];
		this.unmatched = (await getSetting<ExportEntry[]>('unmatched')) ?? [];
		this.username = (await getSetting<string>('username')) ?? null;
		this.trash = await listTrash();
		this.settingsLoaded = true;

		this.catalog = await catalogLoading;
		this.catalogLoaded = true;
		void this.sync();
		this.vectors = await loadVectors(this.catalog);
		this.vectorsLoaded = true;
	}

	async refresh() {
		this.myFilms = await listMyFilms();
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
	}

	async saveUsername(name: string) {
		const previous = this.username;
		this.username = name;
		await setSetting('username', name);

		const result = await this.sync();
		if (!result) return;
		showToast(
			result.added ? `Added ${result.added} films from ${name}'s diary` : `Saved ${name}`,
			async () => {
				this.username = previous;
				await setSetting('username', previous);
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
	}

	async throwAway(tmdbId: number) {
		await addToTrash(tmdbId);
		this.trash = await listTrash();
	}

	async restore(tmdbIds: number[]): Promise<TrashEntry[]> {
		const removed = await restoreFromTrash(tmdbIds);
		this.trash = await listTrash();
		return removed;
	}

	async putBack(entries: TrashEntry[]) {
		await putBackInTrash(entries);
		this.trash = await listTrash();
	}
}

export const library = new Library();
