/* The pages. `title` names the texts of the page in the dictionary (meta.<title>). The last lines keep the addresses of version 1. */
import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { notInDemoGuard } from './core/guards/demo.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'home', loadComponent: () => import('./pages/home').then((m) => m.HomeComponent) },
  { path: 'programme', title: 'programme', loadComponent: () => import('./pages/programme').then((m) => m.ProgrammeComponent) },
  { path: 'films', title: 'films', loadComponent: () => import('./pages/films').then((m) => m.FilmsComponent) },
  { path: 'coming-soon', title: 'soon', data: { soon: true }, loadComponent: () => import('./pages/soon').then((m) => m.SoonComponent) },
  { path: 'film/:slug', title: 'film', loadComponent: () => import('./pages/film').then((m) => m.FilmComponent) },
  { path: 'events', title: 'events', loadComponent: () => import('./pages/events').then((m) => m.EventsComponent) },
  { path: 'events/:slug', title: 'event', loadComponent: () => import('./pages/event').then((m) => m.EventComponent) },
  { path: 'offers', title: 'offers', loadComponent: () => import('./pages/offers').then((m) => m.OffersComponent) },
  { path: 'cinemas', title: 'cinemas', loadComponent: () => import('./pages/cinemas').then((m) => m.CinemasComponent) },
  { path: 'cinemas/:slug', title: 'cinema', loadComponent: () => import('./pages/cinema').then((m) => m.CinemaComponent) },
  { path: 'book/:id', title: 'book', loadComponent: () => import('./pages/booking/booking').then((m) => m.BookingComponent) },
  { path: 'ticket/:code', title: 'ticket', loadComponent: () => import('./pages/ticket').then((m) => m.TicketComponent) },
  { path: 'my-tickets', title: 'tickets', loadComponent: () => import('./pages/my-tickets').then((m) => m.MyTicketsComponent) },
  { path: 'watchlist', title: 'watchlist', loadComponent: () => import('./pages/watchlist').then((m) => m.WatchlistComponent) },
  { path: 'credits', title: 'credits', loadComponent: () => import('./pages/credits').then((m) => m.CreditsComponent) },
  { path: 'login', title: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginComponent) },
  { path: 'register', title: 'register', canActivate: [notInDemoGuard], loadComponent: () => import('./pages/register').then((m) => m.RegisterComponent) },
  { path: 'profile', title: 'profile', canActivate: [authGuard], loadComponent: () => import('./pages/profile').then((m) => m.ProfileComponent) },
  {
    path: 'admin', title: 'panel', canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/admin/layout').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/admin/dashboard').then((m) => m.AdminDashboardComponent) },
      { path: 'planner', loadComponent: () => import('./pages/admin/planner').then((m) => m.AdminPlannerComponent) },
      { path: 'movies', loadComponent: () => import('./pages/admin/movies').then((m) => m.AdminMoviesComponent) },
      { path: 'cinemas', loadComponent: () => import('./pages/admin/cinemas').then((m) => m.AdminCinemasComponent) },
      { path: 'halls', loadComponent: () => import('./pages/admin/halls').then((m) => m.AdminHallsComponent) },
      { path: 'reservations', loadComponent: () => import('./pages/admin/reservations').then((m) => m.AdminReservationsComponent) },
      { path: 'offers', loadComponent: () => import('./pages/admin/offers').then((m) => m.AdminOffersComponent) },
      { path: 'bar', loadComponent: () => import('./pages/admin/bar').then((m) => m.AdminBarComponent) },
      { path: 'users', loadComponent: () => import('./pages/admin/users').then((m) => m.AdminUsersComponent) },
      { path: 'content', loadComponent: () => import('./pages/admin/content').then((m) => m.AdminContentComponent) },
      { path: 'sections', loadComponent: () => import('./pages/admin/sections').then((m) => m.AdminSectionsComponent) },
      { path: 'screenings', redirectTo: 'planner' },
    ],
  },
  { path: 'movie/:id', redirectTo: 'film/:id' },
  { path: 'screening/:id/seats', redirectTo: 'book/:id' },
  { path: 'my-reservations', redirectTo: 'my-tickets' },
  { path: '**', title: 'missing', loadComponent: () => import('./pages/not-found').then((m) => m.NotFoundComponent) },
];
