/*
 * Runs before the first paint: sets the theme and the language of the page, so nothing flashes. A visitor whose browser
 * is not Polish and who has not chosen a language is sent from the front page to the English one. Search engines are not,
 * they follow the language links of each page.
 */
(function () {
  var root = document.documentElement;
  var read = function (key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (error) { return null; }
  };
  var english = /^\/en(\/|$)/.test(location.pathname);
  var chosen = read('lang');
  var robot = /bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent);
  if (location.pathname === '/' && !robot && (chosen === 'en' || (!chosen && !/^pl/i.test(navigator.language)))) {
    location.replace('/en' + location.search + location.hash);
    return;
  }
  root.lang = english ? 'en' : 'pl';
  var theme = read('theme');
  root.dataset.theme = theme === 'dark' || theme === 'light' ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
})();
