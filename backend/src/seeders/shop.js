/* Offers, the bar and the special showings of the sample data. The conditions of an offer are fields the server applies. */
const { media } = require('./media');

const photo = (name) => media(`photos/${name}.webp`);

const offers = [
  { key: 'classic-monday', kind: 'ticketPrice', value: 1400, weekday: 1, series: 'classic', namePl: 'Klasyka w poniedziałek za 14 zł', nameEn: 'Classics on Monday for 14 zł', textPl: 'W poniedziałki każdy bilet na film z serii klasyki kosztuje najwyżej 14 zł, dopłata za miejsce też się w tym mieści.', textEn: 'On Mondays a ticket for any film of the classics series costs 14 zł at most, with the extra for the seat included.', imageUrl: photo('projector') },
  { key: 'vip-wednesday', kind: 'ticketPercent', value: 20, weekday: 3, seatType: 'vip', namePl: 'Środa z fotelem VIP', nameEn: 'VIP Wednesday', textPl: 'W środy bilety na miejsca VIP są o 20% tańsze.', textEn: 'On Wednesdays tickets for VIP seats cost 20% less.', imageUrl: photo('seats') },
  { key: 'early-hour', kind: 'ticketPercent', value: 25, beforeHour: 13, namePl: 'Seans przed trzynastą', nameEn: 'Before one o\'clock', textPl: 'Na każdy seans, który zaczyna się przed 13:00, płacisz o 25% mniej.', textEn: 'Every showing that starts before 13:00 costs 25% less.', imageUrl: photo('hall') },
  { key: 'for-two', kind: 'ticketPercent', value: 15, minTickets: 2, seatType: 'couple', namePl: 'Kanapa dla dwojga', nameEn: 'A couch for two', textPl: 'Miejsca dla pary w ostatnim rzędzie są o 15% tańsze każdego dnia.', textEn: 'Seats for two in the last row cost 15% less every day.', imageUrl: photo('couple') },
  { key: 'group-bar', kind: 'barPercent', value: 20, minTickets: 4, namePl: 'Czwórka w barze', nameEn: 'Four at the bar', textPl: 'Przy czterech biletach na jednej rezerwacji wszystko z baru jest o 20% tańsze.', textEn: 'With four tickets in one booking everything from the bar costs 20% less.', imageUrl: photo('scoop') },
];

const bar = [
  { namePl: 'Popcorn mały', nameEn: 'Small popcorn', textPl: 'Solony, 2 litry', textEn: 'Salted, 2 litres', category: 'snack', price: 1400, imageUrl: photo('popcorn-small') },
  { namePl: 'Popcorn duży', nameEn: 'Large popcorn', textPl: 'Solony, 5 litrów', textEn: 'Salted, 5 litres', category: 'snack', price: 2100, imageUrl: photo('popcorn') },
  { namePl: 'Nachos z sosem', nameEn: 'Nachos with a dip', textPl: 'Z salsą pomidorową', textEn: 'With tomato salsa', category: 'snack', price: 1900, imageUrl: photo('nachos') },
  { namePl: 'Żelki', nameEn: 'Gummy bears', textPl: 'Torebka 200 g', textEn: 'A bag of 200 g', category: 'snack', price: 1200, imageUrl: photo('gummy') },
  { namePl: 'Cola z lodem', nameEn: 'Cola with ice', textPl: '0,5 litra', textEn: '0.5 litre', category: 'drink', price: 1100, imageUrl: photo('cola') },
  { namePl: 'Lemoniada', nameEn: 'Lemonade', textPl: 'Cytrynowa, 0,4 litra', textEn: 'Lemon, 0.4 litre', category: 'drink', price: 1300, imageUrl: photo('lemonade') },
  { namePl: 'Kawa z mlekiem', nameEn: 'Coffee with milk', textPl: '0,25 litra', textEn: '0.25 litre', category: 'drink', price: 1200, imageUrl: photo('coffee') },
  { namePl: 'Woda', nameEn: 'Water', textPl: '0,5 litra, gazowana lub nie', textEn: '0.5 litre, still or sparkling', category: 'drink', price: 700, imageUrl: photo('water') },
  { namePl: 'Zestaw dla dwojga', nameEn: 'Set for two', textPl: 'Duży popcorn i dwie cole', textEn: 'Large popcorn and two colas', category: 'set', price: 3900, imageUrl: photo('set') },
];

const events = [
  {
    slug: 'classics-on-the-big-screen', kind: 'series', titlePl: 'Klasyka na dużym ekranie', titleEn: 'Classics on the big screen',
    textPl: 'Codziennie wieczorem jeden film sprzed lat, każdego dnia inny. Nieme filmy gramy z muzyką i polskimi napisami.', textEn: 'One old film every evening, a different one each day. Silent films come with music and Polish titles.',
    imageUrl: media('films/the-general/still.webp'), films: (film) => film.series === 'classic' && !film.opensIn,
  },
  {
    slug: 'night-of-open-films', kind: 'marathon', titlePl: 'Wieczór otwartych filmów', titleEn: 'An evening of open films',
    textPl: 'W sobotę wieczorem wszystkie krótkie filmy Blendera jeden po drugim, od 2006 roku do dziś, z przerwą w połowie.', textEn: 'On Saturday evening all the short films made with Blender one after another, from 2006 on, with a break half way.',
    imageUrl: media('films/tears-of-steel/still.webp'), films: (film) => film.series === 'open' && Boolean(film.shownWith),
  },
  {
    slug: 'school-morning', kind: 'school', titlePl: 'Poranek szkolny', titleEn: 'School morning',
    textPl: 'Od wtorku do czwartku o 9:00, zanim kino otworzy się dla wszystkich. Wszystkie miejsca w jednej cenie, zniżka za wczesną godzinę nalicza się sama.', textEn: 'Tuesday to Thursday at 9:00, before the cinema opens for everybody. All seats at one price, and the early discount counts itself in.',
    imageUrl: photo('school'), films: (film) => ['gullivers-travels', 'big-buck-bunny', 'the-general', 'safety-last'].includes(film.slug),
  },
];

module.exports = { offers, bar, events, photo };
