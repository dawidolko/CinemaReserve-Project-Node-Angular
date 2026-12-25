/*
 * Languages. The address says which one is on: Polish at /, English under /en. The dictionary is loaded before the first
 * page is drawn and changing the language opens the same page at the other address, so texts never change under a pipe
 * and every page can be linked in both languages. All dates and hours are those of the cinemas, in Warsaw.
 */
import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';

export type Lang = 'pl' | 'en';
type Tree = { [key: string]: string | Tree };

const ZONE = 'Europe/Warsaw';
export const langOf = (path: string): Lang => (/^\/en(\/|$)/.test(path) ? 'en' : 'pl');
export const baseHref = () => (langOf(location.pathname) === 'en' ? '/en/' : '/');

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang: Lang = langOf(location.pathname);
  readonly locale = this.lang === 'pl' ? 'pl-PL' : 'en-GB';
  private words: Tree = {};
  private plural = new Intl.PluralRules(this.locale);
  private formats = new Map<string, Intl.DateTimeFormat>();

  async load() {
    this.words = (this.lang === 'pl' ? await import('../../../i18n/pl.json') : await import('../../../i18n/en.json')).default;
  }

  /*
   * "booking.seats" with { count: 3 } reads booking.seats_few when the language has such a form. {name} in a text is
   * replaced by the value of that name. A missing key shows itself.
   */
  t(key: string, values: Record<string, string | number> = {}): string {
    const count = values['count'];
    const form = typeof count === 'number' ? this.find(`${key}_${this.plural.select(count)}`) ?? this.find(`${key}_other`) : undefined;
    return (form ?? this.find(key) ?? key).replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all));
  }

  has(key: string) { return this.find(key) !== undefined; }

  private find(key: string): string | undefined {
    const value = key.split('.').reduce<string | Tree | undefined>((tree, part) => (typeof tree === 'object' ? tree[part] : undefined), this.words);
    return typeof value === 'string' ? value : undefined;
  }

  /* The Polish or English field of a record: pick(film, 'title') reads titlePl or title, pick(offer, 'name') namePl or nameEn. */
  pick(record: object | null | undefined, field: string): string {
    const values = (record ?? {}) as Record<string, string | undefined>;
    const english = values[`${field}En`] ?? values[field];
    return (this.lang === 'pl' ? values[`${field}Pl`] || english : english || values[`${field}Pl`]) || '';
  }

  /* A text of the panel ("hero_title", "hero_title_pl"). */
  content(texts: Record<string, string>, key: string) {
    return (this.lang === 'pl' && texts[`${key}_pl`]) || texts[key] || '';
  }

  private format(options: Intl.DateTimeFormatOptions) {
    const key = JSON.stringify(options);
    if (!this.formats.has(key)) this.formats.set(key, new Intl.DateTimeFormat(this.locale, { timeZone: ZONE, ...options }));
    return this.formats.get(key)!;
  }

  date(value: string | Date, options: Intl.DateTimeFormatOptions) { return this.format(options).format(new Date(value)); }
  time(value: string | Date) { return this.date(value, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  /* "today", "tomorrow" or "Friday, 1 January". `day` is 2026-12-25; noon keeps it on that day in every zone. */
  day(day: string, today?: string) {
    if (today) {
      const distance = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
      if (distance === 0) return this.t('day.today');
      if (distance === 1) return this.t('day.tomorrow');
    }
    return this.date(`${day}T12:00:00Z`, { weekday: 'long', day: 'numeric', month: 'long' });
  }
  /* The month as it reads after a number: "stycznia", not "styczeń". */
  month(day: string) { return this.format({ day: 'numeric', month: 'long' }).formatToParts(new Date(`${day}T12:00:00Z`)).find((part) => part.type === 'month')!.value; }
  dayOf(value: string | Date) { return new Intl.DateTimeFormat('sv-SE', { timeZone: ZONE }).format(new Date(value)); }

  /* Grosze as money. Whole amounts lose the ",00" on buttons (short). */
  money(grosze: number, short = false) {
    const digits = short && grosze % 100 === 0 ? 0 : 2;
    return new Intl.NumberFormat(this.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(grosze / 100) + '\u00a0zł';
  }
  number(value: number, digits = 0) { return new Intl.NumberFormat(this.locale, { maximumFractionDigits: digits }).format(value); }
  length(minutes: number) {
    const hours = Math.floor(minutes / 60);
    if (!hours) return `${minutes}\u00a0min`;
    return `${hours}\u00a0${this.t('unit.hour')}${minutes % 60 ? ` ${minutes % 60}\u00a0min` : ''}`;
  }

  /* The same page in the other language. */
  otherAddress() {
    const { pathname, search, hash } = location;
    const path = this.lang === 'en' ? pathname.replace(/^\/en\/?/, '/') : `/en${pathname}`;
    return path + search + hash;
  }
}

@Pipe({ name: 't', standalone: true })
export class TPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(key: string, values?: Record<string, string | number>) { return this.i18n.t(key, values); }
}

@Pipe({ name: 'pick', standalone: true })
export class PickPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(record: object | null | undefined, field: string) { return this.i18n.pick(record, field); }
}

@Pipe({ name: 'money', standalone: true })
export class MoneyPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(grosze: number, short = false) { return this.i18n.money(grosze, short); }
}

@Pipe({ name: 'clock', standalone: true })
export class ClockPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(value: string | Date) { return this.i18n.time(value); }
}

@Pipe({ name: 'day', standalone: true })
export class DayPipe implements PipeTransform {
  private i18n = inject(I18n);
  /* Takes a day or a moment. */
  transform(value: string, today?: string) { return this.i18n.day(value.length > 10 ? this.i18n.dayOf(value) : value, today); }
}

@Pipe({ name: 'length', standalone: true })
export class LengthPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(minutes: number) { return this.i18n.length(minutes); }
}
