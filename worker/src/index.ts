import { tmdbIdFromLetterboxd } from './letterboxd';
import { pickBestMatch } from './match';
import { isValidPut, ROOM_ID } from './room';
import { fetchDiary, USERNAME } from './rss';
import type { SyncRoom } from './sync';
import { getFilm, getSummary, searchMovies } from './tmdb';

export { SyncRoom } from './sync';

interface Env {
	TMDB_TOKEN: string;
	ALLOWED_ORIGINS: string;
	SYNC: DurableObjectNamespace<SyncRoom>;
}

const WEEK = 7 * 24 * 60 * 60;
// short enough that a newly logged film shows up within a minute.
const RSS_CACHE = 60;

function json(body: unknown, status = 200, maxAge = 0): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': maxAge ? `public, max-age=${maxAge}` : 'no-store'
		}
	});
}

async function findTmdbId(env: Env, title: string, year?: number, uri?: string) {
	const exact = await searchMovies(env.TMDB_TOKEN, title, year);
	const match = pickBestMatch(exact, title, year);
	if (match) return match.id;

	// the year filter on TMDB is strict, so try again without it and let pickBestMatch allow +-1.
	if (year) {
		const loose = pickBestMatch(await searchMovies(env.TMDB_TOKEN, title), title, year);
		if (loose) return loose.id;
	}

	return uri ? tmdbIdFromLetterboxd(uri) : undefined;
}

async function room(request: Request, env: Env, id: string): Promise<Response> {
	if (!ROOM_ID.test(id)) return json({ error: 'invalid room' }, 400);
	const stub = env.SYNC.get(env.SYNC.idFromName(id));

	if (request.method === 'GET') {
		const state = await stub.read();
		return state ? json(state) : json({ error: 'empty room' }, 404);
	}
	if (request.method === 'DELETE') {
		await stub.clear();
		return json({ ok: true });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'invalid body' }, 400);
	}
	if (!isValidPut(body)) return json({ error: 'invalid body' }, 400);
	const result = await stub.write(body.base, body.data);
	return result.ok ? json({ version: result.version }) : json(result.current, 409);
}

async function route(url: URL, env: Env): Promise<Response> {
	if (url.pathname === '/match') {
		const title = url.searchParams.get('title')?.trim();
		if (!title) return json({ error: 'title is required' }, 400);
		const year = Number(url.searchParams.get('year')) || undefined;
		const uri = url.searchParams.get('uri') ?? undefined;

		const id = await findTmdbId(env, title, year, uri);
		const film = id && (await getFilm(env.TMDB_TOKEN, id));
		return film ? json(film, 200, WEEK) : json({ error: 'no match' }, 404, WEEK);
	}

	const movie = url.pathname.match(/^\/movie\/(\d+)$/);
	if (movie) {
		const film = await getFilm(env.TMDB_TOKEN, Number(movie[1]));
		return film ? json(film, 200, WEEK) : json({ error: 'not found' }, 404, WEEK);
	}

	const summary = url.pathname.match(/^\/summary\/(\d+)$/);
	if (summary) {
		const text = await getSummary(env.TMDB_TOKEN, Number(summary[1]));
		return text === undefined
			? json({ error: 'not found' }, 404, WEEK)
			: json({ summary: text }, 200, WEEK);
	}

	const rss = url.pathname.match(/^\/rss\/([^/]+)$/);
	if (rss) {
		const username = rss[1].toLowerCase();
		if (!USERNAME.test(username)) return json({ error: 'invalid username' }, 400);
		const diary = await fetchDiary(username);
		return diary ? json(diary, 200, RSS_CACHE) : json({ error: 'no such user' }, 404, RSS_CACHE);
	}

	return json({ error: 'not found' }, 404);
}

async function cached(request: Request, ctx: ExecutionContext, load: () => Promise<Response>) {
	const cache = caches.default;
	const key = new Request(request.url);
	const hit = await cache.match(key);
	if (hit) return hit;

	const res = await load();
	if (res.headers.get('Cache-Control')?.includes('max-age')) {
		ctx.waitUntil(cache.put(key, res.clone()));
	}
	return res;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const origin = request.headers.get('Origin');
		const cors: Record<string, string> =
			origin && env.ALLOWED_ORIGINS.split(',').includes(origin)
				? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
				: {};

		if (request.method === 'OPTIONS') {
			return new Response(null, {
				headers: {
					...cors,
					'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
					'Access-Control-Allow-Headers': 'Content-Type'
				}
			});
		}

		const url = new URL(request.url);
		const sync = url.pathname.match(/^\/sync\/([^/]+)$/);
		if (!sync && request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
		if (sync && !['GET', 'PUT', 'DELETE'].includes(request.method)) {
			return json({ error: 'method not allowed' }, 405);
		}

		let res: Response;
		try {
			res = sync
				? await room(request, env, sync[1])
				: await cached(request, ctx, () => route(url, env));
		} catch (err) {
			console.error(err);
			res = json({ error: 'upstream error' }, 502);
		}

		res = new Response(res.body, res);
		for (const [key, value] of Object.entries(cors)) res.headers.set(key, value);
		return res;
	}
} satisfies ExportedHandler<Env>;
