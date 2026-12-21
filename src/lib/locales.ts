// Locales and the visualizer's UI strings per locale. Safe for client bundles (no astro:* imports).
import { ui as en, type UiStrings } from '../data/ui.ts';
import { ui as ru } from '../data/ru/ui.ts';
import { ui as ua } from '../data/ua/ui.ts';

/** Must match `i18n.locales` in astro.config.mjs. `en` has no URL prefix. */
export const locales = ['en', 'ru', 'ua'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
/** Each language in its own name, for the language switcher. */
export const languageNames: Record<Locale, string> = { en: 'English', ru: 'Русский', ua: 'Українська' };

/** A translation's shape: the English table with every string widened (ids and colors stay literal). */
export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends object
      ? {
          readonly [K in keyof T]: K extends 'id' | 'color' | 'diagram' | 'mode' | 'slug'
            ? T[K]
            : Widen<T[K]>;
        }
      : T;

const ui: Record<Locale, UiStrings> = { en, ru, ua };
export const uiFor = (locale: Locale) => ui[locale];
