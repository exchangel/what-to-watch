import { describe, expect, it } from 'vitest';
import { merge3, same } from './merge';

type S = { films: Record<string, unknown> };
const s = (films: Record<string, unknown>): S => ({ films });

describe('merge3', () => {
	it('takes changes from either side', () => {
		const base = s({ 1: 'a', 2: 'b' });
		const local = s({ 1: 'a2', 2: 'b' });
		const remote = s({ 1: 'a', 2: 'b2', 3: 'c' });
		expect(merge3(base, local, remote)).toEqual(s({ 1: 'a2', 2: 'b2', 3: 'c' }));
	});

	it('keeps a deletion from either side', () => {
		const base = s({ 1: 'a', 2: 'b' });
		expect(merge3(base, s({ 2: 'b' }), base)).toEqual(s({ 2: 'b' }));
		expect(merge3(base, base, s({ 1: 'a' }))).toEqual(s({ 1: 'a' }));
	});

	it('lets this device win when both changed the same thing', () => {
		expect(merge3(s({ 1: 'a' }), s({ 1: 'mine' }), s({ 1: 'theirs' }))).toEqual(s({ 1: 'mine' }));
		expect(merge3(s({ 1: 'a' }), s({}), s({ 1: 'theirs' }))).toEqual(s({}));
	});

	it('joins two devices that never synced', () => {
		const merged = merge3(s({}), s({ 1: 'a', 2: 'b' }), s({ 2: 'b', 3: 'c' }));
		expect(merged).toEqual(s({ 1: 'a', 2: 'b', 3: 'c' }));
	});

	it('compares objects whatever the key order', () => {
		expect(same({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true);
		const base = s({ 1: { x: 1, y: 2 } });
		expect(merge3(base, s({ 1: { y: 2, x: 1 } }), s({ 1: { x: 5, y: 2 } }))).toEqual(
			s({ 1: { x: 5, y: 2 } })
		);
	});
});
