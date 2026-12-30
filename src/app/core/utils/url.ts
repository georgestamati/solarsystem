/** The path of a router URL, without the first slash, the query string and the fragment. */
export const urlPath = (url: string): string => url.replace(/^\/|[?#].*$/g, '');
