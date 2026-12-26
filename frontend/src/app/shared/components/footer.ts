/* The end of every page: the pages again, what is real and what is made up, the support links and the install button.
   add: Safari and Firefox never offer an installation themselves, so there the button explains the way
   through the menu. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Api } from '../../core/services/api';
import { Cinemas } from '../../core/services/cinemas';
import { Install } from '../../core/services/install';
import { IconComponent } from './icon';
import { LogoComponent } from './logo';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, IconComponent, LogoComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <div class="page grid">
        <div class="about">
          <app-logo />
          <p>{{ text() }}</p>
          @if (!install.installed()) {
            <button type="button" class="btn btn-line btn-small" (click)="add()"><app-icon name="install" [size]="20" />{{ 'footer.install' | t }}</button>
            @if (hint()) { <p class="note" role="status">{{ 'footer.install_hint' | t }}</p> }
          }
        </div>
        <nav [attr.aria-label]="'footer.pages' | t">
          <h2>{{ 'footer.pages' | t }}</h2>
          <a routerLink="/programme">{{ 'nav.programme' | t }}</a>
          <a routerLink="/films">{{ 'nav.films' | t }}</a>
          <a routerLink="/coming-soon">{{ 'nav.soon' | t }}</a>
          <a routerLink="/events">{{ 'nav.events' | t }}</a>
          <a routerLink="/offers">{{ 'nav.offers' | t }}</a>
          <a routerLink="/watchlist">{{ 'nav.watchlist' | t }}</a>
        </nav>
        <nav [attr.aria-label]="'nav.cinemas' | t">
          <h2>{{ 'nav.cinemas' | t }}</h2>
          @for (cinema of cinemas.all(); track cinema.id) { <a [routerLink]="['/cinemas', cinema.slug]">{{ cinema.city }}</a> }
        </nav>
        <nav [attr.aria-label]="'footer.project' | t">
          <h2>{{ 'footer.project' | t }}</h2>
          <a routerLink="/credits">{{ 'footer.credits' | t }}</a>
          <a href="https://github.com/dawidolko/CinemaReserve-Project-Node-Angular" rel="noopener">{{ 'footer.code' | t }}</a>
          <a href="https://github.com/sponsors/dawidolko" rel="noopener">GitHub Sponsors</a>
          <a href="https://buycoffee.to/dawidolko" rel="noopener">{{ 'footer.coffee' | t }}</a>
          <a href="https://dawidolko.pl" rel="noopener">Dawid Olko</a>
        </nav>
      </div>
    </footer>`,
  styles: [`
    footer { border-top: 1.5px solid var(--ink); background: var(--raise); --edge: var(--soft); }
    .grid { display: grid; grid-template-columns: 1.7fr repeat(3, 1fr); gap: 28px 40px; padding-block: 36px 44px; }
    .about { display: grid; gap: 14px; justify-items: start; align-content: start; }
    p { max-width: 40ch; color: var(--soft); }
    nav { display: grid; align-content: start; justify-items: start; }
    h2 { font: 600 1.05rem/1.3 'Special Gothic Variable', Arial, sans-serif; letter-spacing: 0; margin-bottom: 4px; }
    nav a { display: block; padding: 5px 0; line-height: 1.35; text-decoration: none; }
    nav a:hover { text-decoration: underline; text-underline-offset: 0.22em; }
    @media (max-width: 899px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 459px) { .grid { column-gap: 22px; } .about { grid-column: 1 / -1; } nav a { padding: 8px 0; } nav:last-child { grid-column: 1 / -1; } }
  `],
})
export class FooterComponent {
  cinemas = inject(Cinemas);
  install = inject(Install);
  private i18n = inject(I18n);
  text = signal('');
  hint = signal(false);

  constructor() {
    inject(Api).get<Record<string, string>>('content').then((texts) => this.text.set(this.i18n.content(texts, 'footer_text')), () => {});
  }

  add() { if (this.install.ready()) this.install.ask(); else this.hint.set(true); }
}
