/* What the API answers with. Amounts of money are whole grosze, except `price` of a film's showing in the panel form. */
export type SeatType = 'standard' | 'vip' | 'couple' | 'wheelchair';
export type TicketType = 'normal' | 'reduced' | 'senior' | 'family';

export interface Film {
  id: number; slug: string; title: string; titlePl?: string; originalTitle?: string; description: string; descriptionPl?: string;
  posterUrl: string; stillUrl: string; stills: string[]; duration: number; genre: string; director: string; cast?: string;
  country?: string; releaseDate: string; premiereDate?: string; ageFrom: number; series: 'open' | 'classic' | null;
  formats: string; versions: string; trailerUrl?: string;
}
export interface Showing {
  id: number; movieId: number; startTime: string; endTime: string; minutes: number; price: number; format: string; version: string; large: boolean;
  hall: { id: number; name: string }; cinema: { id: number; slug: string; name: string; city: string; paper: string };
  event: { slug: string; kind: string; titlePl: string; titleEn: string } | null; seats: number; free: number; movie: Film;
}
export interface FilmDay { movie: Film; screenings: Showing[] }
export interface Programme { date: string; today: string; days: string[]; films: FilmDay[] }
export interface FilmDetail extends Film { screenings: Showing[]; Events: ShowEvent[]; companions: Film[] }
export interface HallInfo { id: number; name: string; rows: number; seats: number; formats: string; large: boolean; types: Partial<Record<SeatType, number>> }
export interface OpenHours { date: string; open: string | null; close: string | null }
export interface Cinema {
  id: number; slug: string; name: string; city: string; address: string; paper: string; photoUrl: string; aboutPl?: string; aboutEn?: string;
  halls: HallInfo[]; hours?: OpenHours[];
}
export interface ShowEvent {
  id: number; slug: string; kind: 'series' | 'marathon' | 'school'; titlePl: string; titleEn: string; textPl: string; textEn: string; imageUrl: string;
  Movies: Film[]; count: number; cities: string[]; next: Showing | null; screenings?: Showing[];
}
export interface Offer {
  id: number; key: string; namePl: string; nameEn: string; textPl: string; textEn: string; imageUrl?: string; kind: 'ticketPercent' | 'ticketPrice' | 'barPercent';
  value: number; weekday?: number | null; beforeHour?: number | null; minTickets?: number | null; series?: string | null; seatType?: SeatType | null; active: boolean;
}
export interface BarItem {
  id: number; namePl: string; nameEn: string; textPl?: string; textEn?: string; category: 'snack' | 'drink' | 'set'; price: number; imageUrl?: string; active: boolean;
}
export interface Rules {
  tickets: Record<TicketType, number>; seats: Record<SeatType, number>; familyMin: number; levels: Level[]; holdMinutes: number; cancelMinutes: number; maxSeats: number;
}
export interface Level { key: string; from: number; bar: number }
export interface Seat { id: number; row: number; number: number; col: number; seatType: SeatType; partnerId?: number | null }
export interface SeatPlan {
  id: number; startTime: string; endTime: string; format: string; version: string; movie: Film; event: ShowEvent | null;
  hall: { id: number; name: string; rows: number; seatsPerRow: number; large: boolean }; cinema: Cinema;
  prices: { tickets: Record<TicketType, number>; seats: Record<SeatType, number>; familyMin: number }; seats: Seat[]; takenSeatIds: number[];
}
export interface BookedSeat { id: number; row: number; number: number; seatType: SeatType; ticketType: TicketType; price: number }
export interface Booking {
  code: string; status: 'held' | 'confirmed' | 'cancelled'; expiresAt: string | null; secondsLeft: number | null; paidAt: string | null; canCancel: boolean; own: boolean;
  screening: { id: number; startTime: string; endTime: string; format: string; version: string; price: number; hall: string; large: boolean; cinema: Cinema; movie: Film; event: ShowEvent | null };
  seats: BookedSeat[]; bar: { id: number; quantity: number; price: number; namePl: string; nameEn: string; imageUrl?: string }[];
  ticketsTotal: number; barTotal: number; club: number; discount: number; total: number; points: number; cancelMinutes: number;
  offer: { key: string; namePl?: string; nameEn?: string; saving?: number } | null; offers: { key: string; namePl: string; nameEn: string; saving: number }[]; problem: string | null;
}
export interface MyBookings { bookings: Booking[]; club: { points: number; level: string; barDiscount: number; levels: Level[] } }
export interface User { id: number; email: string; firstName: string; lastName: string; role: 'user' | 'admin'; avatarUrl?: string; look?: boolean }
export interface Section { id: number; sectionKey: string; title: string; position: number; isVisible: boolean }
