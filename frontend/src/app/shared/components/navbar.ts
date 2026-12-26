/* The fixed bar: the mark, the chosen cinema, the pages, the language, the theme and the account. On a phone it opens as a sheet.
   language: The address is read at the click, because the page may have changed since the bar was drawn. */
import { ChangeDetectionStrategy, Component, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Auth } from '../../core/services/auth';
import { Cinemas } from '../../core/services/cinemas';
import { Theme } from '../../core/services/theme';
import { remember } from '../../core/services/storage';
import { CinemaPicker } from './cinema-picker';
import { IconComponent } from './icon';
import { LogoComponent } from './logo';

const PAGES = [['programme', 'nav.programme'], ['films', 'nav.films'], ['events', 'nav.events'], ['offers', 'nav.offers'], ['cinemas', 'nav.cinemas']];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, LogoComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="page row">
        <a routerLink="/" class="brand" [attr.aria-label]="'nav.home' | t"><app-logo /></a>
        <button type="button" class="cinema" aria-haspopup="dialog" [attr.aria-label]="'nav.cinema' | t: { city: cinemas.chosen()?.city ?? '' }" (click)="picker.open()">
          <app-icon name="pin" [size]="19" /><span>{{ cinemas.chosen()?.city }}</span><app-icon name="down" [size]="16" />
        </button>
        <nav [attr.aria-label]="'nav.main' | t" class="wide">
          @for (page of pages; track page[0]) { <a [routerLink]="'/' + page[0]" routerLinkActive="on" ariaCurrentWhenActive="page">{{ page[1] | t }}</a> }
        </nav>
        <div class="tools">
          <a class="lang" [href]="i18n.otherAddress()" [attr.hreflang]="other" [attr.lang]="other" (click)="language($event)" [attr.aria-label]="i18n.lang === 'pl' ? 'English version' : 'Wersja polska'">{{ other === 'en' ? 'EN' : 'PL' }}</a>
          <button type="button" class="icon-btn" [attr.aria-label]="(theme.mode() === 'dark' ? 'nav.light' : 'nav.dark') | t" (click)="theme.toggle()"><app-icon [name]="theme.mode() === 'dark' ? 'sun' : 'moon'" /></button>
          <a routerLink="/my-tickets" routerLinkActive="on" class="icon-btn" [attr.aria-label]="'nav.tickets' | t"><app-icon name="ticket" /></a>
          <div class="account wide">
            @if (auth.user(); as user) {
              <button #trigger type="button" class="btn btn-line btn-small" aria-haspopup="true" [attr.aria-expanded]="account()" aria-controls="account-menu" (click)="account.set(!account())">{{ user.firstName }}<app-icon name="down" [size]="16" /></button>
              @if (account()) {
                <div id="account-menu" class="menu">
                  <a routerLink="/my-tickets">{{ 'nav.tickets' | t }}</a>
                  <a routerLink="/watchlist">{{ 'nav.watchlist' | t }}</a>
                  <a routerLink="/profile">{{ 'nav.profile' | t }}</a>
                  @if (auth.panel()) { <a routerLink="/admin">{{ 'nav.panel' | t }}</a> }
                  <button type="button" (click)="auth.logout()">{{ 'nav.logout' | t }}</button>
                </div>
              }
            } @else {
              <a routerLink="/login" class="btn btn-main btn-small">{{ 'nav.login' | t }}</a>
            }
          </div>
          <button #burger type="button" class="icon-btn narrow" [attr.aria-label]="(sheet() ? 'nav.close' : 'nav.open') | t" [attr.aria-expanded]="sheet()" aria-controls="menu-sheet" (click)="toggleSheet()"><app-icon [name]="sheet() ? 'close' : 'menu'" [size]="26" /></button>
        </div>
      </div>
      @if (sheet()) {
        <div id="menu-sheet" class="menu-sheet">
          <nav [attr.aria-label]="'nav.main' | t">
            @for (page of pages; track page[0]) { <a [routerLink]="'/' + page[0]" routerLinkActive="on" ariaCurrentWhenActive="page" class="big">{{ page[1] | t }}</a> }
          </nav>
          <div class="rest">
            <a routerLink="/my-tickets">{{ 'nav.tickets' | t }}</a>
            <a routerLink="/watchlist">{{ 'nav.watchlist' | t }}</a>
            @if (auth.signedIn()) {
              <a routerLink="/profile">{{ 'nav.profile' | t }}</a>
              @if (auth.panel()) { <a routerLink="/admin">{{ 'nav.panel' | t }}</a> }
              <button type="button" (click)="auth.logout()">{{ 'nav.logout' | t }}</button>
            } @else { <a routerLink="/login">{{ 'nav.login' | t }}</a> }
          </div>
        </div>
      }
    </header>`,
  styles: [`
    :host { position: sticky; top: 0; z-index: 100; display: block; }
    header { background: var(--ground); border-bottom: 1.5px solid var(--ink); }
    .row { display: flex; align-items: center; gap: 8px 20px; height: var(--bar); }
    .brand { text-decoration: none; }
    .cinema { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 10px; border: 0; border-radius: 4px; background: var(--paper); color: var(--print); font-weight: 600; cursor: pointer; min-width: 0; }
    .cinema span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .cinema:hover { background: var(--paper-deep); }
    nav.wide { display: flex; align-self: stretch; gap: 2px; margin-left: 4px; }
    nav.wide a { display: flex; align-items: center; padding: 0 11px; text-decoration: none; font-weight: 500; }
    nav.wide a:hover { background: var(--raise); }
    nav.wide a.on { box-shadow: inset 0 -5px 0 var(--ink); }
    .tools { display: flex; align-items: center; gap: 2px; margin-left: auto; }
    .tools .on { box-shadow: inset 0 -3px 0 var(--ink); }
    .lang { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; height: 44px; font-weight: 600; text-decoration: none; border-radius: 4px; }
    .lang:hover { background: var(--raise); }
    .account { position: relative; margin-left: 8px; }
    .menu { position: absolute; right: 0; top: calc(100% + 8px); min-width: 220px; padding: 6px; background: var(--ground); border: 1.5px solid var(--ink); border-radius: 4px; box-shadow: var(--shade); }
    .menu a, .menu button { display: flex; align-items: center; width: 100%; min-height: 44px; padding: 0 12px; background: none; border: 0; border-radius: 3px; text-align: left; text-decoration: none; cursor: pointer; }
    .menu a:hover, .menu button:hover { background: var(--raise); }
    .narrow { display: none; }
    .menu-sheet { position: fixed; inset: calc(var(--bar) + 1px) 0 0; overflow: auto; background: var(--ground); padding: 12px var(--gap) 40px; }
    .big { display: flex; align-items: center; min-height: 62px; font: 400 1.6rem/1 'Special Gothic Expanded One', 'Arial Black', sans-serif; text-decoration: none; border-bottom: 1px solid var(--line); }
    .big.on { box-shadow: inset 8px 0 0 var(--paper); padding-left: 20px; }
    .rest { display: grid; padding-top: 14px; }
    .rest a, .rest button { display: flex; align-items: center; min-height: 48px; padding: 0; background: none; border: 0; text-align: left; text-decoration: none; font-weight: 500; cursor: pointer; }
    @media (max-width: 1139px) {
      nav.wide, .account.wide { display: none; }
      .narrow { display: inline-flex; }
    }
    @media (max-width: 559px) {
      .row { gap: 8px; }
      :host ::ng-deep .brand span { display: none; }
      .cinema { max-width: 170px; padding: 0 8px; app-icon:first-child { display: none; } }
    }
    @media (max-width: 359px) { .tools a.icon-btn { display: none; } }
  `],
})
export class NavbarComponent {
  auth = inject(Auth);
  cinemas = inject(Cinemas);
  theme = inject(Theme);
  picker = inject(CinemaPicker);
  i18n = inject(I18n);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private burger = viewChild<ElementRef<HTMLButtonElement>>('burger');
  private trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  pages = PAGES;
  other = this.i18n.lang === 'pl' ? 'en' : 'pl';
  account = signal(false);
  sheet = signal(false);

  constructor() {
    inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.account.set(false);
      this.setSheet(false);
    });
  }

  language(event: MouseEvent) {
    remember('lang', this.other);
    (event.currentTarget as HTMLAnchorElement).href = this.i18n.otherAddress();
  }

  toggleSheet() { this.setSheet(!this.sheet()); }
  private setSheet(open: boolean) {
    this.sheet.set(open);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  @HostListener('document:keydown.escape')
  escape() {
    if (this.account()) this.trigger()?.nativeElement.focus();
    if (this.sheet()) this.burger()?.nativeElement.focus();
    this.account.set(false);
    this.setSheet(false);
  }

  @HostListener('document:pointerdown', ['$event'])
  outside(event: Event) { if (this.account() && !this.host.nativeElement.contains(event.target as Node)) this.account.set(false); }
}
