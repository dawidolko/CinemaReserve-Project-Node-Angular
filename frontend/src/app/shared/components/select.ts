/*
 * A select of our own: a button that opens a list. It follows the "select-only combobox" pattern of ARIA: focus stays on
 * the button, arrows move the active option, letters jump, Enter chooses, Escape closes. Works with ngModel.
 */
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, forwardRef, inject, input, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon';

export interface Option { value: string | number | null; label: string; hint?: string }

let count = 0;

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
    <button #trigger type="button" role="combobox" class="trigger" aria-haspopup="listbox" [id]="inputId() || id" [disabled]="disabled()"
      [attr.aria-expanded]="open()" [attr.aria-controls]="id + '-list'" [attr.aria-label]="label() ? label() + ': ' + shown() : null"
      [attr.aria-activedescendant]="open() ? id + '-' + active() : null" (click)="toggle()" (keydown)="key($event)">
      <span class="value">{{ shown() }}</span><app-icon name="down" [size]="18" />
    </button>
    <ul role="listbox" [id]="id + '-list'" [attr.aria-label]="label() || null" [hidden]="!open()" [class.above]="above()">
      @for (option of options(); track option.value; let i = $index) {
        <li role="option" [id]="id + '-' + i" [class.active]="i === active()" [attr.aria-selected]="option.value === value()" (click)="choose(i)" (mousemove)="active.set(i)">
          <span>{{ option.label }}@if (option.hint) { <small>{{ option.hint }}</small> }</span>
          @if (option.value === value()) { <app-icon name="check" [size]="18" /> }
        </li>
      }
    </ul>`,
  styles: [`
    :host { position: relative; display: block; min-width: 0; }
    .trigger { display: flex; width: 100%; min-height: 48px; align-items: center; justify-content: space-between; gap: 10px; padding: 0 12px 0 14px; text-align: left; cursor: pointer; background: var(--ground); color: var(--ink); border: 1.5px solid var(--edge); border-radius: 4px; }
    .trigger:hover, .trigger[aria-expanded='true'] { border-color: var(--ink); }
    .trigger:disabled { background: var(--sunk); color: var(--soft); border-color: transparent; cursor: not-allowed; }
    .value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    app-icon { transition: transform 0.15s; }
    .trigger[aria-expanded='true'] app-icon { transform: rotate(180deg); }
    ul { position: absolute; z-index: 60; left: 0; top: calc(100% + 6px); min-width: 100%; max-width: min(92vw, 420px); max-height: 320px; overflow: auto; margin: 0; padding: 6px; list-style: none; background: var(--ground); border: 1.5px solid var(--ink); border-radius: 4px; box-shadow: var(--shade); }
    ul.above { top: auto; bottom: calc(100% + 6px); }
    ul[hidden] { display: none; }
    li { display: flex; align-items: center; justify-content: space-between; gap: 18px; min-height: 44px; padding: 6px 10px; cursor: pointer; border-radius: 3px; }
    li.active { background: var(--raise); }
    li[aria-selected='true'] { font-weight: 600; }
    small { display: block; color: var(--soft); font-weight: 400; }
  `],
})
export class SelectComponent implements ControlValueAccessor {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  readonly id = `select-${++count}`;
  options = input.required<Option[]>();
  label = input('');
  placeholder = input('');
  inputId = input('');
  value = signal<Option['value']>(null);
  open = signal(false);
  above = signal(false);
  active = signal(0);
  disabled = signal(false);
  shown = computed(() => this.options().find((option) => option.value === this.value())?.label ?? this.placeholder());
  private typed = '';
  private typedAt = 0;
  private changed: (value: Option['value']) => void = () => {};
  private touched: () => void = () => {};

  writeValue(value: Option['value']) { this.value.set(value ?? null); }
  registerOnChange(fn: (value: Option['value']) => void) { this.changed = fn; }
  registerOnTouched(fn: () => void) { this.touched = fn; }
  setDisabledState(disabled: boolean) { this.disabled.set(disabled); }

  toggle() { if (this.open()) this.close(); else this.show(); }

  private show() {
    this.active.set(Math.max(0, this.options().findIndex((option) => option.value === this.value())));
    const box = this.host.nativeElement.getBoundingClientRect();
    this.above.set(innerHeight - box.bottom < 260 && box.top > innerHeight - box.bottom);
    this.open.set(true);
    this.reveal();
  }

  private close() {
    this.open.set(false);
    this.touched();
  }

  private reveal() { setTimeout(() => document.getElementById(`${this.id}-${this.active()}`)?.scrollIntoView({ block: 'nearest' })); }

  choose(index: number) {
    const option = this.options()[index];
    if (!option) return;
    this.value.set(option.value);
    this.changed(option.value);
    this.close();
    this.trigger().nativeElement.focus();
  }

  key(event: KeyboardEvent) {
    const last = this.options().length - 1;
    const moves: Record<string, number> = { ArrowDown: this.active() + 1, ArrowUp: this.active() - 1, Home: 0, End: last, PageDown: this.active() + 8, PageUp: this.active() - 8 };
    if (event.key in moves) {
      event.preventDefault();
      if (!this.open()) return this.show();
      this.active.set(Math.min(last, Math.max(0, moves[event.key])));
      this.reveal();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (this.open()) this.choose(this.active()); else this.show();
    } else if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    } else if (event.key === 'Tab') {
      if (this.open()) this.close();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      this.typed = Date.now() - this.typedAt < 700 ? this.typed + event.key.toLowerCase() : event.key.toLowerCase();
      this.typedAt = Date.now();
      const found = this.options().findIndex((option) => option.label.toLowerCase().startsWith(this.typed));
      if (found < 0) return;
      if (!this.open()) this.show();
      this.active.set(found);
      this.reveal();
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  outside(event: Event) { if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close(); }
}
