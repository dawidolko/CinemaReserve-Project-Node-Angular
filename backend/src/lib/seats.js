/*
 * What a hall map means. Two seats are neighbours when they are in one row and their columns follow each other; an aisle
 * breaks the line. Couple seats are sold two at a time: in each line of them the first goes with the second and so on.
 */
const { ApiError } = require('./errors');

const TYPES = ['standard', 'vip', 'couple', 'wheelchair'];

/* Rows as unbroken lines of neighbouring seats, each from left to right. */
const lines = (seats) => {
  const sorted = [...seats].sort((a, b) => a.row - b.row || a.col - b.col);
  const found = [];
  for (const seat of sorted) {
    const last = found.at(-1)?.at(-1);
    if (last && last.row === seat.row && last.col + 1 === seat.col) found.at(-1).push(seat);
    else found.push([seat]);
  }
  return found;
};

/* Seat id -> id of the other half of its couch. A couple seat left without a partner is sold alone. */
const partners = (seats) => {
  const map = new Map();
  for (const line of lines(seats.filter((seat) => seat.seatType === 'couple'))) {
    for (let i = 0; i + 1 < line.length; i += 2) {
      map.set(line[i].id, line[i + 1].id);
      map.set(line[i + 1].id, line[i].id);
    }
  }
  return map;
};

/*
 * Free seats that the choice would leave alone between taken seats, a wall or an aisle. A seat that was alone before is
 * nobody's fault, and when only one seat of a free line stays over there is no better choice, so both are allowed.
 * Wheelchair places and couches do not count: they are not filled up like ordinary seats.
 */
const lonely = (seats, taken, chosen) => {
  const plain = (seat) => seat.seatType === 'standard' || seat.seatType === 'vip';
  const left = [];
  for (const line of lines(seats.filter((seat) => plain(seat) && !taken.has(seat.id)))) {
    const picked = line.filter((seat) => chosen.has(seat.id)).length;
    if (!picked || line.length - picked <= 1) continue;
    for (const run of lines(line.filter((seat) => !chosen.has(seat.id)))) {
      if (run.length === 1) left.push(run[0].id);
    }
  }
  return left;
};

/* Throws when the chosen ids break a rule of the hall. `taken` holds the ids that somebody else has. */
const check = (seats, taken, chosen) => {
  const known = new Set(seats.map((seat) => seat.id));
  if ([...chosen].some((id) => !known.has(id))) throw new ApiError(400, 'wrong_hall', 'A chosen seat is not in this hall.');

  const gone = [...chosen].filter((id) => taken.has(id));
  if (gone.length) throw new ApiError(409, 'seat_taken', 'Somebody was faster: a chosen seat is no longer free.', { seatIds: gone });

  const pair = partners(seats);
  const half = [...chosen].filter((id) => pair.has(id) && !chosen.has(pair.get(id)));
  if (half.length) {
    throw new ApiError(409, 'couple_half', 'A couch is sold as two seats.', { seatIds: half.map((id) => pair.get(id)) });
  }

  const alone = lonely(seats, taken, chosen);
  if (alone.length) throw new ApiError(409, 'lonely_seat', 'This choice leaves one seat alone.', { seatIds: alone });
};

module.exports = { TYPES, lines, partners, lonely, check };
