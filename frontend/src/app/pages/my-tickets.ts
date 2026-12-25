/* Tickets to come, tickets of the past and the loyalty club. A guest sees the tickets this browser remembers. */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClockPipe, DayPipe, I18n, MoneyPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api, ApiError } from '../core/services/api';
import { Auth } from '../core/services/auth';
import { Demo } from '../core/services/demo';
import { Lists } from '../core/services/lists';
import { Booking, MyBookings } from '../core/types';
import { ask } from '../shared/components/confirm';

type Tab = 'next' | 'past';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [RouterLink, ClockPipe, DayPipe, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'tickets.title' | t }}</h1><p>{{ (auth.signedIn() ? 'tickets.text' : 'tickets.text_guest') | t }}</p></div>
      @if (club(); as club) {
        <section class="club ticket" aria-labelledby="club-title">
          <div><h2 id="club-title">{{ 'club.title' | t }}</h2><p>{{ 'club.level_' + club.level | t }}. {{ (club.barDiscount ? 'club.discount' : 'club.no_discount') | t: { percent: club.barDiscount } }}</p></div>
          <p class="points"><b class="nums">{{ i18n.number(club.points) }}</b> {{ 'club.points' | t: { count: club.points } }}</p>
          <div class="way">
            <div class="line" role="img" [attr.aria-label]="nextLevel()"><i [style.width.%]="progress()"></i>@for (level of club.levels; track level.key) { <span [style.left.%]="level.from / top() * 100" [class.done]="club.points >= level.from">{{ 'club.level_' + level.key | t }}</span> }</div>
            <p>{{ nextLevel() }}</p>
          </div>
        </section>
      }
      <div class="chips tabs" role="tablist" [attr.aria-label]="'tickets.title' | t">
        @for (name of tabs; track name) { <button type="button" role="tab" class="chip" [id]="'tab-' + name" aria-controls="list" [attr.aria-selected]="tab() === name" [tabindex]="tab() === name ? 0 : -1" (click)="tab.set(name)" (keydown.arrowright)="turn()" (keydown.arrowleft)="turn()">{{ 'tickets.' + name | t }} <span class="nums">{{ counts()[name] }}</span></button> }
      </div>
      @if (error()) { <p class="alert mt-4" role="alert">{{ error() }}</p> }
      <div id="list" role="tabpanel" [attr.aria-labelledby]="'tab-' + tab()">
        @for (booking of shown(); track booking.code) {
          @let show = booking.screening;
          <article [class.off]="booking.status === 'cancelled'">
            <a class="still" [routerLink]="['/ticket', booking.code]" tabindex="-1" aria-hidden="true"><img [src]="show.movie.stillUrl" alt="" loading="lazy" width="320" height="180" /></a>
            <div>
              <h2><a [routerLink]="['/ticket', booking.code]">{{ (show.event?.kind === 'marathon' ? show.event : show.movie) | pick: 'title' }}</a></h2>
              <p><b>{{ show.startTime | day }}, {{ show.startTime | clock }}</b><br />{{ show.cinema.name }}, {{ show.hall }}</p>
            </div>
            <p class="places">@for (seat of booking.seats; track seat.id) { <span>{{ 'booking.short' | t: { row: seat.row, number: seat.number } }}</span> }<br /><span class="plain nums">{{ booking.total | money }}</span></p>
            <div class="chips">
              @if (booking.status === 'cancelled') { <span class="note">{{ 'tickets.cancelled' | t }}</span> }
              @else {
                <a class="btn btn-main btn-small" [routerLink]="['/ticket', booking.code]">{{ 'tickets.open' | t }}</a>
                @if (booking.canCancel) { <button type="button" class="btn btn-line btn-small" [disabled]="busy()" (click)="cancel(booking)">{{ 'tickets.cancel' | t }}</button> }
              }
            </div>
          </article>
        } @empty {
          <p class="py-6">{{ (loaded() ? 'tickets.none_' + tab() : 'state.loading') | t }}</p>
          @if (loaded()) { <div class="chips"><a class="btn btn-main" routerLink="/programme">{{ 'nav.programme' | t }}</a>@if (!auth.signedIn()) { <a class="btn btn-line" routerLink="/login" [queryParams]="{ next: '/my-tickets' }">{{ (demo.enabled() ? 'login.demo' : 'nav.login') | t }}</a> }</div> }
        }
      </div>
    </div>`,
  styles: [`
    .club { display: grid; grid-template-columns: 1.1fr auto 1.4fr; gap: 14px 44px; align-items: center; padding: 22px 28px 24px; margin-bottom: 28px; border-radius: 6px; h2 { font-size: 1.5rem; margin-bottom: 4px; } }
    .points b { font: 400 3rem/1 'Special Gothic Expanded One', 'Arial Black', sans-serif; }
    .line { position: relative; height: 34px; margin-bottom: 6px; border-top: 4px solid color-mix(in srgb, var(--print) 28%, transparent); i { position: absolute; top: -4px; left: 0; height: 4px; background: var(--print); }
      span { position: absolute; top: 6px; font-size: 0.93rem; white-space: nowrap; transform: translateX(-50%); &::before { content: ''; position: absolute; left: 50%; top: -14px; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--paper); border: 3px solid var(--print); } &.done::before { background: var(--print); } &:first-of-type { transform: none; &::before { left: 0; margin-left: 0; } } &:last-of-type { transform: translateX(-100%); &::before { left: auto; right: 0; } } } }
    .tabs { margin-bottom: 4px; }
    article { display: grid; grid-template-columns: 190px 1.3fr 1fr auto; gap: 10px 26px; align-items: center; padding: 18px 0; border-bottom: 1px solid var(--line); h2 { font-size: 1.3rem; margin-bottom: 6px; a { text-decoration: none; &:hover { text-decoration: underline; } } } }
    .still { aspect-ratio: 16 / 9; }
    .places { line-height: 2; span { white-space: nowrap; background: var(--raise); border-radius: 3px; padding: 3px 9px; margin-right: 4px; } .plain { background: none; padding: 0; font-weight: 600; } }
    .off .still { filter: grayscale(1); opacity: 0.6; }
    @media (max-width: 899px) { .club { grid-template-columns: 1fr; } article { grid-template-columns: 110px 1fr; .places, .chips { grid-column: 1 / -1; } } }
  `],
})
export class MyTicketsComponent {
  i18n = inject(I18n);
  auth = inject(Auth);
  demo = inject(Demo);
  private api = inject(Api);
  private lists = inject(Lists);
  tabs: Tab[] = ['next', 'past'];
  tab = signal<Tab>('next');
  all = signal<Booking[]>([]);
  club = signal<MyBookings['club'] | null>(null);
  loaded = signal(false);
  busy = signal(false);
  error = signal('');

  private isNext = (booking: Booking) => booking.status === 'confirmed' && Date.parse(booking.screening.endTime) > Date.now();
  private groups = computed(() => {
    const byStart = (a: Booking, b: Booking) => Date.parse(a.screening.startTime) - Date.parse(b.screening.startTime);
    return { next: this.all().filter(this.isNext).sort(byStart), past: this.all().filter((booking) => !this.isNext(booking)).sort((a, b) => byStart(b, a)) };
  });
  shown = computed(() => this.groups()[this.tab()]);
  counts = computed(() => ({ next: this.groups().next.length, past: this.groups().past.length }));
  top = computed(() => this.club()?.levels.at(-1)?.from || 1);
  progress = computed(() => Math.min(100, ((this.club()?.points ?? 0) / this.top()) * 100));
  nextLevel = computed(() => {
    const next = this.club()?.levels.find((level) => level.from > this.club()!.points);
    return next ? this.i18n.t('club.next', { count: next.from - this.club()!.points, level: this.i18n.t(`club.level_${next.key}`), percent: next.bar }) : this.i18n.t('club.top');
  });

  constructor() {
    effect(() => { this.load(this.auth.signedIn()); });
  }

  private async load(signedIn: boolean) {
    try {
      /* Codes this browser remembers stay on the page after signing in: those tickets belong to no account. */
      const guest = await Promise.all(this.lists.codes().map((code) => this.api.get<Booking>(`bookings/${code}`).catch((error: ApiError) => {
        if (error.status === 404) this.lists.drop(code);
        return null;
      })));
      const mine = signedIn ? await this.api.get<MyBookings>('bookings/my') : null;
      const kept = guest.filter((booking): booking is Booking => !!booking && booking.status !== 'held');
      this.all.set([...(mine?.bookings ?? []), ...kept.filter((booking) => !mine?.bookings.some((other) => other.code === booking.code))]);
      this.club.set(mine?.club ?? null);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.loaded.set(true);
  }

  turn() {
    this.tab.set(this.tab() === 'next' ? 'past' : 'next');
    setTimeout(() => document.getElementById(`tab-${this.tab()}`)?.focus());
  }

  async cancel(booking: Booking) {
    const title = this.i18n.pick(booking.screening.movie, 'title');
    if (!await ask({ title: this.i18n.t('tickets.cancel_title', { film: title }), text: this.i18n.t('tickets.cancel_text', { count: booking.seats.length }), yes: this.i18n.t('tickets.cancel'), no: this.i18n.t('tickets.keep') })) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.post(`bookings/${booking.code}/cancel`);
      await this.load(this.auth.signedIn());
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }
}
