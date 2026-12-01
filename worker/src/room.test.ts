import { describe, expect, it } from 'vitest';
import { isValidPut, MAX_DATA, nextState } from './room';

describe('isValidPut', () => {
	it('accepts a version and base64 data', () => {
		expect(isValidPut({ base: 0, data: 'aGVsbG8=' })).toBe(true);
	});

	it('refuses anything else', () => {
		expect(isValidPut(null)).toBe(false);
		expect(isValidPut({ base: -1, data: 'aGVsbG8=' })).toBe(false);
		expect(isValidPut({ base: 1.5, data: 'aGVsbG8=' })).toBe(false);
		expect(isValidPut({ base: 0, data: '' })).toBe(false);
		expect(isValidPut({ base: 0, data: 'not base64!' })).toBe(false);
		expect(isValidPut({ base: 0, data: 'a'.repeat(MAX_DATA + 1) })).toBe(false);
	});
});

describe('nextState', () => {
	it('starts a room at version 1', () => {
		expect(nextState(null, 0, 'a')).toEqual({
			state: { version: 1, data: 'a' },
			result: { ok: true, version: 1 }
		});
	});

	it('refuses a write based on an old version', () => {
		const current = { version: 3, data: 'b' };
		expect(nextState(current, 2, 'c')).toEqual({ state: null, result: { ok: false, current } });
	});
});
