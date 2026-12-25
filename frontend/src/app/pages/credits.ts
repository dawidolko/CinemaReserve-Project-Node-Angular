/* Where every picture, clip, font and code library comes from. The lists are the credits files that lie beside the media. */
import { ChangeDetectionStrategy, Component, afterRenderEffect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';

interface Source { file: string; kind?: string; title: string; author: string; source: string; licence: string; licenceUrl?: string }
interface FilmSource { slug: string; title: string; year: number; minutes: number; director: string; source: string; files: Source[] }
interface Line extends Source { kinds: string[] }

@Component({
  selector: 'app-credits',
  standalone: true,
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'credits.title' | t }}</h1><p>{{ 'credits.text' | t }}</p></div>
      <section class="two">
        <div><h2>{{ 'credits.made_up' | t }}</h2><p>{{ 'credits.made_up_text' | t }}</p></div>
        <div><h2>{{ 'credits.real' | t }}</h2><p>{{ 'credits.real_text' | t }}</p></div>
      </section>
      <h2 class="mt-10 mb-3">{{ 'credits.films' | t }}</h2>
      @for (film of films(); track film.slug) {
        <article [id]="film.slug">
          <h3><a [href]="film.source" rel="noopener">{{ film.title }}</a> ({{ film.year }})</h3>
          <ul>@for (file of film.lines; track file.file) { <li><b class="cap">{{ kinds(file) }}:</b> <a class="link" [href]="file.source" rel="noopener">{{ file.title }}</a>, {{ known(file.author) }}, @if (file.licenceUrl) { <a class="link" [href]="file.licenceUrl" rel="noopener">{{ file.licence }}</a> } @else { {{ known(file.licence) }} }</li> }</ul>
        </article>
      }
      <h2 class="mt-10 mb-3">{{ 'credits.photos' | t }}</h2>
      <ul class="photos">
        @for (photo of photos(); track photo.file) {
          <li><img [src]="photo.file" alt="" loading="lazy" width="120" height="80" /><span><a class="link" [href]="photo.source" rel="noopener">{{ photo.title }}</a><br />{{ known(photo.author) }}, @if (photo.licenceUrl) { <a class="link" [href]="photo.licenceUrl" rel="noopener">{{ photo.licence }}</a> } @else { {{ known(photo.licence) }} }</span></li>
        }
      </ul>
      @if (failed()) { <p class="alert" role="alert">{{ 'state.failed' | t }}</p> }
      <h2 class="mt-10 mb-3">{{ 'credits.code' | t }}</h2>
      <p>{{ 'credits.code_text' | t }}</p>
    </div>`,
  styles: [`
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px 56px; padding-top: 22px; border-top: 2px solid var(--ink); h2 { margin-bottom: 8px; } p { max-width: 62ch; } }
    article { display: grid; grid-template-columns: 280px 1fr; gap: 6px 32px; padding: 14px 0; border-top: 1px solid var(--line); }
    .cap { display: inline-block; margin-right: 0.3em; }
    article:target { background: var(--raise); box-shadow: -14px 0 0 var(--raise), 14px 0 0 var(--raise); }
    ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; font-size: 0.97rem; overflow-wrap: anywhere; }
    .photos { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px 24px; li { display: grid; grid-template-columns: 120px 1fr; gap: 14px; line-height: 1.35; } img { width: 120px; height: 80px; object-fit: cover; } }
    @media (max-width: 799px) { .two, article { grid-template-columns: 1fr; } .photos { grid-template-columns: 1fr; } }
  `],
})
export class CreditsComponent {
  private i18n = inject(I18n);
  films = signal<(FilmSource & { lines: Line[] })[]>([]);
  photos = signal<Source[]>([]);
  failed = signal(false);

  constructor() {
    const read = async (name: string) => {
      const answer = await fetch(`/media/${name}/credits.json`);
      if (!answer.ok) throw new Error(String(answer.status));
      return answer.json();
    };
    read('films').then(({ films }) => this.films.set(films.map((film: FilmSource) => ({ ...film, lines: this.lines(film.files) }))), () => this.failed.set(true));
    read('photos').then(({ photos }) => this.photos.set(photos), () => this.failed.set(true));
    const { fragment } = inject(ActivatedRoute).snapshot;
    /* The list comes after the page, so the browser could not go to the film by itself. */
    afterRenderEffect(() => { if (fragment && this.films().length) document.getElementById(fragment)?.scrollIntoView(); });
  }

  known = (text: string) => ({ unknown: this.i18n.t('credits.unknown'), 'public domain': this.i18n.t('credits.public') })[text] ?? text;
  kinds = (line: Line) => line.kinds.map((kind) => this.i18n.t(`credits.kind_${kind}`)).join(', ');

  /* Frames and the clip of a film mostly come from one recording, so they share a line. */
  private lines(files: Source[]) {
    const lines = new Map<string, Line>();
    for (const file of files) {
      const line = lines.get(file.source) ?? { ...file, kinds: [] };
      if (file.kind && !line.kinds.includes(file.kind)) line.kinds.push(file.kind);
      lines.set(file.source, line);
    }
    return [...lines.values()];
  }
}
