/*
 * The programme of one cinema on one day. The day and the filters live in the address, so a view can be sent to a friend
 * and the back button works. Filters hide showings, and a film without any left goes with them.
 * options: Only words that occur on this day are offered.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DayPipe, I18n, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Cinemas } from '../core/services/cinemas';
import { FilmDay, Programme, Showing } from '../core/types';
import { CinemaPicker } from '../shared/components/cinema-picker';
import { DayStripComponent } from '../shared/components/day-strip';
import { FilmRowComponent } from '../shared/components/film-row';
import { IconComponent } from '../shared/components/icon';
import { Option, SelectComponent } from '../shared/components/select';

const NAMES = ['genre', 'format', 'version', 'age', 'time'] as const;
type Name = typeof NAMES[number];
const HOURS: Record<string, [number, number]> = { morning: [0, 12], afternoon: [12, 17], evening: [17, 24] };

@Component({
  selector: 'app-programme',
  standalone: true,
  imports: [FormsModule, DayStripComponent, FilmRowComponent, IconComponent, SelectComponent, DayPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head">
        <h1>{{ 'programme.title' | t }}</h1>
        <button type="button" class="btn btn-line" (click)="picker.open()"><app-icon name="pin" [size]="20" />{{ cinemas.chosen()?.name }}<app-icon name="down" [size]="16" /></button>
      </div>
      @if (programme(); as list) {
        <app-day-strip [days]="list.days" [today]="list.today" [value]="list.date" (pick)="go({ date: $event })" />
        <button type="button" class="btn btn-line btn-small more" [attr.aria-expanded]="open()" aria-controls="filters" (click)="open.set(!open())"><app-icon name="filter" [size]="20" />{{ 'programme.filters' | t }}@if (count()) { ({{ count() }}) }</button>
        <div id="filters" class="filters" [class.open]="open()" role="group" [attr.aria-label]="'programme.filters' | t">
          @for (name of names; track name) {
            <app-select [label]="'programme.' + name | t" [options]="options()[name]" [ngModel]="filters()[name]" (ngModelChange)="set(name, $event)" />
          }
          @if (count()) { <button type="button" class="btn btn-line" (click)="clear()">{{ 'programme.clear' | t }}</button> }
        </div>
        <h2 class="day"><b class="cap">{{ list.date | day: list.today }}</b><span aria-live="polite">{{ 'programme.found' | t: { count: films().length } }}</span></h2>
        @for (film of films(); track film.movie.id) { <app-film-row [movie]="film.movie" [shows]="film.screenings" /> }
        @empty {
          <div class="py-10"><p class="mb-4">{{ (count() ? 'programme.none_filter' : 'programme.none') | t }}</p>@if (count()) { <button type="button" class="btn btn-main" (click)="clear()">{{ 'programme.clear' | t }}</button> }</div>
        }
      } @else if (failed()) {
        <p class="alert" role="alert">{{ 'state.failed' | t }}</p>
      } @else { <p class="py-10" role="status">{{ 'state.loading' | t }}</p> }
    </div>`,
  styles: [`
    .filters { display: grid; grid-template-columns: repeat(5, 1fr) auto; gap: 10px; margin-block: 16px; }
    .more { display: none; margin-top: 14px; }
    .day { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 20px; padding-bottom: 14px; border-bottom: 2px solid var(--ink); margin-top: 26px; }
    .day b { font-weight: 400; }
    .day span { font: 400 1rem/1.3 'Special Gothic Variable', Arial, sans-serif; letter-spacing: 0; color: var(--soft); }
    @media (max-width: 1079px) { .filters { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 699px) {
      .more { display: inline-flex; }
      .filters { display: none; grid-template-columns: 1fr 1fr; &.open { display: grid; } }
    }
  `],
})
export class ProgrammeComponent {
  private api = inject(Api);
  private i18n = inject(I18n);
  private router = inject(Router);
  private params = toSignal(inject(ActivatedRoute).queryParamMap);
  cinemas = inject(Cinemas);
  picker = inject(CinemaPicker);
  names = NAMES;
  programme = signal<Programme | null>(null);
  failed = signal(false);
  open = signal(false);

  filters = computed(() => Object.fromEntries(NAMES.map((name) => [name, this.params()?.get(name) ?? ''])) as Record<Name, string>);
  count = computed(() => NAMES.filter((name) => this.filters()[name]).length);

  options = computed(() => {
    const days = this.programme()?.films ?? [];
    const shows = days.flatMap((film) => film.screenings);
    const list = (name: Name, values: string[], label: (value: string) => string): Option[] => [
      { value: '', label: this.i18n.t(`programme.any_${name}`) },
      ...[...new Set([...values, this.filters()[name]].filter(Boolean))].sort().map((value) => ({ value, label: label(value) })),
    ];
    return {
      genre: list('genre', days.map((film) => film.movie.genre), (value) => this.i18n.t(`genre.${value}`)),
      format: list('format', [...shows.map((show) => show.format), ...(shows.some((show) => show.large) ? ['large'] : [])], (value) => (value === 'large' ? this.i18n.t('hall.large') : value)),
      version: list('version', shows.map((show) => show.version), (value) => this.i18n.t(`version.${value}`)),
      age: [{ value: '', label: this.i18n.t('programme.any_age') }, ...['0', '7', '12'].map((value) => ({ value, label: this.i18n.t(`programme.age_${value}`) }))],
      time: [{ value: '', label: this.i18n.t('programme.any_time') }, ...Object.keys(HOURS).map((value) => ({ value, label: this.i18n.t(`programme.time_${value}`) }))],
    };
  });

  films = computed<FilmDay[]>(() => {
    const { genre, format, version, age, time } = this.filters();
    const fits = (show: Showing) => {
      const hour = Number(this.i18n.time(show.startTime).slice(0, 2));
      return (!format || (format === 'large' ? show.large : show.format === format)) && (!version || show.version === version)
        && (!HOURS[time] || (hour >= HOURS[time][0] && hour < HOURS[time][1]));
    };
    return (this.programme()?.films ?? [])
      .filter((film) => (!genre || film.movie.genre === genre) && (!age || film.movie.ageFrom <= Number(age)))
      .map((film) => ({ ...film, screenings: film.screenings.filter(fits) }))
      .filter((film) => film.screenings.length)
      .sort((a, b) => Number(this.over(a)) - Number(this.over(b)));
  });

  constructor() {
    effect(() => {
      const cinema = this.cinemas.chosen();
      const date = this.params()?.get('date');
      if (cinema) this.load(cinema.slug, date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '');
    });
  }

  private over(film: FilmDay) { return film.screenings.every((show) => Date.parse(show.startTime) <= Date.now()); }

  private async load(slug: string, date: string) {
    try {
      this.programme.set(await this.api.get<Programme>(`cinemas/${slug}/programme${date ? `?date=${date}` : ''}`));
      this.failed.set(false);
    } catch {
      this.programme.set(null);
      this.failed.set(true);
    }
  }

  go(queryParams: Record<string, string | null>) { this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true }); }
  set(name: Name, value: string) { this.go({ [name]: value || null }); }
  clear() { this.go(Object.fromEntries(NAMES.map((name) => [name, null]))); }
}
