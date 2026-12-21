// The page's locale for the visualizer island, and its UI strings.
import { createContext, useContext } from 'react';
import { defaultLocale, uiFor, type Locale } from '../../lib/locales.ts';

export const LocaleContext = createContext<Locale>(defaultLocale);
export const useUi = () => uiFor(useContext(LocaleContext));
