/*
 * Helpers of the seat map that only advise: rows as lines of neighbours and the best places for a group. Whether a
 * choice is allowed is decided by the server (backend/src/lib/seats.js).
 * bestSeats: Best view: the middle of the row, about two thirds from the screen. Leaving one empty seat
 * beside the group costs.
 */
import { Seat } from '../core/types';

export const lines = (seats: Seat[]) => {
  const found: Seat[][] = [];
  for (const seat of [...seats].sort((a, b) => a.row - b.row || a.col - b.col)) {
    const last = found.at(-1)?.at(-1);
    if (last && last.row === seat.row && last.col + 1 === seat.col) found.at(-1)!.push(seat);
    else found.push([seat]);
  }
  return found;
};

export const bestSeats = (seats: Seat[], taken: Set<number>, count: number): Seat[] => {
  const middle = (Math.max(...seats.map((seat) => seat.col)) + Math.min(...seats.map((seat) => seat.col))) / 2;
  const depth = Math.max(...seats.map((seat) => seat.row)) * 0.64;
  const cost = (group: Seat[], line: Seat[]) => {
    const start = line.indexOf(group[0]);
    const rest = line.length - start - group.length;
    const lonely = line.length - group.length > 1 && (start === 1 || rest === 1) ? 100 : 0;
    const col = (group[0].col + group.at(-1)!.col) / 2;
    return Math.abs(col - middle) + Math.abs(group[0].row - depth) * 1.6 + lonely;
  };
  let best: Seat[] = [];
  let lowest = Infinity;
  for (const type of ['standard', 'vip']) {
    for (const line of lines(seats.filter((seat) => seat.seatType === type && !taken.has(seat.id)))) {
      for (let i = 0; i + count <= line.length; i += 1) {
        const group = line.slice(i, i + count);
        const price = cost(group, line);
        if (price < lowest) [best, lowest] = [group, price];
      }
    }
    if (best.length) break;
  }
  return best;
};
