/* One special showing: what it is, its films and every date, with the chosen cinema or the whole network. */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayPipe, I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Cinemas } from '../core/services/cinemas';
import { PageTitle } from '../core/services/page-title';
import { ShowEvent, Showing } from '../core/types';
import { ShowtimesComponent } from '../shared/components/showtimes';
import { NotFoundComponent } from './not-found';

@Component({
  selector: 'app-event',
  standalone: true,
  imports: [RouterLink, NotFoundComponent, ShowtimesComponent, DayPipe, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (event(); as event) {
      <div class="photo"><img [src]="event.imageUrl" alt="" width="1920" height="820" /></div>
      <div class="page">
        <header>
          <div><p class="kind">{{ 'event.kind_' + event.kind | t }}</p><h1>{{ event | pick: 'title' }}</h1></div>
          <p class="lead">{{ event | pick: 'text' }}</p>
        </header>
        <section class="section" aria-labelledby="dates-title">
          <div class="head">
            <h2 id="dates-title">{{ 'event.dates' | t }}</h2>
            <div class="chips" role="group" [attr.aria-label]="'nav.cinemas' | t">
              <button type="button" class="chip" [attr.aria-pressed]="city() === ''" (click)="city.set('')">{{ 'event.everywhere' | t }}</button>
              @for (name of cities(); track name) { <button type="button" class="chip" [attr.aria-pressed]="city() === name" (click)="city.set(name)">{{ name }}</button> }
            </div>
          </div>
          <div class="dates" [class.one]="city()">
          @for (day of days(); track day.date) {
            <div class="day"><h3 class="cap">{{ day.date | day: today }}</h3>
              <div>@for (place of day.places; track place.name) { <div class="place" [attr.data-paper]="place.paper">@if (!city()) { <p>{{ place.name }}</p> }@for (film of place.films; track film.title) { <div class="film">@if (event.kind !== 'marathon') { <a [routerLink]="['/film', film.slug]"><span class="still"><img [src]="film.still" alt="" loading="lazy" width="192" height="108" /></span>{{ film.title }}</a> }<app-showtimes [shows]="film.shows" [labels]="false" [film]="film.title" /></div> }</div> }</div>
            </div>
          } @empty { <p>{{ 'event.none' | t }}</p> }
          </div>
        </section>
        <section class="section" aria-labelledby="films-title">
          <h2 id="films-title" class="mb-5">{{ 'event.films' | t: { count: event.Movies.length } }}</h2>
          <div class="films">
            @for (film of event.Movies; track film.id) {
              <a [routerLink]="['/film', film.slug]"><span class="still"><img [src]="film.stillUrl" alt="" loading="lazy" width="640" height="360" /></span><b>{{ film | pick: 'title' }}</b><span>{{ film.releaseDate.slice(0, 4) }}, {{ film.duration | length }}</span></a>
            }
          </div>
        </section>
      </div>
    } @else if (missing()) { <app-not-found /> }
    @else { <p class="page section" role="status">{{ (failed() ? 'state.failed' : 'state.loading') | t }}</p> }`,
  styles: [`
    .photo { height: clamp(220px, 50vh, 560px); background: var(--sunk); overflow: hidden; img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 35%; } }
    header { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px 56px; align-items: end; padding-top: 28px; }
    .kind { display: inline-block; font-weight: 600; background: var(--paper); color: var(--print); padding: 3px 10px; margin-bottom: 12px; }
    .lead { font-size: 1.15rem; }
    .day { display: grid; grid-template-columns: 230px 1fr; gap: 12px 26px; padding-block: 18px; border-top: 1px solid var(--line); h3::first-letter { text-transform: uppercase; } }
    .dates.one { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; .day { grid-template-columns: 150px 1fr; align-items: center; } }
    .place + .place { margin-top: 18px; }
    .place > p { font-weight: 600; margin-bottom: 8px; }
    .film { display: grid; grid-template-columns: minmax(220px, 1.4fr) 1fr; gap: 6px 20px; align-items: center; padding-block: 5px; }
    .film > a { display: flex; align-items: center; gap: 14px; text-decoration: none; line-height: 1.25; &:hover { text-decoration: underline; } .still { flex: none; width: 96px; aspect-ratio: 16 / 9; } }
    .film > app-showtimes:only-child { grid-column: 1 / -1; }
    .films { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 22px 14px; a { text-decoration: none; color: var(--soft); } .still { aspect-ratio: 16 / 9; margin-bottom: 8px; } b { display: block; color: var(--ink); font-weight: 600; } }
    @media (max-width: 1199px) { .dates.one { grid-template-columns: 1fr; } }
    @media (max-width: 899px) { header, .day, .dates.one .day { grid-template-columns: 1fr; } }
    @media (max-width: 559px) { .film { grid-template-columns: 1fr auto; } .films { grid-template-columns: 1fr 1fr; } }
  `],
})
export class EventComponent {
  slug = input.required<string>();
  private api = inject(Api);
  private i18n = inject(I18n);
  private page = inject(PageTitle);
  private cinemas = inject(Cinemas);
  event = signal<ShowEvent | null>(null);
  missing = signal(false);
  failed = signal(false);
  city = signal('');
  today = this.i18n.dayOf(new Date());
  cities = computed(() => [...new Set((this.event()?.screenings ?? []).map((show) => show.cinema.city))].sort((a, b) => a.localeCompare(b, 'pl')));

  days = computed(() => {
    const days = new Map<string, Map<string, { name: string; paper: string; films: Map<string, { title: string; slug: string; still: string; shows: Showing[] }> }>>();
    for (const show of this.event()?.screenings ?? []) {
      if (this.city() && show.cinema.city !== this.city()) continue;
      const date = this.i18n.dayOf(show.startTime);
      if (!days.has(date)) days.set(date, new Map());
      const places = days.get(date)!;
      if (!places.has(show.cinema.slug)) places.set(show.cinema.slug, { name: show.cinema.name, paper: show.cinema.paper, films: new Map() });
      const films = places.get(show.cinema.slug)!.films;
      const movie = this.event()!.Movies.find((film) => film.id === show.movieId);
      const title = this.i18n.pick(movie, 'title');
      if (!films.has(title)) films.set(title, { title, slug: movie?.slug ?? '', still: movie?.stillUrl ?? '', shows: [] });
      films.get(title)!.shows.push(show);
    }
    return [...days].map(([date, places]) => ({ date, places: [...places.values()].map((place) => ({ ...place, films: [...place.films.values()] })) }));
  });

  constructor() { effect(() => { this.load(this.slug()); }); }

  private async load(slug: string) {
    try {
      const event = await this.api.get<ShowEvent>(`events/${encodeURIComponent(slug)}`);
      this.event.set(event);
      const mine = this.cinemas.chosen()?.city ?? '';
      this.city.set(event.screenings!.some((show) => show.cinema.city === mine) ? mine : '');
      this.page.set(this.i18n.pick(event, 'title'), this.i18n.pick(event, 'text').slice(0, 155));
    } catch (error) {
      if ((error as { status: number }).status === 404) this.missing.set(true); else this.failed.set(true);
    }
  }
}
