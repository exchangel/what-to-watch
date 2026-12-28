import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';

// a sync code is 100 random bits, written in crockford base32 so it can be typed:
// no i, L, O or U, and those are read as the digits they look like.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 20;

export function newCode(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
	return Array.from(bytes, (b) => ALPHABET[b & 31]).join('');
}

/** the code without dashes or spaces, or null if it can't be one. */
export function normalizeCode(input: string): string | null {
	const code = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
	return code.length === LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

export function formatCode(code: string): string {
	return code.match(/.{1,4}/g)!.join('-');
}

async function sha256(text: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest('SHA-256', strToU8(text)));
}

export interface SyncKeys {
	room: string;
	key: CryptoKey;
}

/** the server only ever sees the room name, which can't be turned back into the code. */
export async function keysFor(code: string): Promise<SyncKeys> {
	const room = Array.from((await sha256(`room:${code}`)).slice(0, 16), (b) =>
		b.toString(16).padStart(2, '0')
	).join('');
	const key = await crypto.subtle.importKey(
		'raw',
		(await sha256(`key:${code}`)) as Uint8Array<ArrayBuffer>,
		'AES-GCM',
		false,
		['encrypt', 'decrypt']
	);
	return { room, key };
}

function toBase64(bytes: Uint8Array): string {
	let text = '';
	for (let i = 0; i < bytes.length; i += 0x8000) {
		text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	}
	return btoa(text);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
	return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export async function seal(key: CryptoKey, value: unknown): Promise<string> {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const plain = gzipSync(strToU8(JSON.stringify(value)));
	const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
	const out = new Uint8Array(iv.length + cipher.length);
	out.set(iv);
	out.set(cipher, iv.length);
	return toBase64(out);
}

export class WrongCodeError extends Error {}

export async function open<T>(key: CryptoKey, data: string): Promise<T> {
	const bytes = fromBase64(data);
	let plain: ArrayBuffer;
	try {
		plain = await crypto.subtle.decrypt(
			{ name: 'AES-GCM', iv: bytes.subarray(0, 12) },
			key,
			bytes.subarray(12)
		);
	} catch {
		throw new WrongCodeError("This data can't be read with this code.");
	}
	return JSON.parse(strFromU8(gunzipSync(new Uint8Array(plain)))) as T;
}
