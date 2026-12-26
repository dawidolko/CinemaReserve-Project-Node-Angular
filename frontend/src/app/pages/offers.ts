/* Offers, ticket prices and the rules of the house. Every number comes from the server that applies it to a booking. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, MoneyPipe, PickPipe, TPipe } from '../core/i18n/i18n';
import { Api } from '../core/services/api';
import { BarItem, Offer, Rules, SeatType, TicketType } from '../core/types';
import { offerValue, offerWhen } from '../shared/offers';

@Component({
  selector: 'app-offers',
  standalone: true,
  imports: [RouterLink, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page section">
      <div class="head"><h1>{{ 'offers.title' | t }}</h1><p>{{ 'offers.text' | t }}</p></div>
      <div class="offers">
        @for (offer of offers(); track offer.id) {
          <article>
            @if (offer.imageUrl) { <div class="still"><img [src]="offer.imageUrl" alt="" width="640" height="420" /></div> }
            <div class="ticket"><b class="value">{{ value(offer) }}</b><p>{{ when(offer) }}</p></div>
            <h2>{{ offer | pick: 'name' }}</h2>
            <p>{{ offer | pick: 'text' }}</p>
          </article>
        } @empty { <p role="status">{{ (failed() ? 'state.failed' : 'state.loading') | t }}</p> }
      </div>
      <a class="btn btn-main mt-7" routerLink="/programme">{{ 'offers.book' | t }}</a>
    </div>
    @if (rules(); as rules) {
      <section class="page section two">
        <div>
          <h2 class="mb-3">{{ 'offers.tickets' | t }}</h2>
          <table class="table"><thead><tr><th scope="col">{{ 'offers.type' | t }}</th><th scope="col">{{ 'offers.who' | t }}</th><th scope="col" class="num">{{ 'offers.share' | t }}</th></tr></thead>
            <tbody>@for (type of types; track type) { <tr><td><strong>{{ 'ticket.' + type | t }}</strong></td><td>{{ 'ticket.' + type + '_who' | t: { min: rules.familyMin } }}</td><td class="num">{{ rules.tickets[type] }}%</td></tr> }</tbody></table>
          <p class="note mt-3">{{ 'offers.share_note' | t }}</p>
        </div>
        <div>
          <h2 class="mb-3">{{ 'offers.seats' | t }}</h2>
          <table class="table"><thead><tr><th scope="col">{{ 'offers.seat' | t }}</th><th scope="col" class="num">{{ 'offers.extra' | t }}</th></tr></thead>
            <tbody>@for (type of seats; track type) { <tr><td><strong>{{ 'seat.' + type | t }}</strong><br /><span class="note">{{ 'seat.' + type + '_text' | t }}</span></td><td class="num">{{ rules.seats[type] ? '+' + (rules.seats[type] | money) : ('offers.free' | t) }}</td></tr> }</tbody></table>
        </div>
      </section>
      <section class="page section house" aria-labelledby="house-title">
        <h2 id="house-title">{{ 'offers.house' | t }}</h2>
        <dl>
          <div><dt>{{ 'offers.hold' | t: { count: rules.holdMinutes } }}</dt><dd>{{ 'offers.hold_text' | t }}</dd></div>
          <div><dt>{{ 'offers.return' | t: { count: rules.cancelMinutes } }}</dt><dd>{{ 'offers.return_text' | t }}</dd></div>
          <div><dt>{{ 'offers.lonely' | t }}</dt><dd>{{ 'offers.lonely_text' | t }}</dd></div>
          <div><dt>{{ 'offers.max' | t: { count: rules.maxSeats } }}</dt><dd>{{ 'offers.max_text' | t }}</dd></div>
        </dl>
      </section>
      @if (bar().length) {
        <section class="page section" aria-labelledby="bar-title">
          <div class="head"><h2 id="bar-title">{{ 'offers.bar' | t }}</h2><p>{{ 'offers.bar_text' | t }}</p></div>
          <div class="bar">@for (item of bar(); track item.id) { <figure [class.wide]="item.category === 'set'"><div class="still"><img [src]="item.imageUrl" alt="" loading="lazy" width="420" height="420" /></div><figcaption><b>{{ item | pick: 'name' }}</b><span>{{ item | pick: 'text' }}</span><span class="nums">{{ item.price | money }}</span></figcaption></figure> }</div>
        </section>
      }
    }`,
  styles: [`
    .offers { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 30px 20px; }
    article { grid-column: span 2; display: grid; align-content: start; gap: 8px; }
    article:nth-child(-n + 2) { grid-column: span 3; }
    article .still { height: 240px; }
    article h2 { font-size: 1.4rem; margin-top: 4px; }
    article .ticket { justify-self: start; margin-top: -52px; position: relative; padding: 10px 18px 11px 14px; max-width: 92%; }
    .value { display: block; font: 400 2.1rem/1 'Special Gothic Expanded One', 'Arial Black', sans-serif; }
    article .ticket p { font-weight: 600; margin-top: 4px; line-height: 1.25; }
    .two { display: grid; grid-template-columns: 1.3fr 1fr; gap: 36px 64px; }
    .house { display: grid; grid-template-columns: 0.6fr 1.6fr; gap: 20px 60px; dl { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 24px 40px; } dt { font-weight: 700; font-size: 1.1rem; } dd { margin: 4px 0 0; color: var(--soft); } }
    .bar { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px 14px; figure { margin: 0; } .still { aspect-ratio: 1; margin-bottom: 9px; } .wide { grid-column: span 2; .still { aspect-ratio: auto; height: calc(100% - 82px); min-height: 170px; } } figcaption { display: grid; line-height: 1.35; span { color: var(--soft); } b { font-weight: 600; } .nums { color: var(--ink); font-weight: 600; } } }
    @media (max-width: 899px) { article, article:nth-child(-n + 2) { grid-column: span 6; } .two, .house, .house dl { grid-template-columns: 1fr; } }
    @media (min-width: 600px) and (max-width: 899px) { article:not(:first-child) { grid-column: span 3; } }
    @media (max-width: 899px) { .bar { grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); .wide .still { height: auto; min-height: 0; aspect-ratio: 2; } } }
  `],
})
export class OffersComponent {
  private i18n = inject(I18n);
  offers = signal<Offer[]>([]);
  rules = signal<Rules | null>(null);
  bar = signal<BarItem[]>([]);
  failed = signal(false);
  types: TicketType[] = ['normal', 'reduced', 'senior', 'family'];
  seats: SeatType[] = ['standard', 'vip', 'couple', 'wheelchair'];
  value = (offer: Offer) => offerValue(offer, this.i18n);
  when = (offer: Offer) => offerWhen(offer, this.i18n);

  constructor() {
    const api = inject(Api);
    api.get<Offer[]>('offers').then((offers) => this.offers.set(offers), () => this.failed.set(true));
    api.get<Rules>('rules').then((rules) => this.rules.set(rules), () => {});
    api.get<BarItem[]>('bar').then((bar) => this.bar.set(bar), () => {});
  }
}
