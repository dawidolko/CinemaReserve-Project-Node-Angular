/*
 * The times of one film as ticket stubs, grouped by format and language version. A time that has passed or a full hall
 * stays visible and cannot be chosen; a hall that is filling up says so.
 */
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClockPipe, I18n, MoneyPipe, TPipe } from '../../core/i18n/i18n';
import { Showing } from '../../core/types';

@Component({
  selector: 'app-showtimes',
  standalone: true,
  imports: [RouterLink, ClockPipe, MoneyPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (group of groups(); track group.key) {
      <div class="group">
        @if (labels()) {
          <p class="name"><b>{{ group.format }}</b> {{ 'version.' + group.version | t }}@if (group.large) {<span>, {{ 'hall.large' | t }}</span>}@if (group.event) {<span>, {{ group.event }}</span>}</p>
        }
        <ul>
          @for (show of group.shows; track show.id) {
            <li class="stub-wrap">
              @if (show.free === 0 || past(show)) {
                <span class="stub stub-off"><b>{{ show.startTime | clock }}</b><small>{{ (past(show) ? 'show.past' : 'show.full') | t }}</small></span>
              } @else {
                <a class="stub" [routerLink]="['/book', show.id]" [attr.aria-label]="name(show)">
                  <b>{{ show.startTime | clock }}</b><small>{{ few(show) ? ('show.few' | t) : (show.price | money: true) }}</small>
                </a>
              }
            </li>
          }
        </ul>
      </div>
    }`,
  styles: [`
    :host { display: flex; flex-wrap: wrap; gap: 12px 28px; }
    .group { min-width: 0; }
    .name { margin-bottom: 6px; font-size: 0.95rem; color: var(--soft); b { color: var(--ink); } }
    ul { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; margin: 0; padding: 0; }
    :host-context(.ticket) .name, :host-context(.ticket) .name b { color: var(--print); }
    :host-context(.ticket) a.stub { background: var(--print); color: #fff; }
    :host-context(.ticket) a.stub:hover { background: #3b3c38; }
    :host-context(.ticket) .stub-off { background: color-mix(in srgb, var(--print) 14%, var(--paper)); color: #3b3c38; }
  `],
})
export class ShowtimesComponent {
  private i18n = inject(I18n);
  shows = input.required<Showing[]>();
  labels = input(true);
  film = input('');
  private now = Date.now();

  groups = computed(() => {
    const map = new Map<string, { key: string; format: string; version: string; large: boolean; event: string; shows: Showing[] }>();
    for (const show of this.shows()) {
      const event = show.event && show.event.kind !== 'series' ? this.i18n.pick(show.event, 'title') : '';
      const key = [event, show.large, show.format, show.version].join('|');
      if (!map.has(key)) map.set(key, { key, format: show.format, version: show.version, large: show.large, event, shows: [] });
      map.get(key)!.shows.push(show);
    }
    return [...map.values()];
  });

  past(show: Showing) { return Date.parse(show.startTime) <= this.now; }
  few(show: Showing) { return show.free <= show.seats * 0.2; }
  name(show: Showing) {
    return this.i18n.t('show.book', { film: this.film(), time: this.i18n.time(show.startTime), hall: show.hall.name, price: this.i18n.money(show.price, true), free: show.free });
  }
}
