/*
 * Buying tickets, step by step: seats, ticket types, the bar, the summary with a demo payment. The seats are held on
 * the server from the second step on, and the clock on the ticket shows how long. All prices come from the server after
 * each change. The code of the hold stays in the tab, so a reload continues where the visitor was.
 * sum: Before the hold the sum is only what the seats cost at the normal price, from the prices the server
 * sent.
 * reached: A finished step can be opened again, the ones ahead only with the button below.
 */
import { ChangeDetectionStrategy, Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ClockPipe, DayPipe, I18n, MoneyPipe, PickPipe, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { Demo } from '../../core/services/demo';
import { Lists } from '../../core/services/lists';
import { BarItem, BookedSeat, Booking, Seat, SeatPlan, SeatType, TicketType } from '../../core/types';
import { bestSeats } from '../../shared/seats';
import { IconComponent } from '../../shared/components/icon';
import { SeatMapComponent } from '../../shared/components/seat-map';
import { SelectComponent } from '../../shared/components/select';

const STEPS = ['seats', 'tickets', 'bar', 'summary'] as const;
type Step = typeof STEPS[number];
const TYPES: TicketType[] = ['normal', 'reduced', 'senior', 'family'];

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SeatMapComponent, SelectComponent, ClockPipe, DayPipe, MoneyPipe, PickPipe, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking.html',
  styleUrl: './booking.scss',
})
export class BookingComponent implements OnDestroy {
  id = input.required<string>();
  i18n = inject(I18n);
  auth = inject(Auth);
  demo = inject(Demo);
  private api = inject(Api);
  private lists = inject(Lists);
  private router = inject(Router);
  steps = STEPS;

  plan = signal<SeatPlan | null>(null);
  booking = signal<Booking | null>(null);
  bar = signal<BarItem[]>([]);
  step = signal<Step>('seats');
  chosen = signal<Seat[]>([]);
  marked = signal<number[]>([]);
  message = signal('');
  gone = signal('');
  busy = signal(false);
  left = signal(0);
  group = signal(2);

  taken = computed(() => new Set((this.plan()?.takenSeatIds ?? []).filter((id) => !this.booking()?.seats.some((seat) => seat.id === id))));
  ids = computed(() => new Set(this.chosen().map((seat) => seat.id)));
  kinds = computed(() => (['standard', 'vip', 'couple', 'wheelchair'] as SeatType[]).filter((type) => this.plan()?.seats.some((seat) => seat.seatType === type)));
  sum = computed(() => this.booking()?.total ?? this.chosen().reduce((sum, seat) => sum + this.price(seat.seatType, 'normal'), 0));
  clock = computed(() => `${Math.floor(this.left() / 60)}:${String(this.left() % 60).padStart(2, '0')}`);
  groups = Array.from({ length: 8 }, (_, i) => ({ value: i + 1, label: this.i18n.t('booking.people', { count: i + 1 }) }));
  title = computed(() => {
    const plan = this.plan();
    return plan ? this.i18n.pick(plan.event?.kind === 'marathon' ? plan.event : plan.movie, 'title') : '';
  });

  private ends = 0;
  private timer = setInterval(() => this.tick(), 500);
  private refresh = setInterval(() => { if (this.step() === 'seats' && !document.hidden && !this.gone()) this.loadPlan(); }, 20000);

  constructor() {
    effect(() => { this.start(this.id()); });
    this.api.get<BarItem[]>('bar').then((items) => this.bar.set(items), () => {});
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    clearInterval(this.refresh);
  }

  private key() { return `hold:${this.id()}`; }
  private saved() { try { return sessionStorage.getItem(this.key()) ?? ''; } catch { return ''; } }
  private save(code: string) { try { if (code) sessionStorage.setItem(this.key(), code); else sessionStorage.removeItem(this.key()); } catch { /* Then a reload starts again. */ } }

  private async start(id: string) {
    if (!/^\d+$/.test(id)) return this.gone.set(this.i18n.t('error.no_screening'));
    await this.loadPlan();
    const code = this.saved();
    if (!code || !this.plan()) return;
    try {
      const booking = await this.api.get<Booking>(`bookings/${code}`);
      if (booking.status !== 'held') return this.save('');
      this.take(booking);
      this.step.set('tickets');
    } catch { this.save(''); }
  }

  private async loadPlan() {
    try {
      const plan = await this.api.get<SeatPlan>(`screenings/${this.id()}`);
      this.plan.set(plan);
      if (Date.parse(plan.startTime) <= Date.now()) this.gone.set(this.i18n.t('error.started'));
      const lost = this.chosen().filter((seat) => this.taken().has(seat.id));
      if (lost.length) {
        this.chosen.update((seats) => seats.filter((seat) => !lost.includes(seat)));
        this.message.set(this.i18n.t('error.seat_taken'));
      }
    } catch (error) { if (!this.plan()) this.gone.set((error as ApiError).message); }
  }

