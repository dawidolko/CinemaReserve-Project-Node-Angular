/* Films that have not opened yet, by date. A visitor can keep one on the list or put its first day in a calendar. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Film } from '../core/types';
import { downloadPremiere } from '../shared/premiere';
import { IconComponent } from '../shared/components/icon';
import { PlayerComponent } from '../shared/components/player';
import { WatchButtonComponent } from '../shared/components/watch-button';

@Component({
  selector: 'app-soon',
  standalone: true,
  imports: [RouterLink, IconComponent, PlayerComponent, WatchButtonComponent, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'soon.title' | t }}</h1><p>{{ 'soon.text' | t }}</p></div>
      @for (film of films(); track film.id) {
        <article>
          <p class="day"><b>{{ i18n.date(film.premiereDate! + 'T12:00:00Z', { day: 'numeric' }) }}</b><span>{{ i18n.month(film.premiereDate!) }}<br />{{ i18n.date(film.premiereDate! + 'T12:00:00Z', { weekday: 'long' }) }}</span></p>
          <a class="still" [routerLink]="['/film', film.slug]" tabindex="-1" aria-hidden="true"><img [src]="film.stillUrl" alt="" width="960" height="410" /></a>
          <div class="text">
            <h2><a [routerLink]="['/film', film.slug]">{{ film | pick: 'title' }}</a></h2>
            <p class="note">{{ 'genre.' + film.genre | t }}, {{ film.releaseDate.slice(0, 4) }}, {{ film.duration | length }}. {{ 'film.by' | t: { name: film.director } }}</p>
            <p>{{ film | pick: 'description' }}</p>
            <div class="chips">
              @if (film.trailerUrl) { <button type="button" class="btn btn-main btn-small" (click)="player.play(film)"><app-icon name="play" [size]="16" />{{ 'film.play' | t }}</button> }
              <app-watch [id]="film.id" [name]="film | pick: 'title'" look="btn-line btn-small" />
              <button type="button" class="btn btn-line btn-small" (click)="calendar(film)"><app-icon name="calendar" [size]="20" />{{ 'soon.calendar' | t }}</button>
            </div>
          </div>
        </article>
      } @empty { <p class="py-8">{{ (failed() ? 'state.failed' : loaded() ? 'soon.none' : 'state.loading') | t }}</p> }
    </div>
    <app-player #player />`,
  styles: [`
    article { display: grid; grid-template-columns: 150px 1.1fr 1fr; gap: 30px; align-items: start; padding-block: 22px; border-top: 2px solid var(--ink); }
    .day { font-weight: 600; line-height: 1.25; b { display: block; font: 400 4rem/0.95 'Special Gothic Expanded One', 'Arial Black', sans-serif; margin-bottom: 6px; } }
    .still { aspect-ratio: 16 / 8; }
    .text { display: grid; gap: 10px; justify-items: start; }
    h2 a { text-decoration: none; &:hover { text-decoration: underline; text-decoration-thickness: 3px; } }
    .chips { margin-top: 6px; }
    @media (max-width: 999px) { article { grid-template-columns: 110px 1fr; gap: 16px 20px; } .text { grid-column: 1 / -1; } .day b { font-size: 3rem; } }
    @media (max-width: 499px) { article { grid-template-columns: 1fr; } .day { display: flex; gap: 12px; align-items: end; } }
  `],
})
export class SoonComponent {
  i18n = inject(I18n);
  private all = signal<Film[]>([]);
  loaded = signal(false);
  failed = signal(false);
  films = computed(() => {
    const today = this.i18n.dayOf(new Date());
    return this.all().filter((film) => film.premiereDate && film.premiereDate > today).sort((a, b) => a.premiereDate!.localeCompare(b.premiereDate!));
  });

  constructor() {
    inject(Api).get<Film[]>('movies').then((films) => { this.all.set(films); this.loaded.set(true); }, () => this.failed.set(true));
  }

  calendar(film: Film) { downloadPremiere(film, this.i18n); }
}
