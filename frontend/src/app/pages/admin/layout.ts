/* The frame of the panel: the pages on the left, on a phone behind a button. Its pages bring their own headings. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Auth } from '../../core/services/auth';
import { Theme } from '../../core/services/theme';
import { IconComponent } from '../../shared/components/icon';
import { LogoComponent } from '../../shared/components/logo';

const PAGES = [
  ['dashboard', 'chart'], ['planner', 'calendar'], ['movies', 'film'], ['cinemas', 'pin'], ['halls', 'seat'], ['reservations', 'ticket'],
  ['offers', 'percent'], ['bar', 'cup'], ['users', 'users'], ['content', 'text'], ['sections', 'list'],
];

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, LogoComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <a routerLink="/" class="brand" [attr.aria-label]="'nav.home' | t"><app-logo /></a>
      <button type="button" class="btn btn-line btn-small open" [attr.aria-expanded]="menu()" aria-controls="panel-menu" (click)="menu.set(!menu())"><app-icon [name]="menu() ? 'close' : 'menu'" [size]="20" /><span class="word">{{ 'panel.menu' | t }}</span></button>
    </div>
    <aside id="panel-menu" [class.shown]="menu()">
      <nav [attr.aria-label]="'panel.menu' | t">
        @for (page of pages; track page[0]) { <a [routerLink]="'/admin/' + page[0]" routerLinkActive="on" ariaCurrentWhenActive="page"><app-icon [name]="page[1]" [size]="20" />{{ 'panel.' + page[0] | t }}</a> }
      </nav>
      <div class="end">
        <a routerLink="/">{{ 'panel.site' | t }}</a>
        <a [href]="i18n.otherAddress()" (click)="language($event)">{{ i18n.lang === 'pl' ? 'English version' : 'Wersja polska' }}</a>
        <button type="button" (click)="theme.toggle()">{{ (theme.mode() === 'dark' ? 'nav.light' : 'nav.dark') | t }}</button>
        <button type="button" (click)="auth.logout()">{{ 'nav.logout' | t }}</button>
      </div>
    </aside>
    <div class="work"><router-outlet /></div>`,
  styles: [`
    :host { display: grid; grid-template-columns: 236px minmax(0, 1fr); grid-template-rows: auto 1fr; min-height: 100dvh; }
    .top { padding: 18px 20px 10px; background: var(--raise); }
    .brand { text-decoration: none; } .open { display: none; }
    aside { grid-row: 2; background: var(--raise); padding: 6px 10px 20px; }
    nav, .end { display: grid; gap: 2px; }
    aside a, aside button { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; width: 100%; background: none; border: 0; border-radius: 4px; color: inherit; text-decoration: none; cursor: pointer; text-align: left; }
    aside a:hover, aside button:hover { background: var(--sunk); }
    aside .on { background: var(--paper); color: var(--print); font-weight: 600; }
    aside .on:hover { background: var(--paper-deep); }
    .end { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--edge); color: var(--soft); }
    .work { grid-column: 2; grid-row: 1 / -1; min-width: 0; padding: 26px clamp(16px, 3vw, 42px) 60px; }
    @media (max-width: 1079px) {
      :host { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto 1fr; }
      .top { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-bottom: 1.5px solid var(--ink); }
      .open { display: inline-flex; }
      aside { display: none; } aside.shown { display: block; }
      .work { grid-column: 1; grid-row: 3; }
    }
    @media (max-width: 379px) { .word { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } }
  `],
})
export class AdminLayoutComponent {
  i18n = inject(I18n);
  auth = inject(Auth);
  theme = inject(Theme);
  pages = PAGES;
  menu = signal(false);

  constructor() { inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.menu.set(false)); }

  language(event: MouseEvent) { (event.currentTarget as HTMLAnchorElement).href = this.i18n.otherAddress(); }
}
