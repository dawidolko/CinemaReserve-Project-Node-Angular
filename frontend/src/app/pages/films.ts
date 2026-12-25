/* All films of the network: those on now, by title, with a search and the two series. */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18n, LengthPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { Film } from '../core/types';
import { SelectComponent } from '../shared/components/select';
import { IconComponent } from '../shared/components/icon';

@Component({
  selector: 'app-films',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SelectComponent, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'films.title' | t }}</h1><p>{{ 'films.text' | t }} <a class="link" routerLink="/coming-soon">{{ 'films.soon' | t }}</a></p></div>
      <div class="tools">
        <div class="find"><app-icon name="search" [size]="20" /><input class="input" type="search" autocomplete="off" [attr.aria-label]="'films.search' | t" [placeholder]="'films.search' | t" [ngModel]="words()" (ngModelChange)="words.set($event)" /></div>
        <div class="chips" role="group" [attr.aria-label]="'films.series' | t">
          @for (name of ['', 'open', 'classic']; track name) { <button type="button" class="chip" [attr.aria-pressed]="series() === name" (click)="series.set(name)">{{ 'films.series_' + (name || 'all') | t }}</button> }
        </div>
        <app-select [label]="'films.order' | t" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
      </div>
      <p class="sr" role="status">{{ 'programme.found' | t: { count: shown().length } }}</p>
      <div class="grid">
        @for (film of shown(); track film.id) {
          <a [routerLink]="['/film', film.slug]">
            <span class="still"><img [src]="film.posterUrl" alt="" [attr.loading]="$index < 7 ? 'eager' : 'lazy'" width="320" height="480" /></span>
            <b>{{ film | pick: 'title' }}</b>
            <span>{{ film.director }}, {{ film.releaseDate.slice(0, 4) }}</span><span>{{ 'genre.' + film.genre | t }}, {{ film.duration | length }}</span>
          </a>
        }
      </div>
      @if (loaded() && !shown().length) { <p class="py-8">{{ 'films.none' | t }}</p> }
      @if (failed()) { <p class="alert" role="alert">{{ 'state.failed' | t }}</p> }
    </div>`,
  styles: [`
    .tools { display: grid; grid-template-columns: minmax(200px, 340px) 1fr 230px; gap: 12px 18px; align-items: center; margin-bottom: 24px; }
    .find { position: relative; app-icon { position: absolute; left: 13px; top: 13px; color: var(--soft); } input { padding-left: 44px; } }
    .chip { min-height: 48px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(136px, 15vw, 196px), 1fr)); gap: 26px 16px; }
    .grid a { display: block; text-decoration: none; color: var(--soft); font-size: 0.95rem; line-height: 1.35; span { display: block; } }
    .still { aspect-ratio: 2 / 3; margin-bottom: 10px; }
    b { display: block; color: var(--ink); font: 400 1.08rem/1.12 'Special Gothic Expanded One', 'Arial Black', sans-serif; margin-bottom: 4px; }
    @media (max-width: 899px) { .tools { grid-template-columns: 1fr; } }
  `],
})
export class FilmsComponent {
  private i18n = inject(I18n);
  films = signal<Film[]>([]);
  loaded = signal(false);
  failed = signal(false);
  words = signal('');
  series = signal('');
  order = signal('title');
  orders = ['title', 'new', 'old', 'short'].map((value) => ({ value, label: this.i18n.t(`films.order_${value}`) }));
  private today = this.i18n.dayOf(new Date());

  shown = computed(() => {
    const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/gi, 'l').toLowerCase();
    const words = plain(this.words()).trim();
    const title = (film: Film) => this.i18n.pick(film, 'title');
    const sorts: Record<string, (a: Film, b: Film) => number> = {
      title: (a, b) => title(a).localeCompare(title(b), this.i18n.locale),
      new: (a, b) => b.releaseDate.localeCompare(a.releaseDate),
      old: (a, b) => a.releaseDate.localeCompare(b.releaseDate),
      short: (a, b) => a.duration - b.duration,
    };
    return this.films()
      .filter((film) => !(film.premiereDate && film.premiereDate > this.today))
      .filter((film) => !this.series() || film.series === this.series())
      .filter((film) => !words || plain([film.title, film.titlePl, film.originalTitle, film.director, film.cast].join(' ')).includes(words))
      .sort(sorts[this.order()]);
  });

  constructor() {
    inject(Api).get<Film[]>('movies').then((films) => { this.films.set(films); this.loaded.set(true); }, () => this.failed.set(true));
  }
}
