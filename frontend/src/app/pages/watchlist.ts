/* The films a visitor saved, with the next showing in the chosen cinema or the first day.
   ideas: A short list shows what is coming, so there is something to add. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayPipe, I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Auth } from '../core/services/auth';
import { Lists } from '../core/services/lists';
import { Film } from '../core/types';
import { downloadPremiere } from '../shared/premiere';
import { IconComponent } from '../shared/components/icon';
import { WatchButtonComponent } from '../shared/components/watch-button';

@Component({
  selector: 'app-watchlist',
  standalone: true,
  imports: [RouterLink, IconComponent, WatchButtonComponent, DayPipe, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'watchlist.title' | t }}</h1><p>{{ (auth.signedIn() ? 'watchlist.text' : 'watchlist.text_guest') | t }}</p></div>
      <div class="grid">
        @for (film of films(); track film.id) {
          <article>
            <a class="still" [routerLink]="['/film', film.slug]" tabindex="-1" aria-hidden="true"><img [src]="film.posterUrl" alt="" [attr.loading]="$index < 6 ? null : 'lazy'" width="320" height="480" /></a>
            <h2><a [routerLink]="['/film', film.slug]">{{ film | pick: 'title' }}</a></h2>
            <p class="note">{{ 'genre.' + film.genre | t }}, {{ film.duration | length }}</p>
            @if (soon(film)) { <p>{{ 'film.from' | t: { day: (film.premiereDate! | day) } }}</p> }
            <div class="chips">
              @if (soon(film)) { <button type="button" class="btn btn-main btn-small" (click)="calendar(film)"><app-icon name="calendar" [size]="20" />{{ 'soon.calendar' | t }}</button> }
              @else { <a class="btn btn-main btn-small" [routerLink]="['/film', film.slug]">{{ 'film.times_short' | t }}</a> }
              <app-watch [id]="film.id" [name]="film | pick: 'title'" look="btn-line btn-small" />
            </div>
          </article>
        }
      </div>
      @if (loaded() && !films().length) { <p class="mb-4">{{ 'watchlist.none' | t }}</p><div class="chips"><a class="btn btn-main" routerLink="/films">{{ 'nav.films' | t }}</a><a class="btn btn-line" routerLink="/coming-soon">{{ 'nav.soon' | t }}</a></div> }
      @if (loaded() && films().length < 3 && ideas().length) {
        <h2 class="ideas">{{ 'watchlist.ideas' | t }}</h2>
        <div class="row">
          @for (film of ideas(); track film.id) {
            <article>
              <a class="still wide" [routerLink]="['/film', film.slug]" tabindex="-1" aria-hidden="true"><img [src]="film.stillUrl" alt="" width="640" height="360" /></a>
              <h3><a [routerLink]="['/film', film.slug]">{{ film | pick: 'title' }}</a></h3>
              <p class="note">{{ 'film.from' | t: { day: (film.premiereDate! | day) } }}</p>
              <div class="chips"><app-watch [id]="film.id" [name]="film | pick: 'title'" look="btn-line btn-small" /></div>
            </article>
          }
        </div>
      }
    </div>`,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 34px 20px; }
    article { display: grid; align-content: start; gap: 6px; }
    .still { aspect-ratio: 2 / 3; margin-bottom: 6px; }
    h2 { font-size: 1.25rem; a { text-decoration: none; &:hover { text-decoration: underline; } } }
    .chips { margin-top: 8px; }
    .ideas { font-size: 1.7rem; margin: 44px 0 16px; }
    .row { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 24px 14px; .still { aspect-ratio: 16 / 9; } a { text-decoration: none; } }
    @media (max-width: 499px) { .grid article { grid-template-columns: 110px 1fr; column-gap: 16px; .still { grid-row: 1 / span 5; align-self: start; } } .grid { grid-template-columns: 1fr; } }
  `],
})
export class WatchlistComponent {
  auth = inject(Auth);
  private lists = inject(Lists);
  private i18n = inject(I18n);
  private all = signal<Film[]>([]);
  private today = this.i18n.dayOf(new Date());
  loaded = signal(false);
  films = computed(() => this.all().filter((film) => this.lists.has(film.id)));

  ideas = computed(() => this.all().filter((film) => this.soon(film) && !this.lists.has(film.id)).sort((a, b) => a.premiereDate!.localeCompare(b.premiereDate!)).slice(0, 4));

  constructor() {
    inject(Api).get<Film[]>('movies').then((films) => { this.all.set(films); this.loaded.set(true); }, () => this.loaded.set(true));
  }

  soon(film: Film) { return !!film.premiereDate && film.premiereDate > this.today; }
  calendar(film: Film) { downloadPremiere(film, this.i18n); }
}
