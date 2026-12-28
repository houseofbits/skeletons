const STALL_TIMEOUT_MS = 30000;
/**
 * Browsers open about 6 connections to a server and queue the rest. Stay below that, or requests
 * that only wait for their turn would look stalled.
 */
const MAX_CONCURRENT = 4;

let running = 0;
const queue: Array<() => void> = [];

async function takeSlot(): Promise<void> {
    if (running < MAX_CONCURRENT) {
        running++;
        return;
    }
    // The slot is handed over by freeSlot(), so `running` stays the same.
    await new Promise<void>((resolve) => queue.push(resolve));
}

function freeSlot() {
    const next = queue.shift();
    if (next) {
        next();
    } else {
        running--;
    }
}

/**
 * Download a file, and fail if no data arrives for a while. Without this a request that hangs,
 * because the server or the network went away, would never fail and so never be retried.
 * Slow downloads are fine as long as they keep moving.
 */
export async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<ArrayBuffer> {
    await takeSlot();
    try {
        return await download(url, init);
    } finally {
        freeSlot();
    }
}

async function download(url: string, init: RequestInit): Promise<ArrayBuffer> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const restartTimer = () => {
        clearTimeout(timer);
        timer = setTimeout(
            () => controller.abort(new Error(`No data received for ${STALL_TIMEOUT_MS / 1000} s`)),
            STALL_TIMEOUT_MS
        );
    };

    restartTimer();
    try {
        const response = await fetch(url, { ...init, signal: controller.signal });
        if (!response.ok) {
            throw new Error(`Server responded with ${response.status} ${response.statusText}`);
        }
        if (!response.body) {
            return await response.arrayBuffer();
        }

        const chunks: Uint8Array[] = [];
        let size = 0;
        const reader = response.body.getReader();
        for (let part = await reader.read(); !part.done; part = await reader.read()) {
            restartTimer();
            chunks.push(part.value);
            size += part.value.byteLength;
        }

        const data = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
            data.set(chunk, offset);
            offset += chunk.byteLength;
        }

        return data.buffer;
    } finally {
        clearTimeout(timer);
    }
}
