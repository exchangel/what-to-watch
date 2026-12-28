// lets the site open on a phone with no signal: the app itself is kept from the last visit,
// and the catalog and vectors from the last time they loaded.
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';

const sw = self as unknown as ServiceWorkerGlobalScope;

const APP = `app-${version}`;
const DATA = 'data';
const appFiles = [...immutable, ...assets, ...prerendered].map(
	({ path }) => new URL(path, sw.registration.scope).pathname
);
const inApp = new Set(appFiles);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(APP)
			.then((cache) => cache.addAll(appFiles))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((k) => k !== APP && k !== DATA).map((k) => caches.delete(k)))
			)
			.then(() => sw.clients.claim())
	);
});

async function fromNetwork(request: Request): Promise<Response> {
	const cache = await caches.open(DATA);
	try {
		const res = await fetch(request);
		if (res.ok) await cache.put(request, res.clone());
		return res;
	} catch (err) {
		const cached =
			(await cache.match(request)) ??
			// any page will do offline, the app works out the rest.
			(request.mode === 'navigate' ? await caches.match('/') : null);
		if (cached) return cached;
		throw err;
	}
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== sw.location.origin) return;

	if (inApp.has(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((hit) => hit ?? fetch(request)));
		return;
	}
	event.respondWith(fromNetwork(request));
});
