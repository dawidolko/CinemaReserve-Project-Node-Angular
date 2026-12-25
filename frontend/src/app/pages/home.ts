/*
 * The front page. The first screen is one film of today with its times in the chosen cinema, bookable at once. The other
 * sections follow the order and the visibility an administrator set in the panel.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayPipe, I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Cinemas } from '../core/services/cinemas';
import { Film, FilmDay, Offer, Programme, Rules, Section, ShowEvent } from '../core/types';
import { CinemaPicker } from '../shared/components/cinema-picker';
import { DayStripComponent } from '../shared/components/day-strip';
import { FilmRowComponent } from '../shared/components/film-row';
import { IconComponent } from '../shared/components/icon';
import { PlayerComponent } from '../shared/components/player';
import { ShowtimesComponent } from '../shared/components/showtimes';
import { WatchButtonComponent } from '../shared/components/watch-button';
import { offerValue, offerWhen } from '../shared/offers';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, DayStripComponent, FilmRowComponent, IconComponent, PlayerComponent, ShowtimesComponent, WatchButtonComponent, DayPipe, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomeComponent {
  i18n = inject(I18n);
  cinemas = inject(Cinemas);
  picker = inject(CinemaPicker);
  private api = inject(Api);
  player = viewChild.required(PlayerComponent);

  sections = signal<Section[]>([]);
  texts = signal<Record<string, string>>({});
  films = signal<Film[]>([]);
  events = signal<ShowEvent[]>([]);
  offers = signal<Offer[]>([]);
  rules = signal<Rules | null>(null);
  programme = signal<Programme | null>(null);
  failed = signal(false);
  date = signal('');
  /* The first screen keeps its own day, so looking at another day below does not change it. */
  first = signal<{ date: string; films: FilmDay[] } | null>(null);
  index = signal(0);

  hero = computed(() => this.first()?.films[this.index()] ?? null);
  rows = computed(() => {
    const now = Date.now();
    return (this.programme()?.films ?? []).filter((film) => film.screenings.some((show) => Date.parse(show.startTime) > now)).slice(0, 5);
  });
  private today = this.i18n.dayOf(new Date());
  soon = computed(() => this.films().filter((film) => film.premiereDate && film.premiereDate > this.today).sort((a, b) => a.premiereDate!.localeCompare(b.premiereDate!)));
  showing = computed(() => this.films().filter((film) => film.series === 'open' && !this.soon().includes(film)).slice(0, 8));
  classics = computed(() => this.films().filter((film) => film.series === 'classic' && !this.soon().includes(film)));
  series = computed(() => this.events().find((event) => event.kind === 'series'));

  value = (offer: Offer) => offerValue(offer, this.i18n);
  when = (offer: Offer) => offerWhen(offer, this.i18n);

  constructor() {
    const get = <T>(path: string, into: { set(value: T): void }) => this.api.get<T>(path).then((value) => into.set(value), () => this.failed.set(true));
    get<Section[]>('content/sections', { set: (list) => this.sections.set(list.filter((section) => section.isVisible)) });
    get('content', this.texts);
    get('movies', this.films);
    get('events', this.events);
    get('offers', this.offers);
    get('rules', this.rules);

    effect(() => {
      const cinema = this.cinemas.chosen();
      if (cinema) this.start(cinema.slug);
    });
  }

  /* Today, or tomorrow once the last film of today has begun. */
  private async start(slug: string) {
    try {
      let programme = await this.api.get<Programme>(`cinemas/${slug}/programme`);
      const next = (list: Programme) => list.films
        .map((film) => ({ ...film, screenings: film.screenings.filter((show) => Date.parse(show.startTime) > Date.now()) }))
        .filter((film) => film.screenings.some((show) => show.free > 0));
      if (!next(programme).length) programme = await this.api.get<Programme>(`cinemas/${slug}/programme?date=${programme.days[1]}`);
      const films = next(programme).filter((film) => film.movie.stillUrl);
      /* The open film most people have a ticket for comes first. */
      const sold = (film: FilmDay) => film.screenings.reduce((sum, show) => sum + show.seats - show.free, 0);
      const best = [...films].sort((a, b) => Number(b.movie.series === 'open') - Number(a.movie.series === 'open') || sold(b) - sold(a)).slice(0, 5);
      this.index.set(0);
      this.first.set({ date: programme.date, films: best });
      this.programme.set(programme);
      this.date.set(programme.date);
    } catch { this.failed.set(true); }
  }

  async pick(date: string) {
    this.date.set(date);
    const programme = await this.api.get<Programme>(`cinemas/${this.cinemas.chosen()!.slug}/programme?date=${date}`).catch(() => null);
    if (programme && this.date() === date) this.programme.set(programme);
  }

  reload() { location.reload(); }
}
