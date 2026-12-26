/* Bookings with filters, 50 on a page. The search looks through the page that is shown. */
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, MoneyPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { DateComponent } from '../../shared/components/date-picker';
import { SelectComponent } from '../../shared/components/select';

interface Row { id: number; status: string; total: number; paidAt: string; User: { email: string; firstName: string; lastName: string } | null; Reservations: { id: number; Seat: { row: number; number: number } }[]; Screening: { startTime: string; Movie: { title: string; titlePl?: string }; Hall: { name: string; Cinema: { city: string } } } }
interface Page { count: number; page: number; pages: number; rows: Row[] }

@Component({
  selector: 'app-admin-reservations',
  standalone: true,
  imports: [FormsModule, DateComponent, SelectComponent, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.reservations' | t }}</h1>@if (page(); as page) { <p>{{ 'panel.bookings_count' | t: { count: page.count, number: i18n.number(page.count) } }}</p> }</div>
    <div class="flex flex-wrap items-end gap-4 mb-5">
      <div class="field w-[210px]"><label for="status">{{ 'panel.state' | t }}</label><app-select inputId="status" [label]="'panel.state' | t" [options]="states" [ngModel]="status()" (ngModelChange)="status.set($event); number.set(1)" /></div>
      <div class="field w-[230px]"><label for="date">{{ 'panel.day_show' | t }}</label><app-date inputId="date" [label]="'panel.day_show' | t" [optional]="true" [ngModel]="date()" (ngModelChange)="date.set($event); number.set(1)" /></div>
      <div class="field w-[260px]"><label for="search">{{ 'panel.search_booking' | t }}</label><input id="search" class="input" type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" /></div>
      <button type="button" class="btn btn-line" [disabled]="!status() && !date() && !search()" (click)="clear()">{{ 'filter.clear' | t }}</button>
    </div>
    @if (error()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'panel.reservations' | t">
      <table class="table">
        <thead><tr><th scope="col" class="num">{{ 'panel.number' | t }}</th><th scope="col">{{ 'panel.customer' | t }}</th><th scope="col">{{ 'panel.film' | t }}</th><th scope="col">{{ 'panel.showing' | t }}</th><th scope="col">{{ 'panel.hall' | t }}</th><th scope="col">{{ 'panel.seats' | t }}</th><th scope="col" class="num">{{ 'panel.paid' | t }}</th><th scope="col">{{ 'panel.state' | t }}</th></tr></thead>
        <tbody>
          @for (row of shown(); track row.id) {
            <tr [class.text-soft]="row.status === 'cancelled'"><td class="num">{{ row.id }}</td><td>@if (row.User; as user) { <b>{{ user.firstName }} {{ user.lastName }}</b><br /><span class="note">{{ user.email }}</span> } @else { {{ 'panel.guest' | t }} }</td><td>{{ row.Screening.Movie | pick: 'title' }}</td><td class="nums whitespace-nowrap">{{ i18n.date(row.Screening.startTime, { day: 'numeric', month: 'short' }) }}, {{ i18n.time(row.Screening.startTime) }}</td><td>{{ row.Screening.Hall.Cinema.city }}, {{ row.Screening.Hall.name }}</td><td class="nums">{{ seats(row) }}</td><td class="num">{{ row.total | money }}</td><td>{{ 'status.' + row.status | t }}</td></tr>
          } @empty { <tr><td colspan="8">{{ (page() ? 'panel.nothing' : 'state.loading') | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (page(); as page) { @if (page.pages > 1) { <div class="chips mt-5 items-center"><button type="button" class="btn btn-line btn-small" [disabled]="page.page <= 1" (click)="number.set(page.page - 1)">{{ 'panel.page_before' | t }}</button><span class="nums">{{ 'panel.page' | t: { page: page.page, pages: page.pages } }}</span><button type="button" class="btn btn-line btn-small" [disabled]="page.page >= page.pages" (click)="number.set(page.page + 1)">{{ 'panel.page_after' | t }}</button></div> } }`,
})
export class AdminReservationsComponent {
  i18n = inject(I18n);
  private api = inject(Api);
  states = [{ value: '', label: this.i18n.t('panel.all') }, ...['confirmed', 'cancelled', 'held'].map((value) => ({ value, label: this.i18n.t(`status.${value}`) }))];
  status = signal('');
  date = signal('');
  search = signal('');
  number = signal(1);
  page = signal<Page | null>(null);
  error = signal('');
  shown = computed(() => {
    const words = this.search().trim().toLowerCase();
    return (this.page()?.rows ?? []).filter((row) => !words || `${this.i18n.pick(row.Screening.Movie, 'title')} ${row.User?.firstName} ${row.User?.lastName} ${row.User?.email}`.toLowerCase().includes(words));
  });

  constructor() {
    effect(() => {
      const query = new URLSearchParams({ page: String(this.number()), ...(this.status() && { status: this.status() }), ...(this.date() && { date: this.date() }) });
      this.api.get<Page>(`admin/reservations?${query}`).then((page) => { this.page.set(page); this.error.set(''); }, (error: ApiError) => this.error.set(error.message));
    });
  }

  seats(row: Row) { return row.Reservations.map(({ Seat: seat }) => `${seat.row}/${seat.number}`).join(', '); }
  clear() { this.status.set(''); this.date.set(''); this.search.set(''); this.number.set(1); }
}
