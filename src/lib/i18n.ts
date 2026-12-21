// Astro-side i18n: every page string for a locale, and locale-aware URLs.
import { getRelativeLocaleUrl } from 'astro:i18n';
import { siteText as siteEn, type SiteStrings } from '../data/site.ts';
import { siteText as siteRu } from '../data/ru/site.ts';
import { siteText as siteUa } from '../data/ua/site.ts';
import { rules as rulesEn, type RulesStrings } from '../data/rules.ts';
import { rules as rulesRu } from '../data/ru/rules.ts';
import { rules as rulesUa } from '../data/ua/rules.ts';
import { theory as theoryEn, type TheoryStrings } from '../data/theory.ts';
import { theory as theoryRu } from '../data/ru/theory.ts';
import { theory as theoryUa } from '../data/ua/theory.ts';
import { defaultLocale, languageNames, locales, uiFor, type Locale } from './locales.ts';
import { base } from './site-paths.ts';

export { languageNames, locales, type Locale };

const sites: Record<Locale, SiteStrings> = { en: siteEn, ru: siteRu, ua: siteUa };
const rules: Record<Locale, RulesStrings> = { en: rulesEn, ru: rulesRu, ua: rulesUa };
const theories: Record<Locale, TheoryStrings> = { en: theoryEn, ru: theoryRu, ua: theoryUa };

/** Every page string for one locale (the engine's step texts live in data/messages.ts). */
export const text = (locale: Locale) => ({
  ...sites[locale],
  ui: uiFor(locale),
  rules: rules[locale],
  theory: theories[locale],
});

/** Astro.currentLocale → Locale; anything else (e.g. on the 404 page) falls back to English. */
export const toLocale = (value: string | undefined): Locale =>
  (locales as readonly string[]).includes(value ?? '') ? (value as Locale) : defaultLocale;

/** Site route for a locale: localeHref('ru', 'browser/') → "/js-event-loop/ru/browser/". */
export const localeHref = (locale: Locale, route = '') => getRelativeLocaleUrl(locale, route);

/** The locale-free route of a pathname: "/js-event-loop/ru/node/" → "node/". */
export const routeOf = (pathname: string) =>
  pathname.slice(base.length).replace(new RegExp(`^(${locales.join('|')})(/|$)`), '');

/** getStaticPaths for pages under [...locale]: English at the root, the rest under their prefix. */
export const localePaths = () =>
  locales.map((l) => ({ params: { locale: l === defaultLocale ? undefined : l } }));
