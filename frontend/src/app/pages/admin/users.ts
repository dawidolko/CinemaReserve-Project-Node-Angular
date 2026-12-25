/* The accounts and their roles. The role changes at once, after a question. */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TPipe } from '../../core/i18n/i18n';
import { User } from '../../core/types';
import { ask } from '../../shared/components/confirm';
import { Field } from './record-form';
import { Records } from './records';

type Account = User & { createdAt: string; bookings: number };

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [FormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.users' | t }}</h1><p>{{ 'panel.users_count' | t: { count: rows().length } }}</p></div>
    @if (error()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (look()) { <p class="note mb-4">{{ 'panel.look' | t }}</p> }
    <div class="field mb-4 max-w-[380px]"><label for="search">{{ 'panel.search_user' | t }}</label><input id="search" class="input" type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" /></div>
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.users' | t">
      <table class="table">
        <thead><tr><th scope="col">{{ 'panel.customer' | t }}</th><th scope="col">{{ 'account.email' | t }}</th><th scope="col">{{ 'panel.since' | t }}</th><th scope="col" class="num">{{ 'panel.bookings' | t }}</th><th scope="col">{{ 'panel.role' | t }}</th><th scope="col"><span class="sr">{{ 'panel.actions' | t }}</span></th></tr></thead>
        <tbody>
          @for (user of shown(); track user.id) {
            <tr><td><b>{{ user.firstName }} {{ user.lastName }}</b></td><td>{{ user.email }}</td><td class="nums">{{ i18nDate(user.createdAt) }}</td><td class="num">{{ user.bookings }}</td><td>{{ 'panel.role_' + user.role | t }}</td>
              <td class="acts"><button type="button" class="btn btn-line btn-small" [disabled]="look() || busy()" (click)="turn(user)">{{ (user.role === 'admin' ? 'panel.make_user' : 'panel.make_admin') | t }}</button></td></tr>
          } @empty { <tr><td colspan="6">{{ (loaded() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>`,
})
export class AdminUsersComponent extends Records<Account> {
  path = 'admin/users';
  fields: Field[] = [];

  constructor() { super(); this.load(); }

  name(user: Partial<Account>) { return `${user.firstName} ${user.lastName}`; }
  i18nDate(value: string) { return this.i18n.date(value, { day: 'numeric', month: 'short', year: 'numeric' }); }

  async turn(user: Account) {
    const role = user.role === 'admin' ? 'user' : 'admin';
    const yes = this.i18n.t(role === 'admin' ? 'panel.make_admin' : 'panel.make_user');
    if (await ask({ title: this.i18n.t('panel.role_title', { name: this.name(user) }), text: this.i18n.t(`panel.role_text_${role}`), yes, no: this.i18n.t('panel.keep') })) this.work(() => this.api.put(`admin/users/${user.id}/role`, { role }));
  }
}
