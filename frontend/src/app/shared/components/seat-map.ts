/*
 * The map of a hall. Each seat is a button with a name for screen readers; arrows move between seats, so the map is one
 * stop of the Tab key. On a narrow screen the map scrolls and can be enlarged with two buttons or two fingers.
 */
import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Seat } from '../../core/types';
import { IconComponent } from './icon';

const SMALL = 24;
const LARGE = 56;

@Component({
  selector: 'app-seat-map',
  standalone: true,
  imports: [IconComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="zoom">
      <button type="button" class="icon-btn" [disabled]="size() <= least()" [attr.aria-label]="'map.smaller' | t" (click)="zoom(size() - 8)"><app-icon name="minus" /></button>
      <button type="button" class="icon-btn" [disabled]="size() >= 56" [attr.aria-label]="'map.larger' | t" (click)="zoom(size() + 8)"><app-icon name="plus" /></button>
    </div>
    <div #view class="view" (pointerdown)="down($event)" (pointermove)="slide($event)" (pointerup)="up($event)" (pointercancel)="up($event)" (pointerleave)="up($event)">
      <div class="hall" [style.--seat.px]="size()" [style.--cols]="cols()">
        <div class="screen">@if (picture()) { <img [src]="picture()" alt="" /> }<span>{{ 'map.screen' | t }}</span></div>
        <div class="rows" role="group" [attr.aria-label]="'map.name' | t">
          @for (row of rows(); track row.row) {
            <div class="row">
              <span class="label" aria-hidden="true">{{ row.row }}</span>
              @for (seat of row.seats; track seat.id) {
                <button type="button" [class]="'seat ' + seat.seatType" [class.on]="chosen().has(seat.id)" [class.marked]="marked().includes(seat.id)" [class.first]="seat.partnerId && seat.partnerId > seat.id"
                  [style.grid-column]="seat.col + 1" [attr.data-id]="seat.id" [tabindex]="seat.id === cursor() ? 0 : -1" [attr.aria-pressed]="chosen().has(seat.id)" [attr.aria-disabled]="taken().has(seat.id)"
                  [attr.aria-label]="name(seat)" (focus)="focused.set(seat.id)" (keydown)="key($event, seat)" (click)="press(seat)">
                  @if (taken().has(seat.id)) { <i aria-hidden="true"></i> } @else if (seat.seatType === 'wheelchair') { <app-icon name="wheelchair" [size]="size() * 0.56" /> } @else { {{ seat.number }} }
                </button>
              }
              <span class="label end" aria-hidden="true" [style.grid-column]="cols() + 2">{{ row.row }}</span>
            </div>
          }
        </div>
      </div>
    </div>`,
  styles: [`
    :host { display: block; position: relative; min-width: 0; }
    .zoom { position: absolute; z-index: 2; right: 0; top: 0; display: flex; background: var(--ground); }
    .view { overflow: auto; padding: 4px 2px 18px; touch-action: pan-x pan-y; scrollbar-width: thin; }
    .hall { width: max-content; margin-inline: auto; }
    .screen { position: relative; width: calc((var(--cols) + 1) * var(--seat) * 0.72); margin: 0 auto 34px; perspective: 420px; text-align: center;
      img { width: 100%; height: clamp(52px, calc(var(--cols) * var(--seat) * 0.13), 110px); object-fit: cover; transform: rotateX(-24deg); transform-origin: top; border-bottom: 5px solid var(--ink); }
      span { display: block; margin-top: 6px; font-size: 0.9rem; color: var(--soft); }
    }
    .row { display: grid; grid-template-columns: calc(var(--seat) * 0.9) repeat(var(--cols), var(--seat)) calc(var(--seat) * 0.9); height: calc(var(--seat) * 1.06); align-items: center; }
    .label { font-size: 0.85rem; color: var(--soft); text-align: center; font-variant-numeric: tabular-nums; }
    .seat { display: grid; place-items: center; width: calc(var(--seat) - 4px); height: calc(var(--seat) - 5px); margin: auto; padding: 0; cursor: pointer; font-size: calc(var(--seat) * 0.36); font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; background: var(--ground); color: var(--ink); border: 1.5px solid var(--edge); border-radius: calc(var(--seat) * 0.24) calc(var(--seat) * 0.24) 3px 3px; }
    .seat:hover { border-color: var(--ink); background: var(--raise); }
    .vip { border-width: 1.5px; border-bottom-width: 6px; border-color: var(--ink); }
    .couple { width: var(--seat); border-color: var(--ink); border-radius: 0 calc(var(--seat) * 0.3) 3px 0; border-left-width: 0; margin-left: 0; margin-right: 4px; }
    .couple.first { border-radius: calc(var(--seat) * 0.3) 0 0 3px; border-left-width: 1.5px; border-right-width: 0; margin-left: 4px; margin-right: 0; }
    .wheelchair { border-style: dashed; border-color: var(--ink); border-radius: 3px; }
    .seat[aria-disabled='true'] { cursor: not-allowed; background: var(--sunk); border-color: transparent; color: var(--soft); }
    .seat i { width: 38%; height: 38%; background: linear-gradient(45deg, transparent 44%, var(--edge) 44% 56%, transparent 56%), linear-gradient(-45deg, transparent 44%, var(--edge) 44% 56%, transparent 56%); }
    .seat.on { background: var(--paper); color: var(--print); border-color: var(--print); box-shadow: 0 0 0 1.5px var(--ink); }
    .seat.marked { outline: 3px dashed var(--bad); outline-offset: 1px; }
    .seat:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; z-index: 1; }
  `],
})
export class SeatMapComponent {
  private i18n = inject(I18n);
  private view = viewChild.required<ElementRef<HTMLElement>>('view');
  seats = input.required<Seat[]>();
  taken = input(new Set<number>());
  chosen = input(new Set<number>());
  marked = input<number[]>([]);
  picture = input('');
  pick = output<Seat>();
  size = signal(34);
  least = signal(SMALL);
  focused = signal(0);

  cols = computed(() => Math.max(1, ...this.seats().map((seat) => seat.col)));
  rows = computed(() => {
    const rows = new Map<number, Seat[]>();
    for (const seat of this.seats()) rows.set(seat.row, [...(rows.get(seat.row) ?? []), seat]);
    return [...rows].sort(([a], [b]) => a - b).map(([row, seats]) => ({ row, seats }));
  });
  cursor = computed(() => (this.seats().some((seat) => seat.id === this.focused()) ? this.focused() : this.seats()[0]?.id ?? 0));

  constructor() {
    afterNextRender(() => {
      const view = this.view().nativeElement;
      const fit = Math.floor((view.clientWidth - 6) / (this.cols() + 1.8));
      this.least.set(Math.min(SMALL, Math.max(16, fit)));
      this.size.set(Math.min(42, Math.max(26, fit)));
      setTimeout(() => { view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2; });
    });
  }

  zoom(size: number) {
    const view = this.view().nativeElement;
    const middle = (view.scrollLeft + view.clientWidth / 2) / view.scrollWidth;
    this.size.set(Math.min(LARGE, Math.max(this.least(), size)));
    setTimeout(() => { view.scrollLeft = middle * view.scrollWidth - view.clientWidth / 2; });
  }

  /* Two fingers on the map: the distance between them sets the size of a seat. */
  private fingers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private from = 0;
  private spread() {
    const [a, b] = [...this.fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  down(event: PointerEvent) {
    if (event.pointerType !== 'touch') return;
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.fingers.size === 2) [this.pinch, this.from] = [this.spread(), this.size()];
  }
  slide(event: PointerEvent) {
    if (!this.fingers.has(event.pointerId)) return;
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.fingers.size === 2 && this.pinch) this.zoom(Math.round(this.from * (this.spread() / this.pinch)));
  }
  up(event: PointerEvent) {
    this.fingers.delete(event.pointerId);
    this.pinch = 0;
  }

  press(seat: Seat) { if (!this.taken().has(seat.id)) this.pick.emit(seat); }

  key(event: KeyboardEvent, seat: Seat) {
    const same = this.rows().find((row) => row.row === seat.row)!.seats;
    const index = same.indexOf(seat);
    const other = (step: number) => {
      const rows = this.rows();
      const row = rows[rows.findIndex((entry) => entry.row === seat.row) + step];
      return row?.seats.reduce((near, next) => (Math.abs(next.col - seat.col) < Math.abs(near.col - seat.col) ? next : near));
    };
    const target = { ArrowLeft: same[index - 1], ArrowRight: same[index + 1], ArrowUp: other(-1), ArrowDown: other(1), Home: same[0], End: same.at(-1) }[event.key];
    if (!target) return;
    event.preventDefault();
    this.view().nativeElement.querySelector<HTMLElement>(`[data-id="${target.id}"]`)?.focus();
  }

  name(seat: Seat) {
    const state = this.taken().has(seat.id) ? 'taken' : this.chosen().has(seat.id) ? 'chosen' : 'free';
    return this.i18n.t('map.seat', { row: seat.row, number: seat.number, type: this.i18n.t(`seat.${seat.seatType}`), state: this.i18n.t(`map.${state}`) });
  }
}
