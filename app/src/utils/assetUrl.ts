/** Resolve a path in `public/` against the base path the app is served from. */
export function assetUrl(path: string): string {
    return import.meta.env.BASE_URL + path.replace(/^\//, "");
}
