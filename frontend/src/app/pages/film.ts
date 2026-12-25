/* One film: the clip, facts, stills and every showing of the next two weeks, the chosen cinema first. */
import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DayPipe, I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Cinemas } from '../core/services/cinemas';
import { PageTitle } from '../core/services/page-title';
import { FilmDetail, Showing } from '../core/types';
import { downloadPremiere } from '../shared/premiere';
import { DayStripComponent } from '../shared/components/day-strip';
import { IconComponent } from '../shared/components/icon';
import { PlayerComponent } from '../shared/components/player';
import { ShowtimesComponent } from '../shared/components/showtimes';
import { WatchButtonComponent } from '../shared/components/watch-button';
import { NotFoundComponent } from './not-found';

@Component({
  selector: 'app-film',
  standalone: true,
  imports: [RouterLink, DayStripComponent, IconComponent, NotFoundComponent, PlayerComponent, ShowtimesComponent, WatchButtonComponent, DayPipe, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './film.html',
  styleUrl: './film.scss',
})
export class FilmComponent {
  slug = input.required<string>();
  i18n = inject(I18n);
  cinemas = inject(Cinemas);
  private api = inject(Api);
  private page = inject(PageTitle);
  private box = viewChild<ElementRef<HTMLDialogElement>>('box');
  film = signal<FilmDetail | null>(null);
  missing = signal(false);
  failed = signal(false);
  date = signal('');
  still = signal(-1);
  today = this.i18n.dayOf(new Date());

  days = computed(() => [...new Set((this.film()?.screenings ?? []).map((show) => this.i18n.dayOf(show.startTime)))]);
  soon = computed(() => (this.film()?.premiereDate ?? '') > this.today);
  places = computed(() => {
    const map = new Map<string, { cinema: Showing['cinema']; shows: Showing[] }>();
    for (const show of this.film()?.screenings ?? []) {
      if (this.i18n.dayOf(show.startTime) !== this.date()) continue;
      if (!map.has(show.cinema.slug)) map.set(show.cinema.slug, { cinema: show.cinema, shows: [] });
      map.get(show.cinema.slug)!.shows.push(show);
    }
    const mine = this.cinemas.chosen()?.slug;
    return [...map.values()].sort((a, b) => Number(b.cinema.slug === mine) - Number(a.cinema.slug === mine) || a.cinema.id - b.cinema.id);
  });
  /* The length of one showing: a short film is shown with others. */
  together = computed(() => (this.film()?.companions ?? []).reduce((sum, other) => sum + other.duration, this.film()?.duration ?? 0));
  versions = computed(() => (this.film()?.versions ?? '').split(',').map((name) => this.i18n.t(`version.${name}`)).join(', '));
  formats = computed(() => (this.film()?.formats ?? '').split(',').join(', '));

  constructor() {
    effect(() => { this.load(this.slug()); });
  }

  private async load(slug: string) {
    try {
      const film = await this.api.get<FilmDetail>(`movies/${encodeURIComponent(slug)}`);
      this.film.set(film);
      const mine = this.cinemas.chosen()?.slug;
      const first = film.screenings.find((show) => show.cinema.slug === mine) ?? film.screenings[0];
      this.date.set(first ? this.i18n.dayOf(first.startTime) : '');
      this.page.set(`${this.i18n.pick(film, 'title')} (${film.releaseDate.slice(0, 4)})`, this.i18n.pick(film, 'description').slice(0, 155));
    } catch (error) {
      if ((error as { status: number }).status === 404) this.missing.set(true); else this.failed.set(true);
    }
  }

  open(index: number) {
    this.still.set(index);
    this.box()?.nativeElement.showModal();
  }
  move(step: number) {
    const count = this.film()!.stills.length;
    this.still.update((index) => (index + step + count) % count);
  }
  calendar(film: FilmDetail) { downloadPremiere(film, this.i18n); }
}
