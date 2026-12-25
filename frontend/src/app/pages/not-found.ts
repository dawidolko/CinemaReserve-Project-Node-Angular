/* An address that leads nowhere, with the ways on. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <h1>{{ 'missing.title' | t }}</h1>
      <p class="my-4 max-w-[52ch]">{{ 'missing.text' | t }}</p>
      <div class="chips"><a class="btn btn-main" routerLink="/programme">{{ 'nav.programme' | t }}</a><a class="btn btn-line" routerLink="/films">{{ 'nav.films' | t }}</a></div>
    </div>`,
})
export class NotFoundComponent {}
