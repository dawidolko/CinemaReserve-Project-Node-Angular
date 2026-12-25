/* Special showings: every event with a large picture, its films and the next date. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClockPipe, DayPipe, I18n, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { ShowEvent } from '../core/types';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [RouterLink, ClockPipe, DayPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'events.title' | t }}</h1><p>{{ 'events.text' | t }}</p></div>
      @for (event of events(); track event.id) {
        <article>
          <a class="still" [routerLink]="['/events', event.slug]" tabindex="-1" aria-hidden="true"><img [src]="event.imageUrl" alt="" width="1280" height="720" /></a>
          <div>
            <p class="kind">{{ 'event.kind_' + event.kind | t }}</p>
            <h2><a [routerLink]="['/events', event.slug]">{{ event | pick: 'title' }}</a></h2>
            <p>{{ event | pick: 'text' }}</p>
            @if (event.next; as next) { <p class="next">{{ 'event.first' | t }} <b>{{ next.startTime | day }}, {{ next.startTime | clock }}</b>, {{ next.cinema.name }}</p> }
            <a class="btn btn-main" [routerLink]="['/events', event.slug]">{{ 'event.times' | t: { count: event.count } }}</a>
          </div>
        </article>
      } @empty { <p class="py-8" role="status">{{ (failed() ? 'state.failed' : 'state.loading') | t }}</p> }
    </div>`,
  styles: [`
    article { display: grid; grid-template-columns: 1.5fr 1fr; gap: 22px 44px; align-items: center; padding-block: 24px; border-top: 2px solid var(--ink); }
    article:nth-of-type(even) .still { order: 2; }
    article:nth-of-type(even) { grid-template-columns: 1fr 1.5fr; }
    .still { aspect-ratio: 16 / 8; }
    article > div { display: grid; gap: 12px; justify-items: start; }
    .kind { font-weight: 600; background: var(--paper); color: var(--print); padding: 3px 10px; }
    h2 a { text-decoration: none; &:hover { text-decoration: underline; text-decoration-thickness: 3px; } }
    .next { color: var(--soft); b { color: var(--ink); } }
    @media (max-width: 899px) { article, article:nth-of-type(even) { grid-template-columns: 1fr; } article:nth-of-type(even) .still { order: 0; } }
  `],
})
export class EventsComponent {
  i18n = inject(I18n);
  events = signal<ShowEvent[]>([]);
  failed = signal(false);
  constructor() { inject(Api).get<ShowEvent[]>('events').then((events) => this.events.set(events), () => this.failed.set(true)); }
}
