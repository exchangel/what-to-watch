import { DurableObject } from 'cloudflare:workers';
import { nextState, type PutResult, type RoomState } from './room';

export class SyncRoom extends DurableObject {
	async read(): Promise<RoomState | null> {
		return (await this.ctx.storage.get<RoomState>('state')) ?? null;
	}

	async write(base: number, data: string): Promise<PutResult> {
		const { state, result } = nextState(await this.read(), base, data);
		if (state) await this.ctx.storage.put('state', state);
		return result;
	}

	async clear() {
		await this.ctx.storage.deleteAll();
	}
}
