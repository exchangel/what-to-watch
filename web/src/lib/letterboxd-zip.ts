import { strFromU8, unzipSync } from 'fflate';
import Papa from 'papaparse';

export interface ExportEntry {
	name: string;
	year: number | null;
	uri: string | null;
	watched: boolean;
	watchedDate: string | null;
	rating: number | null;
	liked: boolean;
	rewatch: boolean;
	inWatchlist: boolean;
	watchlistAdded: string | null;
}

type Row = Record<string, string>;

export class NotAnExportError extends Error {
	constructor() {
		super("This doesn't look like a Letterboxd export. Use the ZIP from Settings > Data > Export.");
	}
}

function readCsv(files: Record<string, Uint8Array>, path: string): Row[] {
	// Letterboxd puts deleted entries in a "deleted/" folder with the same file names.
	const key = Object.keys(files).find(
		(f) => (f === path || f.endsWith('/' + path)) && !f.includes('deleted/')
	);
	if (!key) return [];
	return Papa.parse<Row>(strFromU8(files[key]), { header: true, skipEmptyLines: true }).data;
}

export function parseExport(zip: Uint8Array): ExportEntry[] {
	let files: Record<string, Uint8Array>;
	try {
		files = unzipSync(zip, { filter: (f) => f.name.endsWith('.csv') });
	} catch {
		throw new NotAnExportError();
	}

	const watched = readCsv(files, 'watched.csv');
	const watchlist = readCsv(files, 'watchlist.csv');
	if (!watched.length && !watchlist.length) throw new NotAnExportError();

	// Diary rows link to the diary entry, not the film, so everything is keyed by name and year.
	const entries = new Map<string, ExportEntry>();
	const entryFor = (row: Row) => {
		const year = Number(row.Year) || null;
		const key = `${row.Name}|${year}`;
		let entry = entries.get(key);
		if (!entry) {
			entry = {
				name: row.Name,
				year,
				uri: null,
				watched: false,
				watchedDate: null,
				rating: null,
				liked: false,
				rewatch: false,
				inWatchlist: false,
				watchlistAdded: null
			};
			entries.set(key, entry);
		}
		return entry;
	};

	for (const row of watched) {
		const entry = entryFor(row);
		entry.watched = true;
		entry.uri = row['Letterboxd URI'] || entry.uri;
		entry.watchedDate = latest(entry.watchedDate, row.Date);
	}
	for (const row of readCsv(files, 'diary.csv')) {
		const entry = entryFor(row);
		entry.watched = true;
		entry.watchedDate = latest(entry.watchedDate, row['Watched Date'] || row.Date);
		if (row.Rewatch === 'Yes') entry.rewatch = true;
	}
	for (const row of readCsv(files, 'ratings.csv')) {
		const entry = entryFor(row);
		entry.rating = Number(row.Rating) || null;
		entry.uri ||= row['Letterboxd URI'];
	}
	for (const row of readCsv(files, 'likes/films.csv')) {
		const entry = entryFor(row);
		entry.liked = true;
		entry.uri ||= row['Letterboxd URI'];
	}
	for (const row of watchlist) {
		const entry = entryFor(row);
		entry.inWatchlist = true;
		entry.watchlistAdded = row.Date || null;
		entry.uri ||= row['Letterboxd URI'];
	}

	return [...entries.values()];
}

function latest(a: string | null, b: string | undefined): string | null {
	if (!b) return a;
	return !a || b > a ? b : a;
}
