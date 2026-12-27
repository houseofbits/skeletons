import { assetUrl } from "@src/utils/assetUrl";
import { fetchWithTimeout } from "@src/utils/fetchWithTimeout";

export default class HttpService {
    /** Load a JSON file from `public/`. */
    async get(path: string): Promise<unknown> {
        // Always check for a newer version, so edited translations show up.
        const data = await fetchWithTimeout(assetUrl(path), { cache: "no-cache" });

        return JSON.parse(new TextDecoder().decode(data));
    }
}
