import { retry, wait } from "@src/utils/retry";

const STORAGE_KEY = "last-recovery-reload";
const MIN_INTERVAL_MS = 5 * 60 * 1000;

let isScheduled = false;

/**
 * Last resort when the app can't repair itself. Waits until the server responds, so the
 * exhibit isn't replaced by a browser error page, and never reloads in a tight loop.
 */
export async function reloadPage(reason: string) {
    if (isScheduled) {
        return;
    }
    isScheduled = true;
    console.error(`Reloading the page: ${reason}`);

    const sinceLast = Date.now() - Number(sessionStorage.getItem(STORAGE_KEY) ?? 0);
    await wait(Math.max(0, MIN_INTERVAL_MS - sinceLast));

    await retry(async () => {
        const response = await fetch(window.location.href, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }
    });

    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
    window.location.reload();
}
