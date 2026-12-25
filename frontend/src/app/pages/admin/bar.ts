/* What the bar sells. An item that is part of a booking can be switched off, not deleted. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MoneyPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { BarItem } from '../../core/types';
import { IconComponent } from '../../shared/components/icon';
import { Field, RecordFormComponent } from './record-form';
import { Records } from './records';

@Component({
  selector: 'app-admin-bar',
  standalone: true,
  imports: [IconComponent, RecordFormComponent, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.bar' | t }}</h1><button type="button" class="btn btn-main btn-small" (click)="open({ category: 'snack', price: 1500, active: true })"><app-icon name="plus" [size]="18" />{{ 'panel.add_item' | t }}</button></div>
    @if (error() && !editing()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.bar' | t">
      <table class="table">
        <thead><tr><th scope="col"><span class="sr">{{ 'panel.picture' | t }}</span></th><th scope="col">{{ 'panel.name' | t }}</th><th scope="col">{{ 'panel.category' | t }}</th><th scope="col" class="num">{{ 'panel.price' | t }}</th><th scope="col">{{ 'panel.state' | t }}</th><th scope="col"><span class="sr">{{ 'panel.actions' | t }}</span></th></tr></thead>
        <tbody>
          @for (item of rows(); track item.id) {
            <tr><td class="w-20">@if (item.imageUrl) { <img [src]="item.imageUrl" alt="" loading="lazy" class="w-14 h-14 object-cover" /> }</td><td><b>{{ item | pick: 'name' }}</b><br /><span class="note">{{ item | pick: 'text' }}</span></td><td>{{ 'panel.category_' + item.category | t }}</td><td class="num">{{ item.price | money }}</td><td>{{ (item.active ? 'panel.on' : 'panel.off') | t }}</td>
              <td class="acts"><button type="button" class="icon-btn" [attr.aria-label]="'panel.edit_name' | t: { name: name(item) }" (click)="open(item)"><app-icon name="edit" [size]="20" /></button><button type="button" class="icon-btn" [disabled]="look() || busy()" [attr.aria-label]="'panel.delete_name' | t: { name: name(item) }" (click)="remove(item)"><app-icon name="trash" [size]="20" /></button></td></tr>
          } @empty { <tr><td colspan="6">{{ (loaded() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (editing(); as item) { <app-record-form [title]="item.id ? name(item) : ('panel.add_item' | t)" [fields]="fields" [value]="read(item)" [error]="error()" [busy]="busy()" (save)="save($event)" (close)="editing.set(null)" /> }`,
})
export class AdminBarComponent extends Records<BarItem> {
  path = 'bar';
  protected override list = 'bar/all';
  fields: Field[] = [
    { name: 'namePl', label: 'panel.name_pl', required: true }, { name: 'nameEn', label: 'panel.name_en', required: true },
    { name: 'textPl', label: 'panel.text_pl' }, { name: 'textEn', label: 'panel.text_en' },
    { name: 'category', label: 'panel.category', type: 'select', options: ['snack', 'drink', 'set'].map((value) => ({ value, label: this.i18n.t(`panel.category_${value}`) })) },
    { name: 'price', label: 'panel.price', type: 'money', required: true },
    { name: 'imageUrl', label: 'panel.picture', type: 'picture' }, { name: 'active', label: 'panel.active', type: 'check' },
  ];

  constructor() { super(); this.load(); }

  name(item: Partial<BarItem>) { return this.i18n.pick(item, 'name'); }
  /* Kept in grosze, typed in zloty. */
  override read(item: Partial<BarItem>) { return { ...item, price: (item.price ?? 0) / 100 }; }
  override write(values: Record<string, unknown>) { return { ...values, price: Math.round(Number(values['price']) * 100) }; }
}
