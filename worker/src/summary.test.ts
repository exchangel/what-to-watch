import { describe, expect, it } from 'vitest';
import { sentences, shortSummary } from './summary';

describe('sentences', () => {
	it('splits on sentence ends but not on titles', () => {
		expect(sentences('Mr. Smith goes to town. He meets Dr. Jones! Why?')).toEqual([
			'Mr. Smith goes to town.',
			'He meets Dr. Jones!',
			'Why?'
		]);
	});
});

describe('shortSummary', () => {
	it('uses the tagline when there is one', () => {
		expect(shortSummary('  In space no one  can hear you scream. ', 'A crew finds an egg.')).toBe(
			'In space no one can hear you scream.'
		);
	});

	it('takes the opening of the overview without a tagline', () => {
		const overview =
			'A young boxer moves to the city. He trains with an old coach. They become friends over many years of hard work and a lot of setbacks along the way.';
		expect(shortSummary('', overview)).toBe(
			'A young boxer moves to the city. He trains with an old coach.'
		);
	});

	it('stops before a sentence that gives the story away', () => {
		const overview =
			'Two sisters run a bakery. Eventually one of them leaves town for good. Nobody knows why.';
		expect(shortSummary(null, overview)).toBe('Two sisters run a bakery.');
	});

	it('keeps a long first sentence short', () => {
		expect(shortSummary(null, `${'word '.repeat(60)}end.`)).toBeNull();
	});

	it('gives nothing when there is nothing', () => {
		expect(shortSummary(null, null)).toBeNull();
		expect(shortSummary('', 'He dies.')).toBeNull();
	});
});
