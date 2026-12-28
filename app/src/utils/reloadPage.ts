import { fetchWithTimeout } from "@src/utils/fetchWithTimeout";
import { retry, wait } from "@src/utils/retry";

const STORAGE_KEY = "last-recovery-reload";
const MIN_INTERVAL_MS = 24 * 60 * 60 * 1000;

let isScheduled = false;

/**
 * Last resort when the app can't repair itself. Reloads at most once a day, so a fault that
 * a reload doesn't fix can't keep restarting the exhibit. Waits until the server responds, so
 * the exhibit isn't replaced by a browser error page, and gives up if `isNeeded` turns false.
 */
export async function reloadPage(reason: string, isNeeded: () => boolean) {
    if (isScheduled) {
        return;
    }

    isScheduled = true;

    const sinceLast = Date.now() - Number(sessionStorage.getItem(STORAGE_KEY) ?? 0);
    if (sinceLast < MIN_INTERVAL_MS) {
        console.error(`Already reloaded in the last 24 hours, waiting: ${reason}`);
        // The clock may have been set back since the last reload.
        await wait(Math.min(MIN_INTERVAL_MS - sinceLast, MIN_INTERVAL_MS));
    }

    if (isNeeded()) {
        console.error(`Reloading the page: ${reason}`);
    }

    await retry(async () => {
        if (isNeeded()) {
            await fetchWithTimeout(window.location.href, { cache: "no-store" });
        }
    });

    if (!isNeeded()) {
        console.log("Recovered, the page is not reloaded.");
        isScheduled = false;
        return;
    }

    sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
    window.location.reload();
}
