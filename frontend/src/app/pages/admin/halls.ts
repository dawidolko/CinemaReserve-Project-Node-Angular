/*
 * The halls and the editor of a seat map. The map is a grid: a brush paints a kind of seat or an empty place, an empty
 * place is an aisle. Seats are numbered from the left when the map changes, so the numbers never have holes.
 */
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n, TPipe } from '../../core/i18n/i18n';
import { Api, ApiError } from '../../core/services/api';
import { Auth } from '../../core/services/auth';
import { Cinemas } from '../../core/services/cinemas';
import { Cinema, SeatType } from '../../core/types';
import { ask } from '../../shared/components/confirm';
import { IconComponent } from '../../shared/components/icon';
import { SelectComponent } from '../../shared/components/select';

interface Spot { row: number; col: number; number: number; seatType: SeatType }
interface Hall { id: number; name: string; rows: number; seatsPerRow: number; formats: string; large: boolean; Seats: Spot[]; Cinema: Cinema }
type Cell = SeatType | '';

@Component({
  selector: 'app-admin-halls',
  standalone: true,
  imports: [FormsModule, IconComponent, SelectComponent, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head"><h1 class="panel-title">{{ 'panel.halls' | t }}</h1><button type="button" class="btn btn-main btn-small" [attr.aria-expanded]="adding()" (click)="adding.set(!adding())"><app-icon [name]="adding() ? 'close' : 'plus'" [size]="18" />{{ 'panel.add_hall' | t }}</button></div>
    @if (error()) { <p class="alert mb-4" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="alert ok mb-4" role="status">{{ 'state.saved' | t }}</p> }
    @if (adding()) {
      <form class="new" (ngSubmit)="create()">
        <div class="field"><label for="new-name">{{ 'panel.name' | t }}</label><input class="input" id="new-name" name="name" required [(ngModel)]="fresh.name" /></div>
        <div class="field"><label for="new-rows">{{ 'halls.rows' | t }}</label><input class="input" type="number" id="new-rows" name="rows" min="1" max="26" required [(ngModel)]="fresh.rows" /></div>
        <div class="field"><label for="new-seats">{{ 'halls.per_row' | t }}</label><input class="input" type="number" id="new-seats" name="seats" min="1" max="31" required [(ngModel)]="fresh.seatsPerRow" /></div>
        <div class="field"><label for="new-aisle">{{ 'halls.aisle' | t }}</label><input class="input" type="number" id="new-aisle" name="aisle" min="0" max="31" [(ngModel)]="fresh.aisleAfter" /></div>
        <div class="field"><label for="new-vip">{{ 'halls.vip_rows' | t }}</label><input class="input" id="new-vip" name="vip" placeholder="9, 10" [(ngModel)]="fresh.vip" /></div>
        <button type="submit" class="btn btn-main" [disabled]="auth.look() || busy()">{{ 'halls.create' | t }}</button>
        @if (auth.look()) { <p class="note">{{ 'panel.look' | t }}</p> }
      </form>
    }
    <div class="field place"><label for="place">{{ 'panel.cinema' | t }}</label><app-select inputId="place" [label]="'panel.cinema' | t" [options]="places()" [ngModel]="place()" (ngModelChange)="place.set($event); pick(0)" /></div>
    <div class="chips list" role="group" [attr.aria-label]="'panel.halls' | t">@for (hall of own(); track hall.id) { <button type="button" class="chip" [attr.aria-pressed]="hall.id === id()" (click)="pick(hall.id)">{{ hall.name }}, {{ 'cinema.seats' | t: { count: hall.Seats.length } }}</button> }</div>

    @if (hall(); as hall) {
      <div class="editor">
        <div class="fields">
          <div class="field"><label for="name">{{ 'panel.name' | t }}</label><input class="input" id="name" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <label class="check"><input type="checkbox" [ngModel]="three()" (ngModelChange)="three.set($event)" />{{ 'halls.three' | t }}</label>
          <label class="check"><input type="checkbox" [ngModel]="large()" (ngModelChange)="large.set($event)" />{{ 'halls.large' | t }}</label>
        </div>
        <div class="chips brushes" role="group" [attr.aria-label]="'halls.brush' | t"><span class="label">{{ 'halls.brush' | t }}</span>@for (kind of kinds; track kind) { <button type="button" class="chip" [attr.aria-pressed]="brush() === kind" (click)="brush.set(kind)"><i [class]="'mark ' + (kind || 'none')"></i>{{ (kind ? 'seat.' + kind : 'halls.none') | t }}</button> }</div>
        <div class="scroll-x" tabindex="0" role="region" [attr.aria-label]="'map.name' | t">
          <div class="map" [style.--cols]="cols()" (pointerup)="paint = false" (pointerleave)="paint = false">
            <p class="wall">{{ 'map.screen' | t }}</p>
            @for (line of grid(); track $index; let row = $index) {
              <div class="line"><span>{{ row + 1 }}</span>@for (cell of line; track $index; let col = $index) { <button type="button" [class]="'spot ' + (cell || 'none')" [attr.aria-label]="'halls.spot' | t: { row: row + 1, col: col + 1, kind: ((cell ? 'seat.' + cell : 'halls.none') | t) }" (pointerdown)="start($event, row, col)" (pointerenter)="paint && set(row, col)" (keydown.enter)="set(row, col)" (keydown.space)="$event.preventDefault(); set(row, col)"></button> }</div>
            }
          </div>
        </div>
        <div class="chips"><button type="button" class="btn btn-line btn-small" [disabled]="grid().length >= 26" (click)="row(1)">{{ 'halls.add_row' | t }}</button><button type="button" class="btn btn-line btn-small" [disabled]="grid().length <= 1" (click)="row(-1)">{{ 'halls.cut_row' | t }}</button><button type="button" class="btn btn-line btn-small" [disabled]="cols() >= 32" (click)="col(1)">{{ 'halls.add_col' | t }}</button><button type="button" class="btn btn-line btn-small" [disabled]="cols() <= 1" (click)="col(-1)">{{ 'halls.cut_col' | t }}</button></div>
        <p><b>{{ 'cinema.seats' | t: { count: seats().length } }}</b>. {{ summary() }}</p>
        @if (auth.look()) { <p class="note">{{ 'panel.look' | t }}</p> }
        <div class="chips"><button type="button" class="btn btn-main" [disabled]="auth.look() || busy() || !seats().length" (click)="save()">{{ 'halls.save' | t }}</button><button type="button" class="btn btn-line" [disabled]="state() === opened()" (click)="pick(hall.id)">{{ 'halls.reset' | t }}</button><button type="button" class="btn btn-line" [disabled]="auth.look() || busy()" (click)="remove()">{{ 'panel.delete' | t }}</button></div>
      </div>
    }`,
  styles: [`
    .new { display: grid; grid-template-columns: 1.4fr repeat(4, 1fr) auto; gap: 14px; align-items: end; padding: 18px 20px 20px; margin-bottom: 22px; background: var(--raise); .note { grid-column: 1 / -1; } }
    .place { max-width: 320px; } .list { margin: 14px 0 22px; }
    .editor { display: grid; gap: 18px; padding-top: 20px; border-top: 2px solid var(--ink); }
    .fields { display: flex; flex-wrap: wrap; gap: 14px 28px; align-items: end; .field { width: 260px; } }
    .brushes { align-items: center; .label { margin-right: 6px; } }
    .mark { width: 18px; height: 18px; border: 1.5px solid var(--edge); border-radius: 5px 5px 2px 2px; }
    .map { width: max-content; padding: 4px 4px 10px; touch-action: none; user-select: none; }
    .wall { text-align: center; margin: 0 34px 16px; border-bottom: 5px solid var(--ink); color: var(--soft); font-size: 0.93rem; }
    .line { display: grid; grid-template-columns: 34px repeat(var(--cols), 30px); height: 31px; align-items: center; span { color: var(--soft); font-size: 0.88rem; font-variant-numeric: tabular-nums; } }
    .spot { width: 26px; height: 26px; padding: 0; cursor: crosshair; background: var(--ground); border: 1.5px solid var(--edge); border-radius: 7px 7px 2px 2px; }
    .spot:hover { border-color: var(--ink); }
    .spot.vip, .mark.vip { background: var(--paper); border-color: var(--print); }
    .spot.couple, .mark.couple { background: var(--ink); border-color: var(--ink); }
    .spot.wheelchair, .mark.wheelchair { border: 3px double var(--ink); border-radius: 2px; }
    .spot.none, .mark.none { border: 1px dotted var(--edge); background: none; border-radius: 2px; }
    @media (max-width: 1199px) { .new { grid-template-columns: 1fr 1fr; } }
  `],
})
export class AdminHallsComponent {
  /* From the list of cinemas: ?cinema=3. */
  wanted = input<string | undefined>(undefined, { alias: 'cinema' });
  auth = inject(Auth);
  private api = inject(Api);
  private i18n = inject(I18n);
  private network = inject(Cinemas);
  kinds: Cell[] = ['standard', 'vip', 'couple', 'wheelchair', ''];
  halls = signal<Hall[]>([]);
  place = signal(this.network.chosen()?.id ?? 1);
  id = signal(0);
  name = signal('');
  three = signal(false);
  large = signal(false);
  grid = signal<Cell[][]>([]);
  brush = signal<Cell>('vip');
  adding = signal(false);
  busy = signal(false);
  saved = signal(false);
  error = signal('');
  fresh = { name: '', rows: 10, seatsPerRow: 14, aisleAfter: 7, vip: '' };
  paint = false;

  places = computed(() => this.network.all().map((cinema) => ({ value: cinema.id, label: cinema.name })));
  own = computed(() => this.halls().filter((hall) => hall.Cinema?.id === this.place()));
  hall = computed(() => this.halls().find((hall) => hall.id === this.id()));
  cols = computed(() => this.grid()[0]?.length ?? 0);
  seats = computed<Spot[]>(() => this.grid().flatMap((line, row) => {
    let number = 0;
    return line.flatMap((cell, col) => (cell ? [{ row: row + 1, col: col + 1, number: number += 1, seatType: cell }] : []));
  }));
  summary = computed(() => this.kinds.filter(Boolean).map((kind) => [kind, this.seats().filter((seat) => seat.seatType === kind).length] as const).filter(([, count]) => count)
    .map(([kind, count]) => `${this.i18n.t(`seat.${kind}`)}: ${count}`).join(', '));

  state = computed(() => JSON.stringify([this.name(), this.three(), this.large(), this.grid()]));
  opened = signal('');

  constructor() {
    effect(() => { const id = Number(this.wanted()); if (id) untracked(() => { this.place.set(id); this.pick(0); }); });
    this.load();
  }

  async load(id = 0) {
    try {
      this.halls.set(await this.api.get<Hall[]>('halls'));
      this.pick(id);
    } catch (error) { this.error.set((error as ApiError).message); }
  }

  /* 0 opens the first hall of the cinema. */
  pick(id: number) {
    const hall = this.halls().find((one) => one.id === id) ?? this.own()[0];
    this.id.set(hall?.id ?? 0);
    if (!hall) return;
    this.name.set(hall.name);
    this.three.set(hall.formats.includes('3D'));
    this.large.set(hall.large);
    const width = Math.max(...hall.Seats.map((seat) => seat.col), 1);
    const grid: Cell[][] = Array.from({ length: hall.rows }, () => Array(width).fill(''));
    for (const seat of hall.Seats) grid[seat.row - 1][seat.col - 1] = seat.seatType;
    this.grid.set(grid);
    this.opened.set(this.state());
  }

  set(row: number, col: number) { this.grid.update((grid) => grid.map((line, y) => (y === row ? line.map((cell, x) => (x === col ? this.brush() : cell)) : line))); }
  start(event: PointerEvent, row: number, col: number) {
    (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
    this.paint = true;
    this.set(row, col);
  }
  row(step: number) { this.grid.update((grid) => (step > 0 ? [...grid, Array(this.cols()).fill('standard')] : grid.slice(0, -1))); }
  col(step: number) { this.grid.update((grid) => grid.map((line) => (step > 0 ? [...line, 'standard' as Cell] : line.slice(0, -1)))); }

  private async work(action: () => Promise<Hall | void>) {
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      const hall = await action();
      await this.load(hall?.id);
      this.saved.set(true);
      this.adding.set(false);
    } catch (error) { this.error.set((error as ApiError).message); }
    this.busy.set(false);
  }

  save() { this.work(() => this.api.put<Hall>(`halls/${this.id()}`, { name: this.name(), formats: this.three() ? '2D,3D' : '2D', large: this.large(), seats: this.seats() })); }
  create() {
    const { vip, aisleAfter, ...rest } = this.fresh;
    const vipRows = vip.split(',').map((part) => parseInt(part, 10)).filter((row) => row > 0);
    this.work(() => this.api.post<Hall>('halls', { ...rest, vipRows, cinemaId: this.place(), ...(aisleAfter && { aisleAfter }) }));
  }
  async remove() {
    if (!await ask({ title: this.i18n.t('panel.delete_title', { name: this.name() }), text: this.i18n.t('halls.delete_text'), yes: this.i18n.t('panel.delete'), no: this.i18n.t('panel.keep') })) return;
    this.work(async () => { await this.api.delete(`halls/${this.id()}`); });
  }
}
