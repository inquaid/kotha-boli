import bn from './bn.json';
import en from './en.json';
import type { Locale } from '@/types/kotha-boli';

export type I18nKey = keyof typeof bn;

const dictionaries: Record<Locale, Record<I18nKey, string>> = {
  bn,
  en,
};

export function translate(
  locale: Locale,
  key: I18nKey,
  vars?: Record<string, string | number>
): string {
  const raw = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return raw;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{{${k}}}`, String(v)),
    raw
  );
}
