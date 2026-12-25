/* All tables and how they belong together. */
const sequelize = require('../config/database');
const User = require('./User');
const Cinema = require('./Cinema');
const Movie = require('./Movie');
const Hall = require('./Hall');
const Seat = require('./Seat');
const Event = require('./Event');
const Screening = require('./Screening');
const Booking = require('./Booking');
const BookingItem = require('./BookingItem');
const Reservation = require('./Reservation');
const Offer = require('./Offer');
const BarItem = require('./BarItem');
const Watch = require('./Watch');
const SiteContent = require('./SiteContent');
const SectionOrder = require('./SectionOrder');

const owns = (parent, child, foreignKey, onDelete = 'CASCADE') => {
  parent.hasMany(child, { foreignKey, onDelete });
  child.belongsTo(parent, { foreignKey, onDelete });
};

owns(Cinema, Hall, 'cinemaId');
owns(Hall, Seat, 'hallId');
owns(Movie, Screening, 'movieId');
owns(Hall, Screening, 'hallId');
owns(Event, Screening, 'eventId', 'SET NULL');
owns(User, Booking, 'userId');
owns(Screening, Booking, 'screeningId');
owns(Booking, BookingItem, 'bookingId');
owns(BarItem, BookingItem, 'barItemId');
owns(User, Reservation, 'userId');
owns(Booking, Reservation, 'bookingId');
owns(Screening, Reservation, 'screeningId');
owns(Seat, Reservation, 'seatId');
owns(Movie, Watch, 'movieId');
owns(User, Watch, 'userId');

const EventMovie = sequelize.define('EventMovie', {}, { timestamps: false });
Event.belongsToMany(Movie, { through: EventMovie, foreignKey: 'eventId' });
Movie.belongsToMany(Event, { through: EventMovie, foreignKey: 'movieId' });

module.exports = {
  sequelize, User, Cinema, Movie, Hall, Seat, Event, EventMovie, Screening, Booking, BookingItem, Reservation, Offer,
  BarItem, Watch, SiteContent, SectionOrder,
};
