import { tr, type Strings } from '../i18n/tr';
import { en } from '../i18n/en';
import { Save, type Lang } from './save';

const tables: Record<Lang, Strings> = { tr, en };

export function deviceLang(): Lang {
  const l = (navigator.language || 'en').toLowerCase();
  return l.startsWith('tr') ? 'tr' : 'en';
}

export function currentLang(): Lang {
  const s = Save.data.settings.lang;
  return s === 'auto' ? deviceLang() : s;
}

export function t(key: keyof Strings): string {
  return tables[currentLang()][key] ?? tr[key];
}

/** Turkish-aware uppercase (i -> İ). */
export function upper(s: string): string {
  return s.toLocaleUpperCase(currentLang() === 'tr' ? 'tr-TR' : 'en-US');
}