  private take(booking: Booking) {
    this.booking.set(booking);
    this.save(booking.code);
    this.ends = Date.now() + (booking.secondsLeft ?? 0) * 1000;
    this.tick();
    const seats = booking.seats.map((seat) => this.plan()!.seats.find((other) => other.id === seat.id)!).filter(Boolean);
    this.chosen.set(seats);
  }

  private tick() {
    if (!this.booking()) return;
    this.left.set(Math.max(0, Math.ceil((this.ends - Date.now()) / 1000)));
    if (!this.left()) this.over();
  }

  private over() {
    this.booking.set(null);
    this.save('');
    this.chosen.set([]);
    this.step.set('seats');
    this.message.set(this.i18n.t('error.hold_over'));
    this.loadPlan();
  }

  price(seat: SeatType, type: TicketType) {
    const prices = this.plan()!.prices;
    return prices.tickets[type] + prices.seats[seat];
  }
  types(seat: BookedSeat) { return TYPES.map((type) => ({ value: type, label: this.i18n.t(`ticket.${type}`), hint: this.i18n.money(this.price(seat.seatType, type)) })); }

  toggle(seat: Seat) {
    this.message.set('');
    this.marked.set([]);
    const both = [seat, ...this.plan()!.seats.filter((other) => other.id === seat.partnerId)];
    if (this.ids().has(seat.id)) this.chosen.update((seats) => seats.filter((other) => !both.some((one) => one.id === other.id)));
    else if (this.chosen().length + both.length > 10) this.message.set(this.i18n.t('booking.max'));
    else this.chosen.update((seats) => [...seats, ...both]);
  }

  best() {
    this.marked.set([]);
    const seats = bestSeats(this.plan()!.seats, this.taken(), this.group());
    this.message.set(seats.length ? '' : this.i18n.t('booking.no_best', { count: this.group() }));
    if (!seats.length) return;
    this.chosen.set(seats);
    setTimeout(() => document.querySelector(`[data-id="${seats[0].id}"]`)?.scrollIntoView({ block: 'center', inline: 'center' }));
  }

  clear() {
    this.chosen.set([]);
    this.marked.set([]);
    this.message.set('');
  }

  private async work(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.message.set('');
    try { await action(); } catch (error) { this.fail(error as ApiError); } finally { this.busy.set(false); }
  }

  private fail(error: ApiError) {
    if (error.code === 'hold_over' || error.code === 'no_booking') return this.over();
    this.message.set(error.message);
    const seatIds = error.data?.['seatIds'];
    if (error.code === 'lonely_seat' && Array.isArray(seatIds)) this.marked.set(seatIds);
    if (error.code === 'seat_taken') this.loadPlan();
    if (error.code === 'started') this.gone.set(error.message);
  }

  next() {
    const step = this.step();
    if (step !== 'seats') return this.go(STEPS[STEPS.indexOf(step) + 1]);
    const same = this.booking()?.seats.length === this.chosen().length && this.booking()!.seats.every((seat) => this.ids().has(seat.id));
    if (same) return this.go('tickets');
    this.work(async () => {
      this.take(await this.api.post<Booking>('bookings', { screeningId: Number(this.id()), seatIds: [...this.ids()], replace: this.booking()?.code }));
      this.go('tickets');
    });
  }

  go(step: Step) {
    this.message.set('');
    this.step.set(step);
    scrollTo({ top: 0 });
    setTimeout(() => document.getElementById('step-title')?.focus({ preventScroll: true }));
  }

  reached(step: Step) { return STEPS.indexOf(step) < STEPS.indexOf(this.step()) || (!!this.booking() && step !== 'summary' && STEPS.indexOf(step) <= STEPS.indexOf(this.step())); }

  private change(body: object) { return this.work(async () => { this.take(await this.api.put<Booking>(`bookings/${this.booking()!.code}`, body)); }); }
  setType(seatId: number, type: TicketType) { this.change({ tickets: [{ seatId, type }] }); }
  setAll(type: TicketType) { this.change({ tickets: this.booking()!.seats.map((seat) => ({ seatId: seat.id, type })) }); }
  setOffer(offer: string) { this.change({ offer }); }

  count(item: BarItem) { return this.booking()?.bar.find((line) => line.id === item.id)?.quantity ?? 0; }
  setBar(item: BarItem, quantity: number) {
    const rest = this.booking()!.bar.filter((line) => line.id !== item.id).map(({ id, quantity: count }) => ({ id, quantity: count }));
    this.change({ bar: quantity > 0 ? [...rest, { id: item.id, quantity: Math.min(10, quantity) }] : rest });
  }

  pay() {
    this.work(async () => {
      const booking = await this.api.post<Booking>(`bookings/${this.booking()!.code}/pay`);
      this.booking.set(null);
      this.save('');
      if (!booking.own) this.lists.keep(booking.code);
      await this.router.navigate(['/ticket', booking.code], { queryParams: { new: 1 }, replaceUrl: true });
    });
  }

  quit() {
    const code = this.booking()?.code;
    this.booking.set(null);
    this.save('');
    if (code) this.api.delete(`bookings/${code}`).catch(() => {});
    this.router.navigate(['/film', this.plan()?.movie.slug ?? '']);
  }
}
