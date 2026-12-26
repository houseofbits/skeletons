const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;

export function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Run `task` until it succeeds, with growing pauses. Throws the last error after `attempts` tries. */
export async function retry<T>(
    task: () => Promise<T>,
    attempts = Infinity,
    onError: (error: unknown) => void = () => { }
): Promise<T> {
    let delay = FIRST_DELAY_MS;
    for (let attempt = 1; ; attempt++) {
        try {
            return await task();
        } catch (e) {
            onError(e);
            if (attempt >= attempts) {
                throw e;
            }
        }
        await wait(delay);
        delay = Math.min(delay * 2, MAX_DELAY_MS);
    }
}
