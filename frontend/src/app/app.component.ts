/* The frame of every page: skip link, bar, the note of the demo, the page and the footer. The panel has a frame of its own.
   skip: A plain #main-content link would go through <base href="/"> and leave the page. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TPipe } from './core/i18n/i18n';
import { Demo } from './core/services/demo';
import { CinemaPickerComponent } from './shared/components/cinema-picker';
import { FooterComponent } from './shared/components/footer';
import { NavbarComponent } from './shared/components/navbar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, NavbarComponent, FooterComponent, CinemaPickerComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a href="#main-content" class="skip-link" (click)="skip($event, main)">{{ 'nav.skip' | t }}</a>
    @if (!panel()) { <app-navbar /> }
    @if (demo.enabled()) {
      <aside class="demo no-print" [attr.aria-label]="'demo.label' | t"><span class="page">{{ (panel() ? 'demo.panel' : 'demo.note') | t }} <a class="link" routerLink="/credits">{{ 'demo.more' | t }}</a></span></aside>
    }
    <main #main id="main-content" tabindex="-1"><router-outlet /></main>
    @if (!panel()) { <app-footer /> <app-cinema-picker /> }`,
  styles: [`
    main { min-height: calc(100dvh - var(--bar)); outline: none; }
    .demo { background: var(--raise); font-size: 0.93rem; line-height: 1.35; padding-block: 6px; .page { display: block; } }
  `],
})
export class AppComponent {
  demo = inject(Demo);
  panel = signal(false);

  constructor() {
    inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((event) => this.panel.set(event.urlAfterRedirects.startsWith('/admin')));
  }

  skip(event: Event, main: HTMLElement) {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  }
}
