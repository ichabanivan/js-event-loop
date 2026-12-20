// URL helpers shared by pages and components.

/** Site base with exactly one trailing slash, e.g. "/js-event-loop/". */
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Absolute href for a site route: href('browser/') → "/js-event-loop/browser/". */
export const href = (route = '') => `${base}${route}`;
