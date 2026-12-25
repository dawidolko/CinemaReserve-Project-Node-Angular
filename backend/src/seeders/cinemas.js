/*
 * The five made-up cinemas and the maps of their halls. A map is drawn with text: each line is a row from the screen
 * back, "s" a standard seat, "v" VIP, "c" half of a couch, "w" a wheelchair place, a space is an aisle or no seat.
 */
const repeat = (rows, line) => Array(rows).fill(line);

const MAPS = {
  /* The biggest hall: two aisles, a wide middle and VIP seats in the rows with the best view. */
  large: [
    ' www ssssssssss www ', ...repeat(5, 'ssss ssssssssss ssss'), ...repeat(3, 'ssss vvvvvvvvvv ssss'), ...repeat(3, 'ssss ssssssssss ssss'), 'cccc cccccccccc cccc',
  ],
  wide: [' ww ssssssss ww ', ...repeat(4, 'sss ssssssss sss'), ...repeat(2, 'sss vvvvvvvv sss'), ...repeat(3, 'sss ssssssss sss'), ' cc cccccccc cc '],
  middle: ['   ww sssssss', ...repeat(5, 'sssss sssssss'), ...repeat(2, 'sssss vvvvvvv'), ...repeat(2, 'sssss sssssss')],
  side: ['ww  ssssssss', ...repeat(6, '  ssssssssss'), ...repeat(2, '  vvvvvvvvvv'), '  cccccccccc'],
  small: ['ww ssssss', ...repeat(5, 'ss ssssss'), 'ss vvvvvv', 'cc cccccc'],
  studio: ['w sssss', ...repeat(3, 's sssss'), '  vvvvv', '  cccc '],
};

/* `map` is the name of a map above or the lines of another one. */
const seatsOf = (map) => (MAPS[map] ?? map).flatMap((line, index) => {
  let number = 0;
  return [...line].flatMap((mark, col) => {
    const seatType = { s: 'standard', v: 'vip', c: 'couple', w: 'wheelchair' }[mark];
    if (!seatType) return [];
    number += 1;
    return [{ row: index + 1, col: col + 1, number, seatType }];
  });
});

const hall = (name, map, formats = '2D', large = false) => ({ name, map, formats, large });

const CINEMAS = [
  {
    slug: 'warszawa', name: 'CinemaReserve Warszawa', city: 'Warszawa', address: 'ul. Projektorowa 24, Warszawa', paper: 'pink',
    aboutPl: 'Największe kino sieci. Pięć sal, od studia na trzydzieści osób po duży ekran.', aboutEn: 'The largest cinema of the network, with five halls from a studio for thirty people to the large screen.',
    halls: [hall('Sala 1', 'large', '2D,3D', true), hall('Sala 2', 'wide', '2D,3D'), hall('Sala 3', 'middle'), hall('Sala 4', 'small'), hall('Studio', 'studio')],
  },
  {
    slug: 'krakow', name: 'CinemaReserve Kraków', city: 'Kraków', address: 'ul. Kinowa 8, Kraków', paper: 'yellow',
    aboutPl: 'Cztery sale blisko siebie. W najmniejszej gramy głównie klasykę.', aboutEn: 'Four halls close together. The smallest one shows mostly classics.',
    halls: [hall('Sala 1', 'wide', '2D,3D', true), hall('Sala 2', 'middle'), hall('Sala 3', 'side'), hall('Studio', 'studio')],
  },
  {
    slug: 'gdansk', name: 'CinemaReserve Gdańsk', city: 'Gdańsk', address: 'ul. Taśmowa 15, Gdańsk', paper: 'blue',
    aboutPl: 'Trzy sale i bar, w którym można usiąść po seansie.', aboutEn: 'Three halls and a bar where you can sit down after the film.',
    halls: [hall('Sala 1', 'large', '2D,3D', true), hall('Sala 2', 'side'), hall('Sala 3', 'small')],
  },
  {
    slug: 'wroclaw', name: 'CinemaReserve Wrocław', city: 'Wrocław', address: 'pl. Kadrowy 3, Wrocław', paper: 'green',
    aboutPl: 'Trzy sale. Największa ma dwa przejścia, więc nikt nie przeciska się przez cały rząd.', aboutEn: 'Three halls. The largest has two aisles, so nobody has to squeeze past a whole row.',
    halls: [hall('Sala 1', 'wide', '2D,3D', true), hall('Sala 2', 'middle'), hall('Sala 3', 'small')],
  },
  {
    slug: 'rzeszow', name: 'CinemaReserve Rzeszów', city: 'Rzeszów', address: 'ul. Klapsowa 11, Rzeszów', paper: 'orange',
    aboutPl: 'Najmniejsze kino sieci, dwie sale na jednym piętrze.', aboutEn: 'The smallest cinema of the network, two halls on one floor.',
    halls: [hall('Sala 1', 'middle', '2D,3D'), hall('Sala 2', 'side')],
  },
];

module.exports = { CINEMAS, seatsOf };
