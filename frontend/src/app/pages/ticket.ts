/*
 * One booking as a paper ticket: a QR code drawn in the browser, a calendar file and a page for the printer. The code
 * in the address is the key of a guest; a ticket of an account opens only for its owner.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { encode } from 'uqr';
import { ClockPipe, DayPipe, I18n, MoneyPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api, ApiError } from '../core/services/api';
import { Auth } from '../core/services/auth';
import { Booking } from '../core/types';
import { IconComponent } from '../shared/components/icon';

@Component({
  selector: 'app-ticket',
  standalone: true,
  imports: [RouterLink, IconComponent, ClockPipe, DayPipe, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      @if (booking(); as booking) {
        @let show = booking.screening;
        <div class="head">
          <h1>{{ (booking.status === 'cancelled' ? 'ticket_page.cancelled' : bought() ? 'ticket_page.thanks' : 'ticket_page.title') | t }}</h1>
          <p>{{ (booking.status === 'cancelled' ? 'ticket_page.cancelled_text' : 'ticket_page.text') | t }}</p>
        </div>
        <div class="paper ticket" [class.off]="booking.status === 'cancelled'" [attr.data-paper]="show.cinema.paper">
          <picture class="poster"><source media="(max-width: 599px)" [srcset]="show.movie.stillUrl" /><img [src]="show.movie.posterUrl" alt="" width="260" height="390" /></picture>
          <div class="main">
            <h2>{{ (show.event?.kind === 'marathon' ? show.event : show.movie) | pick: 'title' }}</h2>
            <p>{{ show.format }}, {{ 'version.' + show.version | t }}</p>
            <p class="when"><b>{{ show.startTime | clock }}</b><span>{{ show.startTime | day }}<br />{{ 'booking.ends' | t: { time: (show.endTime | clock) } }}</span></p>
            <p>{{ show.cinema.name }}, {{ show.hall }}<br />{{ show.cinema.address }}</p>
            <ul>@for (seat of booking.seats; track seat.id) { <li><b>{{ 'booking.short' | t: { row: seat.row, number: seat.number } }}</b> {{ 'ticket.' + seat.ticketType | t }}</li> }</ul>
            @if (booking.bar.length) { <p>{{ 'ticket_page.bar' | t }} @for (line of booking.bar; track line.id; let last = $last) { {{ line.quantity }} x {{ line | pick: 'name' }}{{ last ? '' : ', ' }} }</p> }
            <p>{{ 'ticket_page.paid' | t: { sum: (booking.total | money) } }} {{ 'ticket_page.demo_money' | t }}</p>
          </div>
          <div class="stubby">
            <svg [attr.viewBox]="'0 0 ' + qr().size + ' ' + qr().size" role="img" [attr.aria-label]="'ticket_page.qr' | t" shape-rendering="crispEdges"><path [attr.d]="qr().path" fill="currentColor" /></svg>
            <p class="code">{{ code() }}</p>
          </div>
        </div>
        <div class="chips no-print actions">
          @if (booking.status === 'confirmed') {
            <button type="button" class="btn btn-main" (click)="print()"><app-icon name="printer" [size]="20" />{{ 'ticket_page.print' | t }}</button>
            <button type="button" class="btn btn-line" (click)="calendar()"><app-icon name="calendar" [size]="20" />{{ 'ticket_page.calendar' | t }}</button>
          }
          <a class="btn btn-line" routerLink="/my-tickets">{{ 'nav.tickets' | t }}</a>
          <a class="btn btn-line" routerLink="/programme">{{ 'nav.programme' | t }}</a>
        </div>
        @if (error()) { <p class="alert mt-4" role="alert">{{ error() }}</p> }
        @if (!booking.own) { <p class="note mt-4 no-print">{{ 'ticket_page.guest' | t }}</p> }
      } @else if (error()) {
        <h1>{{ 'ticket_page.missing' | t }}</h1><p class="my-4">{{ error() }}</p>
        <div class="chips"><a class="btn btn-main" routerLink="/my-tickets">{{ 'nav.tickets' | t }}</a>@if (!auth.signedIn()) { <a class="btn btn-line" routerLink="/login" [queryParams]="{ next: '/ticket/' + code() }">{{ 'nav.login' | t }}</a> }</div>
      } @else { <p role="status">{{ 'state.loading' | t }}</p> }
    </div>`,
  styles: [`
    .paper { display: grid; grid-template-columns: 230px minmax(0, 1fr) 280px; border-radius: 6px; overflow: hidden; }
    .poster img { width: 100%; height: 100%; object-fit: cover; }
    .main { display: grid; gap: 12px; align-content: start; padding: 26px 30px 28px; }
    h2 { font-size: clamp(1.5rem, 1rem + 1.8vw, 2.5rem); }
    .when { display: flex; align-items: center; gap: 16px; line-height: 1.25; b { font: 400 3.4rem/1 'Special Gothic Expanded One', 'Arial Black', sans-serif; } }
    ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; li { background: var(--print); color: #fff; border-radius: 3px; padding: 4px 11px; } }
    .stubby { position: relative; display: grid; align-content: center; gap: 12px; padding: 24px 30px; border-left: 3px dotted var(--print);
      &::before, &::after { content: ''; position: absolute; left: -14px; width: 26px; height: 26px; border-radius: 50%; background: var(--ground); }
      &::before { top: -13px; } &::after { bottom: -13px; } }
    svg { width: 100%; background: #fff; padding: 12px; }
    .code { text-align: center; font-variant-numeric: tabular-nums; letter-spacing: 0.04em; font-weight: 600; overflow-wrap: anywhere; line-height: 1.3; }
    .off { filter: grayscale(1); .code { text-decoration: line-through; } svg { opacity: 0.25; } }
    .actions { margin-top: 22px; }
    @media (max-width: 999px) { .paper { grid-template-columns: 170px 1fr; } .stubby { grid-column: 1 / -1; border-left: 0; border-top: 3px dotted var(--print); grid-template-columns: 190px 1fr; align-items: center; &::before { top: -14px; left: -13px; } &::after { top: -14px; bottom: auto; left: auto; right: -13px; } } }
    @media (max-width: 599px) { .paper { grid-template-columns: 1fr; } .poster { height: 190px; } .main { padding: 20px; } .stubby { grid-template-columns: 1fr; svg { max-width: 240px; margin: auto; } } }
    @media print { .paper { grid-template-columns: 1fr 220px; border: 2px solid #000; background: #fff; } .poster { display: none; } .stubby { grid-column: auto; grid-template-columns: 1fr; border-left: 3px dotted #000; border-top: 0; &::before, &::after { display: none; } } ul li { background: #fff; color: #000; border: 1px solid #000; } }
  `],
})
export class TicketComponent {
  code = input.required<string>();
  /* Set as ?new=1 right after the payment. */
  new = input<string>();
  private api = inject(Api);
  private i18n = inject(I18n);
  auth = inject(Auth);
  booking = signal<Booking | null>(null);
  error = signal('');
  bought = computed(() => this.new() === '1');
  qr = computed(() => {
    const { data, size } = encode(`${location.origin}/ticket/${this.code()}`, { ecc: 'M', border: 0 });
    return { size, path: data.map((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('') };
  });

  constructor() {
    effect(() => {
      this.api.get<Booking>(`bookings/${encodeURIComponent(this.code())}`).then((booking) => this.booking.set(booking), (error: ApiError) => this.error.set(error.message));
    });
  }

  print() { window.print(); }
  calendar() { this.api.file(`bookings/${this.code()}/calendar.ics?lang=${this.i18n.lang}`, 'cinemareserve.ics').catch((error: ApiError) => this.error.set(error.message)); }
}
