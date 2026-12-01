import { describe, expect, it } from 'vitest';
import {
	formatCode,
	keysFor,
	newCode,
	normalizeCode,
	open,
	seal,
	WrongCodeError
} from './sync-code';

describe('sync codes', () => {
	it('are 20 typeable characters', () => {
		const code = newCode();
		expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{20}$/);
		expect(normalizeCode(formatCode(code))).toBe(code);
	});

	it('forgive dashes, spaces, case and look-alike letters', () => {
		expect(normalizeCode('abcd-efgh jkmn-pqrs-tvwo')).toBe('ABCDEFGHJKMNPQRSTVW0');
		expect(normalizeCode('1lI1-0000-0000-0000-0000')).toBe('11110000000000000000');
	});

	it('refuse anything that is not a code', () => {
		expect(normalizeCode('too short')).toBeNull();
		expect(normalizeCode('UUUU-0000-0000-0000-0000')).toBeNull();
	});

	it('name the same room on every device', async () => {
		const code = newCode();
		const [a, b] = await Promise.all([keysFor(code), keysFor(code)]);
		expect(a.room).toMatch(/^[0-9a-f]{32}$/);
		expect(a.room).toBe(b.room);
		expect((await keysFor(newCode())).room).not.toBe(a.room);
	});
});

describe('seal and open', () => {
	it('round trip a value', async () => {
		const { key } = await keysFor(newCode());
		const value = { films: { 1: { rating: 4.5 } }, name: 'çağ' };
		expect(await open(key, await seal(key, value))).toEqual(value);
	});

	it('fail with another code', async () => {
		const sealed = await seal((await keysFor(newCode())).key, { a: 1 });
		await expect(open((await keysFor(newCode())).key, sealed)).rejects.toBeInstanceOf(
			WrongCodeError
		);
	});
});
