/* The cinemas of the network: name, address, text, picture and the colour of the tickets. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../core/i18n/i18n';
import { Cinema } from '../../core/types';
import { IconComponent } from '../../shared/components/icon';
import { Field, RecordFormComponent } from './record-form';
import { Records } from './records';

@Component({
  selector: 'app-admin-cinemas',
  standalone: true,
  imports: [RouterLink, IconComponent, RecordFormComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.cinemas' | t }}</h1><button type="button" class="btn btn-main btn-small" (click)="open({ paper: 'pink' })"><app-icon name="plus" [size]="18" />{{ 'panel.add_cinema' | t }}</button></div>
    @if (error() && !editing()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.cinemas' | t">
      <table class="table">
        <thead><tr><th scope="col"><span class="sr">{{ 'panel.picture' | t }}</span></th><th scope="col">{{ 'panel.name' | t }}</th><th scope="col">{{ 'panel.address' | t }}</th><th scope="col">{{ 'panel.paper' | t }}</th><th scope="col">{{ 'panel.halls' | t }}</th><th scope="col"><span class="sr">{{ 'panel.actions' | t }}</span></th></tr></thead>
        <tbody>
          @for (cinema of rows(); track cinema.id) {
            <tr [attr.data-paper]="cinema.paper"><td class="w-24">@if (cinema.photoUrl) { <img [src]="cinema.photoUrl" alt="" loading="lazy" class="w-20 h-14 object-cover" /> }</td><td><b>{{ cinema.name }}</b></td><td>{{ cinema.address }}</td><td><span class="px-3 py-1 bg-paper text-print">{{ 'panel.paper_' + cinema.paper | t }}</span></td><td><a class="link" routerLink="/admin/halls" [queryParams]="{ cinema: cinema.id }">{{ 'cinema.halls' | t: { count: cinema.halls.length } }}</a></td>
              <td class="acts"><button type="button" class="icon-btn" [attr.aria-label]="'panel.edit_name' | t: { name: cinema.name }" (click)="open(cinema)"><app-icon name="edit" [size]="20" /></button></td></tr>
          } @empty { <tr><td colspan="6">{{ (loaded() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (editing(); as cinema) { <app-record-form [title]="cinema.name || ('panel.add_cinema' | t)" [fields]="fields" [value]="read(cinema)" [error]="error()" [busy]="busy()" (save)="save($event)" (close)="editing.set(null)" /> }`,
})
export class AdminCinemasComponent extends Records<Cinema> {
  path = 'cinemas';
  fields: Field[] = [
    { name: 'name', label: 'panel.name', required: true }, { name: 'city', label: 'panel.city', required: true },
    { name: 'address', label: 'panel.address', required: true, wide: true },
    { name: 'aboutPl', label: 'panel.text_pl', type: 'area' }, { name: 'aboutEn', label: 'panel.text_en', type: 'area' },
    { name: 'paper', label: 'panel.paper', type: 'select', options: ['pink', 'yellow', 'blue', 'green', 'orange'].map((value) => ({ value, label: this.i18n.t(`panel.paper_${value}`) })) },
    { name: 'photoUrl', label: 'panel.picture', type: 'picture' },
  ];

  constructor() { super(); this.load(); }

  name(cinema: Partial<Cinema>) { return cinema.name ?? ''; }
}
