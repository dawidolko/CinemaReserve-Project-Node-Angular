/* How an offer reads: its value ("-30%", "12 zł") and the conditions it has. Both follow from the fields the server applies. */
import { I18n } from '../core/i18n/i18n';
import { Offer } from '../core/types';

export const offerValue = (offer: Offer, i18n: I18n) =>
  (offer.kind === 'ticketPrice' ? i18n.money(offer.value, true) : `-${offer.value}%`);

export const offerWhen = (offer: Offer, i18n: I18n) => {
  const parts = [];
  if (offer.weekday) parts.push(i18n.t(`weekday.${offer.weekday}`));
  if (offer.beforeHour) parts.push(i18n.t('offer.before', { hour: offer.beforeHour }));
  if (offer.minTickets) parts.push(i18n.t('offer.min', { count: offer.minTickets }));
  if (offer.series) parts.push(i18n.t(`offer.series_${offer.series}`));
  if (offer.seatType) parts.push(i18n.t(`offer.seat_${offer.seatType}`));
  return parts.length ? parts.join(', ') : i18n.t('offer.always');
};
