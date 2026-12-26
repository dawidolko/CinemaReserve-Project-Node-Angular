/* One measure as columns: a day or an hour on the axis. The number stands on the highest column, the rest answer to the pointer or the focus. */
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface Column { label: string; long: string; value: number; shown: string; more: string; quiet?: boolean }

@Component({
  selector: 'app-columns',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.narrow]': 'narrow()' },
  template: `
    <div class="plot" role="group" [attr.aria-label]="name()" (pointerleave)="on.set(-1)">
      @for (tick of ticks(); track tick) { <span class="tick" [style.bottom.%]="tick / top() * 100"><i>{{ format()(tick) }}</i></span> }
      <div class="columns">
        @for (column of columns(); track $index; let i = $index) {
          <button type="button" [class.quiet]="column.quiet" [class.on]="on() === i" [attr.aria-label]="column.long + ': ' + column.shown + '. ' + column.more" (pointerenter)="on.set(i)" (focus)="on.set(i)" (blur)="on.set(-1)">
            <b [style.height.%]="column.value / top() * 100">@if (i === best() && on() < 0) { <span [class.last]="i > columns().length * 0.8">{{ column.shown }}</span> }</b>
          </button>
        }
      </div>
      @if (on() >= 0) { @let column = columns()[on()]; <div class="tip" [style.left.%]="(on() + 0.5) / columns().length * 100" [class.end]="on() > columns().length * 0.7" [class.begin]="on() < columns().length * 0.3"><b>{{ column.shown }}</b><span>{{ column.long }}<br />{{ column.more }}</span></div> }
    </div>
    <div class="axis" aria-hidden="true">@for (column of columns(); track $index; let i = $index) { <span>{{ columns().length > 16 && i % 3 ? '' : column.label }}</span> }</div>`,
  styles: [`
    :host { display: block; --side: 76px; } :host(.narrow) { --side: 40px; }
    .plot { position: relative; height: 230px; margin: 26px 0 0 var(--side); border-bottom: 1.5px solid var(--ink); }
    .tick { position: absolute; left: 0; right: 0; border-top: 1px solid var(--line); i { position: absolute; right: calc(100% + 8px); top: -0.75em; font-style: normal; font-size: 0.85rem; color: var(--soft); white-space: nowrap; font-variant-numeric: tabular-nums; } }
    .columns { position: absolute; inset: 0; display: flex; }
    button { flex: 1; min-width: 0; display: flex; align-items: flex-end; justify-content: center; padding: 0 1px; background: none; border: 0; cursor: default; }
    button b { position: relative; display: block; width: 100%; max-width: 34px; min-height: 2px; background: var(--ink); border-radius: 4px 4px 0 0; }
    button.quiet b { background: var(--edge); }
    button.on b { background: var(--paper-deep); }
    button b span { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); font-size: 0.93rem; white-space: nowrap; &.last { left: auto; right: 0; transform: none; } }
    .tip { position: absolute; z-index: 5; top: -14px; transform: translateX(-50%); padding: 8px 12px 9px; background: var(--ink); color: var(--ground); border-radius: 4px; pointer-events: none; white-space: nowrap; font-size: 0.93rem; line-height: 1.3; b { display: block; font-size: 1.1rem; } &.end { transform: translateX(-100%); } &.begin { transform: none; } }
    .axis { display: flex; margin-left: var(--side); color: var(--soft); font-size: 0.85rem; span { flex: 1; min-width: 0; text-align: center; padding-top: 5px; white-space: pre-line; line-height: 1.25; font-variant-numeric: tabular-nums; } }
  `],
})
export class ColumnsComponent {
  name = input.required<string>();
  columns = input.required<Column[]>();
  format = input<(value: number) => string>(String);
  /* Short numbers on the side leave more room for the columns. */
  narrow = input(false);
  /* A fixed top, such as 100 per cent. */
  max = input(0);
  on = signal(-1);
  best = computed(() => { const values = this.columns().map((column) => column.value); return values.indexOf(Math.max(...values)); });
  private step = computed(() => {
    const most = this.max() || Math.max(1, ...this.columns().map((column) => column.value));
    const size = 10 ** Math.floor(Math.log10(most / 3));
    return [1, 2, 5, 10].map((times) => times * size).find((step) => most / step <= 4)!;
  });
  top = computed(() => this.max() || Math.ceil(Math.max(1, ...this.columns().map((column) => column.value)) / this.step()) * this.step());
  ticks = computed(() => Array.from({ length: Math.floor(this.top() / this.step()) }, (_, i) => (i + 1) * this.step()));
}
