export interface ToastMessage {
	id: number;
	message: string;
	undo: () => unknown;
}

let nextId = 1;

// one toast at a time. a new one replaces the old, which can no longer be undone.
export const toast = $state<{ current: ToastMessage | null }>({ current: null });

export function showToast(message: string, undo: () => unknown) {
	toast.current = { id: nextId++, message, undo };
}
