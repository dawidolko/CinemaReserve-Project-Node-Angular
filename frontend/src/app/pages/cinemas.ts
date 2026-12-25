/* The network: every cinema with a photograph, its address and its halls. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Cinemas } from '../core/services/cinemas';
import { Cinema } from '../core/types';

@Component({
  selector: 'app-cinemas',
  standalone: true,
  imports: [RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'cinemas.title' | t }}</h1><p>{{ 'cinemas.text' | t }}</p></div>
      @for (cinema of cinemas.all(); track cinema.id) {
        <article [attr.data-paper]="cinema.paper">
          <a class="still" [routerLink]="['/cinemas', cinema.slug]" tabindex="-1" aria-hidden="true"><img [src]="cinema.photoUrl" alt="" width="960" height="540" /></a>
          <div class="text">
            <h2><a [routerLink]="['/cinemas', cinema.slug]">{{ cinema.city }}</a></h2>
            <p>{{ cinema.name }}<br />{{ cinema.address }}</p>
            <p class="note">{{ 'cinema.halls' | t: { count: cinema.halls.length } }}, {{ 'cinema.seats' | t: { count: seats(cinema) } }}</p>
            <div class="chips">
              @if (cinema.id === cinemas.chosen()?.id) { <span class="btn btn-paper btn-small mine">{{ 'cinemas.mine' | t }}</span> }
              @else { <button type="button" class="btn btn-line btn-small" (click)="cinemas.choose(cinema.slug)">{{ 'cinemas.choose' | t }}</button> }
              <a class="btn btn-main btn-small" [routerLink]="['/cinemas', cinema.slug]">{{ 'cinemas.open' | t }}</a>
            </div>
          </div>
        </article>
      } @empty { <p class="alert">{{ 'state.failed' | t }}</p> }
    </div>`,
  styles: [`
    article { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px 40px; align-items: center; padding-block: 18px; border-top: 2px solid var(--ink); }
    .still { height: clamp(180px, 22vw, 290px); }
    .text { display: grid; gap: 10px; }
    h2 a { text-decoration: none; &:hover { text-decoration: underline; text-decoration-thickness: 3px; } }
    .mine { cursor: default; &:hover { background: var(--paper); } }
    @media (max-width: 799px) { article { grid-template-columns: 1fr; } }
  `],
})
export class CinemasComponent {
  cinemas = inject(Cinemas);
  seats(cinema: Cinema) { return cinema.halls.reduce((sum, hall) => sum + hall.seats, 0); }
}
