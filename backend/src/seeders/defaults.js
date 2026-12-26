/* Texts and sections every installation starts with. The upgrade adds the ones an older database does not have yet. */
const content = {
  hero_title: 'Films that belong to everybody',
  hero_title_pl: 'Filmy, które należą do wszystkich',
  hero_subtitle: 'Open films made with Blender and classics whose copyright has ended, on a real screen in five cities.',
  hero_subtitle_pl: 'Otwarte filmy zrobione w Blenderze i klasyka, której prawa autorskie wygasły, na dużym ekranie w pięciu miastach.',
  footer_text: 'A made-up network of cinemas that shows films anyone may show.',
  footer_text_pl: 'Zmyślona sieć kin, która gra filmy, które wolno grać każdemu.',
  about_text: 'CinemaReserve is a sample application: the films are real, the cinemas, prices and customers are made up.',
  about_text_pl: 'CinemaReserve to aplikacja pokazowa: filmy są prawdziwe, a kina, ceny i klienci zmyśleni.',
  promo_title: 'When it costs less',
  promo_title_pl: 'Kiedy jest taniej',
  promo_text: 'Offers count themselves in while you book. You never need a code.',
  promo_text_pl: 'Promocje naliczają się same podczas rezerwacji. Nie potrzebujesz żadnego kodu.',
};

const sections = [
  ['hero', 'Film of the day'],
  ['today', 'Programme of the day'],
  ['now_showing', 'Now showing'],
  ['classics', 'Classics on the big screen'],
  ['events', 'Special showings'],
  ['coming_soon', 'Coming soon'],
  ['promo', 'Offers'],
  ['club', 'Loyalty club'],
  ['cinemas', 'Cinemas'],
];

module.exports = {
  content: Object.entries(content).map(([sectionKey, value]) => ({ sectionKey, content: value, type: 'text' })),
  sections: sections.map(([sectionKey, title], index) => ({ sectionKey, title, position: index + 1, isVisible: true })),
};
