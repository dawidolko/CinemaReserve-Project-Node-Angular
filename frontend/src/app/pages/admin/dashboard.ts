/* The overview: income and occupancy of a period, counted from the bookings, by day, film, cinema and hour.
   fullTop: Both charts of occupancy share one scale, so their columns can be compared. */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18n, MoneyPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Cinemas } from '../../core/services/cinemas';
import { SelectComponent } from '../../shared/components/select';
import { Column, ColumnsComponent } from './columns';

interface Sums { screenings: number; seats: number; sold: number; income: number; bar: number }
interface Report { total: Sums; byDay: (Sums & { date: string })[]; byFilm: (Sums & { id: number; title: string; titlePl?: string; posterUrl: string })[]; byCinema: (Sums & { id: number; city: string; name: string })[]; byHour: (Sums & { hour: number })[] }
interface Stats { totalMovies: number; totalUsers: number; todayScreenings: number; todayReservations: number }

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink, ColumnsComponent, SelectComponent, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.dashboard' | t }}</h1>@if (stats(); as stats) { <p>{{ 'dash.today' | t: { shows: stats.todayScreenings, tickets: stats.todayReservations, films: stats.totalMovies, users: stats.totalUsers } }}</p> }</div>
    <div class="tools">
      <div class="field"><label for="period">{{ 'dash.period' | t }}</label><app-select inputId="period" [label]="'dash.period' | t" [options]="periods" [ngModel]="period()" (ngModelChange)="period.set($event)" /></div>
      <div class="field"><label for="cinema">{{ 'panel.cinema' | t }}</label><app-select inputId="cinema" [label]="'panel.cinema' | t" [options]="places()" [ngModel]="cinema()" (ngModelChange)="cinema.set($event)" /></div>
    </div>
    @if (error()) { <p class="alert mt-4" role="alert">{{ error() }}</p> }
    @if (report(); as report) {
      <dl class="sums">
        <div class="first"><dt>{{ 'dash.income' | t }}</dt><dd>{{ whole(report.total.income) }}</dd></div>
        <div><dt>{{ 'dash.sold' | t }}</dt><dd>{{ i18n.number(report.total.sold) }}</dd></div>
        <div><dt>{{ 'dash.full' | t }}</dt><dd>{{ share(report.total) }}</dd></div>
        <div><dt>{{ 'dash.average' | t }}</dt><dd>{{ (report.total.sold ? report.total.income / report.total.sold : 0) | money }}</dd></div>
        <div><dt>{{ 'dash.bar' | t }}</dt><dd>{{ whole(report.total.bar) }}</dd></div>
      </dl>
      <section aria-labelledby="days">
        <h2 id="days">{{ 'dash.by_day' | t }}</h2>
        <app-columns [name]="'dash.by_day' | t" [columns]="days()" [format]="whole" />
      </section>
      <div class="two">
        <section aria-labelledby="full"><h2 id="full">{{ 'dash.by_day_full' | t }}</h2><app-columns [name]="'dash.by_day_full' | t" [columns]="full()" [format]="percent" [narrow]="true" [max]="fullTop()" /></section>
        <section aria-labelledby="hours"><h2 id="hours">{{ 'dash.by_hour' | t }}</h2><app-columns [name]="'dash.by_hour' | t" [columns]="hours()" [format]="percent" [narrow]="true" [max]="fullTop()" /></section>
      </div>
      <div class="two">
        <section aria-labelledby="films"><h2 id="films">{{ 'dash.by_film' | t }}</h2>
          <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.film' | t"><table class="table"><thead><tr><th scope="col" colspan="2">{{ 'panel.film' | t }}</th><th scope="col" class="num">{{ 'dash.sold' | t }}</th><th scope="col" class="num">{{ 'dash.full_short' | t }}</th><th scope="col" class="num">{{ 'dash.income' | t }}</th></tr></thead>
            <tbody>@for (film of report.byFilm.slice(0, 10); track film.id) { <tr><td class="w-12"><img [src]="film.posterUrl" alt="" loading="lazy" class="w-9 h-[54px] object-cover" /></td><td><b>{{ film | pick: 'title' }}</b><span class="line"><i [style.width.%]="film.income / report.byFilm[0].income * 100"></i></span></td><td class="num">{{ i18n.number(film.sold) }}</td><td class="num">{{ share(film) }}</td><td class="num">{{ whole(film.income) }}</td></tr> }</tbody></table></div>
        </section>
        <section aria-labelledby="cinemas"><h2 id="cinemas">{{ 'dash.by_cinema' | t }}</h2>
          <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.cinema' | t"><table class="table"><thead><tr><th scope="col">{{ 'panel.cinema' | t }}</th><th scope="col" class="num">{{ 'dash.shows' | t }}</th><th scope="col" class="num">{{ 'dash.full_short' | t }}</th><th scope="col" class="num">{{ 'dash.income' | t }}</th></tr></thead>
            <tbody>@for (place of report.byCinema; track place.id) { <tr><td><b>{{ place.city }}</b><span class="line"><i [style.width.%]="place.income / (report.byCinema[0].income || 1) * 100"></i></span></td><td class="num">{{ i18n.number(place.screenings) }}</td><td class="num">{{ share(place) }}</td><td class="num">{{ whole(place.income) }}</td></tr> }</tbody></table></div>
          <p class="mt-5"><a class="link" routerLink="/admin/reservations">{{ 'dash.all_bookings' | t }}</a></p>
        </section>
      </div>
    } @else if (!error()) { <p class="mt-6" role="status">{{ 'state.loading' | t }}</p> }`,
  styles: [`
    .tools { display: flex; flex-wrap: wrap; gap: 14px; .field { width: 250px; } }
    .sums { display: flex; flex-wrap: wrap; gap: 18px 44px; align-items: end; margin: 26px 0 34px; padding-block: 18px; border-block: 2px solid var(--ink); dt { color: var(--soft); } dd { margin: 2px 0 0; font-weight: 700; font-size: 1.5rem; line-height: 1.1; } .first dd { font: 400 2.8rem/1 'Special Gothic Expanded One', 'Arial Black', sans-serif; } }
    h2 { font-size: 1.25rem; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 34px 48px; margin-top: 38px; section { min-width: 0; } }
    .table { margin-top: 10px; } .line { display: block; height: 6px; margin-top: 6px; i { display: block; height: 100%; min-width: 2px; background: var(--ink); border-radius: 0 3px 3px 0; } }
    @media (max-width: 1199px) { .two { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 499px) { .sums { gap: 14px 28px; .first { width: 100%; } } .tools .field { width: 100%; } }
  `],
})
export class AdminDashboardComponent {
  i18n = inject(I18n);
  private api = inject(Api);
  private network = inject(Cinemas);
  private today = this.i18n.dayOf(new Date());
  periods = [['last', 7], ['last', 14], ['next', 7], ['next', 14]].map(([way, days]) => ({ value: `${way}-${days}`, label: this.i18n.t(`dash.${way}`, { count: Number(days) }) }));
  period = signal('last-7');
  cinema = signal(0);
  report = signal<Report | null>(null);
  stats = signal<Stats | null>(null);
  error = signal('');
  places = computed(() => [{ value: 0, label: this.i18n.t('dash.all') }, ...this.network.all().map((cinema) => ({ value: cinema.id, label: cinema.name }))]);

  whole = (value: number) => this.i18n.money(Math.round(value / 100) * 100, true);
  percent = (value: number) => `${this.i18n.number(value)}%`;
  private of = ({ seats, sold }: Sums) => (seats ? (sold / seats) * 100 : 0);
  share(sums: Sums) { return `${this.i18n.number(this.of(sums), 1)}%`; }

  private column = (sums: Sums, label: string, long: string, value: number, shown: string, quiet = false): Column => ({ label, long, value, shown, quiet, more: this.i18n.t('dash.more', { sold: this.i18n.number(sums.sold), seats: this.i18n.number(sums.seats) }) });
  private day = (date: string) => {
    const of = (parts: Intl.DateTimeFormatOptions) => this.i18n.date(`${date}T12:00:00Z`, parts);
    return (this.report()?.byDay.length ?? 0) > 7 ? of({ day: 'numeric' }) : `${of({ weekday: 'short' })}\n${of({ day: 'numeric' })}`;
  };
  days = computed(() => (this.report()?.byDay ?? []).map((row) => this.column(row, this.day(row.date), this.i18n.day(row.date), row.income, this.whole(row.income), row.date > this.today)));
  full = computed(() => (this.report()?.byDay ?? []).map((row) => this.column(row, this.day(row.date), this.i18n.day(row.date), this.of(row), this.share(row), row.date > this.today)));
  hours = computed(() => (this.report()?.byHour ?? []).map((row) => this.column(row, String(row.hour), `${row.hour}:00`, this.of(row), this.share(row))));
  fullTop = computed(() => Math.max(20, Math.ceil(Math.max(0, ...this.full().map((one) => one.value), ...this.hours().map((one) => one.value)) / 20) * 20));

  constructor() {
    this.api.get<Stats>('admin/stats').then((stats) => this.stats.set(stats), () => {});
    effect(() => {
      const [way, days] = this.period().split('-');
      const from = new Date(Date.parse(this.today) + (way === 'last' ? 1 - Number(days) : 0) * 86400000).toISOString().slice(0, 10);
      this.api.get<Report>(`admin/report?from=${from}&days=${days}${this.cinema() ? `&cinemaId=${this.cinema()}` : ''}`).then((report) => { this.report.set(report); this.error.set(''); }, (error: ApiError) => this.error.set(error.message));
    });
  }
}
