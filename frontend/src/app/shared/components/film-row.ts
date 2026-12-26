/* A film with its times in one line: poster, name, facts and the stubs. Used wherever the programme is read.
   set: A short film is shown with others, so the showing is longer than the film. A marathon says so itself. */
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, LengthPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Film, Showing } from '../../core/types';
import { ShowtimesComponent } from './showtimes';

@Component({
  selector: 'app-film-row',
  standalone: true,
  imports: [RouterLink, ShowtimesComponent, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let film = movie();
    <a class="still poster" [routerLink]="['/film', film.slug]" tabindex="-1" aria-hidden="true"><img [src]="film.posterUrl" alt="" loading="lazy" width="120" height="180" /></a>
    <div class="text">
      <h3><a [routerLink]="['/film', film.slug]">{{ film | pick: 'title' }}</a></h3>
      <p class="facts">{{ 'genre.' + film.genre | t }}, {{ film.releaseDate.slice(0, 4) }}<br />{{ film.duration | length }}, {{ age() }}@if (set(); as minutes) {<br />{{ 'film.set' | t: { length: (minutes | length) } }}}</p>
    </div>
    <app-showtimes [shows]="shows()" [film]="film | pick: 'title'" />`,
  styles: [`
    :host { display: grid; grid-template-columns: 96px minmax(180px, 300px) 1fr; gap: 6px 26px; padding-block: 18px; border-bottom: 1px solid var(--line); }
    .poster { width: 96px; height: 144px; }
    h3 { font-size: 1.3rem; line-height: 1.08; margin-bottom: 8px; }
    h3 a { text-decoration: none; }
    h3 a:hover { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 0.16em; }
    .facts { color: var(--soft); font-size: 0.98rem; }
    @media (max-width: 899px) {
      :host { grid-template-columns: 78px 1fr; column-gap: 16px; }
      .poster { width: 78px; height: 117px; }
      app-showtimes { grid-column: 1 / -1; margin-top: 10px; }
    }
  `],
})
export class FilmRowComponent {
  movie = input.required<Film>();
  shows = input.required<Showing[]>();
  private i18n = inject(I18n);
  set = computed(() => {
    const show = this.shows().find((one) => one.event?.kind !== 'marathon');
    return show && show.minutes > this.movie().duration ? show.minutes : 0;
  });
  age = computed(() => this.i18n.t(this.movie().ageFrom ? 'film.age' : 'film.age_all', { age: this.movie().ageFrom }));
}
