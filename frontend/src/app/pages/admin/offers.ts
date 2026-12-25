/* Offers. The kind and the conditions are fixed fields, so the server can count each one into a booking. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PickPipe, TPipe } from '../../core/i18n/i18n';
import { Offer } from '../../core/types';
import { IconComponent } from '../../shared/components/icon';
import { offerValue, offerWhen } from '../../shared/offers';
import { Field, RecordFormComponent } from './record-form';
import { Records } from './records';

@Component({
  selector: 'app-admin-offers',
  standalone: true,
  imports: [IconComponent, RecordFormComponent, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.offers' | t }}</h1><button type="button" class="btn btn-main btn-small" (click)="open({ kind: 'ticketPercent', value: 10, active: true })"><app-icon name="plus" [size]="18" />{{ 'panel.add_offer' | t }}</button></div>
    @if (error() && !editing()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.offers' | t">
      <table class="table">
        <thead><tr><th scope="col"><span class="sr">{{ 'panel.picture' | t }}</span></th><th scope="col">{{ 'panel.name' | t }}</th><th scope="col">{{ 'panel.value' | t }}</th><th scope="col">{{ 'panel.when' | t }}</th><th scope="col">{{ 'panel.state' | t }}</th><th scope="col"><span class="sr">{{ 'panel.actions' | t }}</span></th></tr></thead>
        <tbody>
          @for (offer of rows(); track offer.id) {
            <tr><td class="w-24">@if (offer.imageUrl) { <img [src]="offer.imageUrl" alt="" loading="lazy" class="w-20 h-14 object-cover" /> }</td><td><b>{{ offer | pick: 'name' }}</b></td><td class="nums">{{ value(offer) }}</td><td>{{ when(offer) }}</td><td>{{ (offer.active ? 'panel.on' : 'panel.off') | t }}</td>
              <td class="acts"><button type="button" class="icon-btn" [attr.aria-label]="'panel.edit_name' | t: { name: name(offer) }" (click)="open(offer)"><app-icon name="edit" [size]="20" /></button><button type="button" class="icon-btn" [disabled]="look() || busy()" [attr.aria-label]="'panel.delete_name' | t: { name: name(offer) }" (click)="remove(offer)"><app-icon name="trash" [size]="20" /></button></td></tr>
          } @empty { <tr><td colspan="6">{{ (loaded() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (editing(); as offer) { <app-record-form [title]="offer.id ? name(offer) : ('panel.add_offer' | t)" [fields]="fields" [value]="read(offer)" [error]="error()" [busy]="busy()" (save)="save($event)" (close)="editing.set(null)" /> }`,
})
export class AdminOffersComponent extends Records<Offer> {
  path = 'offers';
  protected override list = 'offers/all';
  private option = (value: string | number, key: string) => ({ value, label: this.i18n.t(key) });
  fields: Field[] = [
    { name: 'namePl', label: 'panel.name_pl', required: true }, { name: 'nameEn', label: 'panel.name_en', required: true },
    { name: 'textPl', label: 'panel.text_pl', type: 'area', required: true }, { name: 'textEn', label: 'panel.text_en', type: 'area', required: true },
    { name: 'kind', label: 'panel.kind', type: 'select', options: ['ticketPercent', 'ticketPrice', 'barPercent'].map((kind) => this.option(kind, `panel.kind_${kind}`)) },
    { name: 'value', label: 'panel.kind_value', type: 'number', required: true, min: 1, max: 500 },
    { name: 'weekday', label: 'panel.weekday', type: 'select', options: [this.option('', 'panel.any'), ...[1, 2, 3, 4, 5, 6, 7].map((day) => this.option(day, `weekday.${day}`))] },
    { name: 'beforeHour', label: 'panel.before', type: 'number', min: 1, max: 24 },
    { name: 'minTickets', label: 'panel.min', type: 'number', min: 1, max: 10 },
    { name: 'series', label: 'panel.series', type: 'select', options: [this.option('', 'panel.any'), this.option('open', 'offer.series_open'), this.option('classic', 'offer.series_classic')] },
    { name: 'seatType', label: 'panel.seat', type: 'select', options: [this.option('', 'panel.any'), ...['standard', 'vip', 'couple'].map((type) => this.option(type, `seat.${type}`))] },
    { name: 'imageUrl', label: 'panel.picture', type: 'picture' }, { name: 'active', label: 'panel.active', type: 'check' },
  ];
  value = (offer: Offer) => offerValue(offer, this.i18n);
  when = (offer: Offer) => offerWhen(offer, this.i18n);

  constructor() { super(); this.load(); }

  name(offer: Partial<Offer>) { return this.i18n.pick(offer, 'name'); }
  /* A fixed price is kept in grosze and typed in zloty. */
  override read(offer: Partial<Offer>) { return { ...offer, value: offer.kind === 'ticketPrice' ? (offer.value ?? 0) / 100 : offer.value, weekday: offer.weekday ?? '', series: offer.series ?? '', seatType: offer.seatType ?? '' }; }
  override write(values: Record<string, unknown>) { return { ...values, value: values['kind'] === 'ticketPrice' ? Math.round(Number(values['value']) * 100) : values['value'] }; }
}
