/* The days on sale side by side. One of them is chosen; on a narrow screen the strip scrolls and shows a cut-off day. */
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, inject, input, output } from '@angular/core';
import { I18n, TPipe } from '../../core/i18n/i18n';

@Component({
  selector: 'app-day-strip',
  standalone: true,
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="strip" role="group" [attr.aria-label]="'day.choose' | t">
      @for (day of days(); track day) {
        <button type="button" [attr.aria-pressed]="day === value()" [attr.aria-label]="i18n.day(day)" [class.weekend]="weekend(day)" (click)="pick.emit(day)">
          <span>{{ day === today() ? ('day.today' | t) : i18n.date(day + 'T12:00:00Z', { weekday: 'short' }) }}</span>
          <b>{{ i18n.date(day + 'T12:00:00Z', { day: 'numeric' }) }}</b>
          <span>{{ i18n.date(day + 'T12:00:00Z', { month: 'short' }) }}</span>
        </button>
      }
    </div>`,
  styles: [`
    :host { display: block; min-width: 0; }
    .strip { display: flex; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; border-block: 1.5px solid var(--ink); }
    button { flex: 1 0 74px; display: flex; flex-direction: column; align-items: center; padding: 9px 4px 10px; line-height: 1.15; cursor: pointer; background: none; color: var(--ink); border: 0; border-right: 1px solid var(--line); scroll-snap-align: start; font-size: 0.92rem; }
    button:last-child { border-right: 0; }
    button:hover { background: var(--raise); }
    button[aria-pressed='true'] { background: var(--paper); color: var(--print); font-weight: 600; box-shadow: inset 0 -5px 0 var(--print); }
    button:focus-visible { outline-offset: -4px; }
    b { font: 400 1.5rem/1.1 'Special Gothic Expanded One', 'Arial Black', sans-serif; }
  `],
})
export class DayStripComponent {
  i18n = inject(I18n);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  days = input.required<string[]>();
  today = input('');
  value = input('');
  pick = output<string>();

  constructor() {
    afterRenderEffect(() => {
      this.value();
      const strip = this.host.nativeElement.querySelector<HTMLElement>('.strip')!;
      const on = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (on && (on.offsetLeft < strip.scrollLeft || on.offsetLeft + on.offsetWidth > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = on.offsetLeft - 40;
    });
  }

  weekend(day: string) { return [0, 6].includes(new Date(day).getUTCDay()); }
}
