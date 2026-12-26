import { assetUrl } from "@src/utils/assetUrl";

export default class HttpService {
    /** Load a JSON file from `public/`. */
    async get(path: string): Promise<unknown> {
        const url = assetUrl(path);
        // Always check for a newer version, so edited translations show up.
        const response = await fetch(url, { cache: "no-cache" });
        if (!response.ok) {
            throw new Error(`Failed to load '${url}': ${response.status} ${response.statusText}`);
        }

        return response.json();
    }
}
