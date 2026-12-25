/*
 * Title, description, canonical address and language links of the current page. The server sends the same for the first
 * page (backend/src/seo.js); this keeps them right while the visitor moves around. A route names its texts with
 * `title: 'programme'`, which reads meta.programme.title and meta.programme.text; a page may set better ones itself.
 */
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18n } from '../i18n/i18n';

@Injectable({ providedIn: 'root' })
export class PageTitle extends TitleStrategy {
  private title = inject(Title);
  private meta = inject(Meta);
  private i18n = inject(I18n);

  override updateTitle(state: RouterStateSnapshot) {
    const name = this.buildTitle(state) ?? 'home';
    this.set(this.i18n.t(`meta.${name}.title`), this.i18n.t(`meta.${name}.text`));
  }

  set(title: string, description: string) {
    const full = `${title} | CinemaReserve`;
    this.title.setTitle(full);
    this.meta.updateTag({ name: 'description', content: description });
    for (const [property, content] of [['og:title', full], ['og:description', description]]) this.meta.updateTag({ property, content });

    const path = location.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
    const pl = location.origin + path;
    const en = `${location.origin}/en${path === '/' ? '' : path}`;
    this.link('canonical', '', this.i18n.lang === 'pl' ? pl : en);
    this.link('alternate', 'pl', pl);
    this.link('alternate', 'en', en);
  }

  private link(rel: string, hreflang: string, href: string) {
    const selector = `link[rel="${rel}"]${hreflang ? `[hreflang="${hreflang}"]` : ''}`;
    let link = document.head.querySelector<HTMLLinkElement>(selector);
    if (!link) {
      link = document.head.appendChild(Object.assign(document.createElement('link'), { rel }));
      if (hreflang) link.hreflang = hreflang;
    }
    link.href = href;
  }
}
