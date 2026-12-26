/* One cinema: opening hours computed from its programme, its halls and what is on today. */
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayPipe, I18n, TPipe, PickPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Cinemas } from '../core/services/cinemas';
import { PageTitle } from '../core/services/page-title';
import { Cinema, HallInfo, Programme, SeatType } from '../core/types';
import { FilmRowComponent } from '../shared/components/film-row';
import { NotFoundComponent } from './not-found';

@Component({
  selector: 'app-cinema',
  standalone: true,
  imports: [RouterLink, FilmRowComponent, NotFoundComponent, DayPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (cinema(); as cinema) {
      <div [attr.data-paper]="cinema.paper">
        <div class="photo"><img [src]="cinema.photoUrl" alt="" width="1920" height="820" /></div>
        <div class="page">
          <header class="ticket"><h1>{{ cinema.name }}</h1><p>{{ cinema.address }}<br />{{ 'cinema.made_up' | t }}</p>
            @if (cinemas.chosen()?.id !== cinema.id) { <button type="button" class="btn dark" (click)="cinemas.choose(cinema.slug)">{{ 'cinemas.choose' | t }}</button> } @else { <a class="btn dark" routerLink="/programme">{{ 'cinema.programme' | t }}</a> }
          </header>
          <div class="two section">
            <section aria-labelledby="hours-title">
              <h2 id="hours-title" class="mb-3">{{ 'cinema.hours' | t }}</h2>
              <table class="table"><tbody>@for (day of cinema.hours; track day.date) { <tr><th scope="row">{{ day.date | day: today }}</th><td class="num">{{ day.open ? day.open + ' - ' + day.close : ('cinema.closed' | t) }}</td></tr> }</tbody></table>
              <p class="note mt-3">{{ 'cinema.hours_text' | t }}</p>
            </section>
            <section aria-labelledby="halls-title">
              <h2 id="halls-title" class="mb-3">{{ 'cinema.halls_title' | t }}</h2>
              <p class="mb-4">{{ cinema | pick: 'about' }}</p>
              <table class="table halls"><thead><tr><th scope="col">{{ 'cinema.hall' | t }}</th><th scope="col" class="num">{{ 'cinema.places' | t }}</th><th scope="col">{{ 'cinema.special' | t }}</th></tr></thead>
                <tbody>@for (hall of cinema.halls; track hall.id) { <tr><td><strong>{{ hall.name }}</strong></td><td class="num">{{ hall.seats }}</td><td>{{ special(hall) }}</td></tr> }</tbody></table>
            </section>
          </div>
          <section class="section" aria-labelledby="today-title">
            <div class="head"><h2 id="today-title" class="cap">{{ (programme()?.date ?? today) | day: today }}</h2><a class="link" routerLink="/programme" (click)="cinemas.choose(cinema.slug)">{{ 'cinema.whole' | t }}</a></div>
            @for (film of programme()?.films ?? []; track film.movie.id) { <app-film-row [movie]="film.movie" [shows]="film.screenings" /> } @empty { <p>{{ 'programme.none' | t }}</p> }
          </section>
        </div>
      </div>
    } @else if (missing()) { <app-not-found /> }
    @else { <p class="page section" role="status">{{ (failed() ? 'state.failed' : 'state.loading') | t }}</p> }`,
  styles: [`
    .photo { height: clamp(220px, 50vh, 540px); background: var(--sunk); overflow: hidden; img { width: 100%; height: 100%; object-fit: cover; } }
    header { position: relative; margin-top: -72px; width: fit-content; max-width: 100%; padding: 22px 30px 24px 26px; display: grid; gap: 12px; justify-items: start; }
    .dark { background: var(--print); color: #fff; &:hover { background: #3b3c38; } }
    .two { display: grid; grid-template-columns: 0.8fr 1.3fr; gap: 32px 64px; }
    tbody th { color: var(--ink); font-weight: 500; border-bottom: 1px solid var(--line); }
    tbody th::first-letter { text-transform: uppercase; }
    .halls .num { padding-right: 28px; }
    .head h2::first-letter { text-transform: uppercase; }
    @media (max-width: 379px) { header { padding-inline: 16px; h1 { font-size: 1.6rem; } } }
    @media (max-width: 899px) { .two { grid-template-columns: 1fr; } }
  `],
})
export class CinemaComponent {
  slug = input.required<string>();
  cinemas = inject(Cinemas);
  private api = inject(Api);
  private i18n = inject(I18n);
  private page = inject(PageTitle);
  cinema = signal<Cinema | null>(null);
  programme = signal<Programme | null>(null);
  missing = signal(false);
  failed = signal(false);
  today = this.i18n.dayOf(new Date());

  constructor() { effect(() => { this.load(this.slug()); }); }

  private async load(slug: string) {
    try {
      const cinema = await this.api.get<Cinema>(`cinemas/${encodeURIComponent(slug)}`);
      this.cinema.set(cinema);
      this.page.set(cinema.name, `${cinema.address}. ${this.i18n.pick(cinema, 'about')}`.slice(0, 155));
      this.programme.set(await this.api.get<Programme>(`cinemas/${cinema.slug}/programme`));
    } catch (error) {
      if ((error as { status: number }).status === 404) this.missing.set(true); else this.failed.set(true);
    }
  }

  special(hall: HallInfo) {
    const kinds = (['vip', 'couple', 'wheelchair'] as SeatType[]).filter((type) => hall.types[type]).map((type) => this.i18n.t(`cinema.has_${type}`, { count: hall.types[type]! }));
    return [hall.formats.split(',').join(', '), ...(hall.large ? [this.i18n.t('hall.large')] : []), ...kinds].join(', ');
  }
}
