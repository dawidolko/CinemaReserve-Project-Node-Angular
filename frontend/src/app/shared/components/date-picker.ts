/* A date field of our own: a button with the date and a month to choose from, usable with arrows, Page Up/Down and Escape. */
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, forwardRef, inject, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { IconComponent } from './icon';

const DAY = 86400000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

@Component({
  selector: 'app-date',
  standalone: true,
  imports: [IconComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateComponent), multi: true }],
  template: `
    <button #trigger type="button" class="trigger" [id]="inputId()" aria-haspopup="dialog" [attr.aria-expanded]="open()" [attr.aria-label]="label() ? label() + ': ' + shown() : null" (click)="toggle()">
      <span [class.empty]="!value()">{{ shown() }}</span><app-icon name="calendar" [size]="20" />
    </button>
    @if (open()) {
      <div class="panel" role="dialog" [attr.aria-label]="label() || ('date.pick' | t)" (keydown)="key($event)">
        <div class="top">
          <button type="button" class="icon-btn" [attr.aria-label]="'date.before' | t" (click)="month(-1)"><app-icon name="left" /></button>
          <strong aria-live="polite">{{ title() }}</strong>
          <button type="button" class="icon-btn" [attr.aria-label]="'date.after' | t" (click)="month(1)"><app-icon name="right" /></button>
        </div>
        <div class="grid names" aria-hidden="true">@for (name of names; track $index) { <span>{{ name }}</span> }</div>
        <div class="grid">
          @for (day of days(); track day.iso) {
            <button type="button" [class.other]="day.other" [class.on]="day.iso === value()" [attr.aria-pressed]="day.iso === value()" [tabindex]="day.iso === cursor() ? 0 : -1"
              [attr.data-day]="day.iso" [attr.aria-label]="i18n.day(day.iso)" (click)="choose(day.iso)">{{ day.number }}</button>
          }
        </div>
        @if (optional()) { <button type="button" class="btn btn-line btn-small clear" (click)="choose('')">{{ 'date.clear' | t }}</button> }
      </div>
    }`,
  styles: [`
    :host { position: relative; display: block; }
    .trigger { display: flex; width: 100%; min-height: 48px; align-items: center; justify-content: space-between; gap: 10px; padding: 0 12px 0 14px; text-align: left; cursor: pointer; background: var(--ground); color: var(--ink); border: 1.5px solid var(--edge); border-radius: 4px; white-space: nowrap; }
    .trigger:hover, .trigger[aria-expanded='true'] { border-color: var(--ink); }
    .empty { color: var(--soft); }
    .panel { position: absolute; z-index: 60; top: calc(100% + 6px); left: 0; width: 316px; max-width: 88vw; padding: 10px; background: var(--ground); border: 1.5px solid var(--ink); border-radius: 4px; box-shadow: var(--shade); }
    .top { display: flex; align-items: center; justify-content: space-between; }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
    .names { color: var(--soft); font-size: 0.85rem; padding-block: 4px; }
    .grid button { min-height: 40px; background: none; border: 0; border-radius: 3px; cursor: pointer; font-variant-numeric: tabular-nums; }
    .grid button:hover { background: var(--raise); }
    .grid .other { color: var(--soft); }
    .grid .on { background: var(--ink); color: var(--ground); font-weight: 600; }
    .clear { width: 100%; margin-top: 8px; }
  `],
})
export class DateComponent implements ControlValueAccessor {
  i18n = inject(I18n);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  label = input('');
  inputId = input('');
  optional = input(false);
  value = signal('');
  cursor = signal(iso(Date.now()));
  open = signal(false);
  names = Array.from({ length: 7 }, (_, i) => this.i18n.date(`2024-01-0${i + 1}T12:00:00Z`, { weekday: 'short' }));
  shown = computed(() => (this.value() ? this.i18n.date(`${this.value()}T12:00:00Z`, { day: 'numeric', month: 'short', year: 'numeric' }) : this.i18n.t('date.none')));
  title = computed(() => this.i18n.date(`${this.cursor()}T12:00:00Z`, { month: 'long', year: 'numeric' }));
  days = computed(() => {
    const month = this.cursor().slice(0, 7);
    const first = Date.parse(`${month}-01`);
    const start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY;
    return Array.from({ length: 42 }, (_, i) => iso(start + i * DAY)).map((day) => ({ iso: day, number: Number(day.slice(8)), other: !day.startsWith(month) }));
  });
  private changed: (value: string) => void = () => {};
  private touched: () => void = () => {};

  writeValue(value: string) { this.value.set(value || ''); }
  registerOnChange(fn: (value: string) => void) { this.changed = fn; }
  registerOnTouched(fn: () => void) { this.touched = fn; }

  toggle() {
    if (this.open()) return this.close();
    this.cursor.set(this.value() || iso(Date.now()));
    this.open.set(true);
    this.focus();
  }

  private close() {
    this.open.set(false);
    this.touched();
    this.trigger().nativeElement.focus();
  }

  private focus() { setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(`[data-day="${this.cursor()}"]`)?.focus()); }

  month(step: number) {
    const date = new Date(`${this.cursor().slice(0, 7)}-01T00:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() + step);
    this.cursor.set(iso(date.getTime()));
  }

  choose(day: string) {
    this.value.set(day);
    this.changed(day);
    this.close();
  }

  key(event: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.close();
    } else if (event.key in steps && (event.target as HTMLElement).dataset['day']) {
      this.cursor.set(iso(Date.parse(this.cursor()) + steps[event.key] * DAY));
      this.focus();
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      this.month(event.key === 'PageUp' ? -1 : 1);
      this.focus();
    } else return;
    event.preventDefault();
  }

  @HostListener('document:pointerdown', ['$event'])
  outside(event: Event) { if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.open.set(false); }
}
