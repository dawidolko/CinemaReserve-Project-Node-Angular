/* The offer of the browser to install the app. It comes once, before the footer is drawn, so it is kept here. */
import { Injectable, signal } from '@angular/core';

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

@Injectable({ providedIn: 'root' })
export class Install {
  private event = signal<InstallEvent | null>(null);
  ready = this.event.asReadonly();
  installed = signal(matchMedia('(display-mode: standalone)').matches);

  constructor() {
    addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.event.set(event as InstallEvent);
    });
    addEventListener('appinstalled', () => this.installed.set(true));
  }

  async ask() {
    const event = this.event();
    if (!event) return;
    this.event.set(null);
    await event.prompt();
    await event.userChoice;
  }
}
