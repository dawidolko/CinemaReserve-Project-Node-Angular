/* The films: search, add, change, delete. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LengthPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Film } from '../../core/types';
import { IconComponent } from '../../shared/components/icon';
import { Field, RecordFormComponent } from './record-form';
import { Records } from './records';

@Component({
  selector: 'app-admin-movies',
  standalone: true,
  imports: [FormsModule, IconComponent, RecordFormComponent, LengthPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.movies' | t }}</h1><button type="button" class="btn btn-main btn-small" (click)="open({ ageFrom: 0, formats: '2D', versions: 'subtitles' })"><app-icon name="plus" [size]="18" />{{ 'panel.add_film' | t }}</button></div>
    @if (error() && !editing()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    <div class="field mb-4 max-w-[380px]"><label for="search">{{ 'panel.search_film' | t }}</label><input id="search" class="input" type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" /></div>
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.movies' | t">
      <table class="table">
        <thead><tr><th scope="col"><span class="sr">{{ 'panel.poster' | t }}</span></th><th scope="col">{{ 'panel.film' | t }}</th><th scope="col">{{ 'film.genre' | t }}</th><th scope="col">{{ 'film.director' | t }}</th><th scope="col" class="num">{{ 'film.length' | t }}</th><th scope="col" class="num">{{ 'film.year' | t }}</th><th scope="col"><span class="sr">{{ 'panel.actions' | t }}</span></th></tr></thead>
        <tbody>
          @for (film of shown(); track film.id) {
            <tr><td class="w-14">@if (film.posterUrl) { <img [src]="film.posterUrl" alt="" loading="lazy" class="w-11 h-[66px] object-cover" /> }</td><td><b>{{ film | pick: 'title' }}</b></td><td>{{ genre(film) }}</td><td>{{ film.director }}</td><td class="num">{{ film.duration | length }}</td><td class="num">{{ film.releaseDate.slice(0, 4) }}</td>
              <td class="acts"><button type="button" class="icon-btn" [attr.aria-label]="'panel.edit_name' | t: { name: name(film) }" (click)="open(film)"><app-icon name="edit" [size]="20" /></button><button type="button" class="icon-btn" [disabled]="look() || busy()" [attr.aria-label]="'panel.delete_name' | t: { name: name(film) }" (click)="remove(film)"><app-icon name="trash" [size]="20" /></button></td></tr>
          } @empty { <tr><td colspan="7">{{ (loaded() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (editing(); as film) { <app-record-form [title]="film.id ? name(film) : ('panel.add_film' | t)" [fields]="fields" [value]="read(film)" [error]="error()" [busy]="busy()" (save)="save($event)" (close)="editing.set(null)" /> }`,
})
export class AdminMoviesComponent extends Records<Film> {
  path = 'movies';
  private option = (value: string, key: string) => ({ value, label: this.i18n.t(key) });
  fields: Field[] = [
    { name: 'title', label: 'panel.title_en', required: true }, { name: 'titlePl', label: 'panel.title_pl' },
    { name: 'originalTitle', label: 'panel.title_original' }, { name: 'director', label: 'film.director', required: true },
    { name: 'description', label: 'panel.text_en', type: 'area', required: true }, { name: 'descriptionPl', label: 'panel.text_pl', type: 'area' },
    { name: 'cast', label: 'film.cast', wide: true },
    { name: 'genre', label: 'film.genre', type: 'select', options: ['animation', 'family', 'action', 'adventure', 'comedy', 'crime', 'drama', 'fantasy', 'horror', 'musical', 'scifi', 'thriller'].map((genre) => this.option(genre, `genre.${genre}`)) },
    { name: 'duration', label: 'panel.minutes', type: 'number', required: true, min: 1, max: 600 },
    { name: 'releaseDate', label: 'panel.release', type: 'date', required: true }, { name: 'premiereDate', label: 'panel.premiere', type: 'date' },
    { name: 'ageFrom', label: 'panel.age', type: 'number', min: 0, max: 18 },
    { name: 'series', label: 'panel.series', type: 'select', options: [this.option('', 'panel.series_none'), this.option('open', 'offer.series_open'), this.option('classic', 'offer.series_classic')] },
    { name: 'formats', label: 'panel.formats', type: 'select', options: ['2D', '2D,3D'].map((value) => ({ value, label: value.replace(',', ', ') })) },
    { name: 'versions', label: 'panel.version', type: 'select', options: ['subtitles', 'dubbing', 'subtitles,dubbing', 'original', 'silent', 'wordless'].map((value) => ({ value, label: value.split(',').map((one) => this.i18n.t(`version.${one}`)).join(', ') })) },
    { name: 'shownWith', label: 'panel.shown_with', wide: true },
    { name: 'posterUrl', label: 'panel.poster', type: 'picture' }, { name: 'stillUrl', label: 'panel.still', type: 'picture' }, { name: 'trailerUrl', label: 'panel.clip', wide: true },
  ];

  constructor() { super(); this.load(); }

  name(film: Partial<Film>) { return this.i18n.pick(film, 'title'); }
  genre(film: Film) { const key = `genre.${film.genre}`; return this.i18n.has(key) ? this.i18n.t(key) : film.genre; }
  override read(film: Partial<Film>) { return { ...film, series: film.series ?? '', releaseDate: film.releaseDate?.slice(0, 10) }; }
}
