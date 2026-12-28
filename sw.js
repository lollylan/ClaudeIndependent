// Stichtag ohne Internetverbindung: Dieser Service Worker legt eine Kopie der eigenen
// Programmdateien im Browser ab und liefert sie nur dann aus, wenn das Netz nicht antwortet.
// Er fasst nur Dateien derselben Herkunft an, nie Eingaben (die liegen im localStorage).
//
// Netz zuerst: Solange eine Verbindung besteht, kommt jede Datei frisch vom Server und die Kopie
// wird nebenbei erneuert. So sieht niemand eine veraltete Fassung, nur weil sie gespeichert ist.
//
// Wer ein neues Modul, eine Schrift oder eine andere Datei hinzufügt, trägt sie hier ein.
// Der Test tests/offline.test.mjs vergleicht die Liste mit dem Projektordner.

const ABLAGE = 'stichtag';

const DATEIEN = [
  './',
  './index.html',
  './assets/css/app.css',
  './assets/favicon.svg',
  './assets/data/werdegang.json',
  './assets/fonts/barlow-latin-400-normal.woff2',
  './assets/fonts/barlow-latin-500-normal.woff2',
  './assets/fonts/barlow-latin-600-normal.woff2',
  './assets/fonts/barlow-semi-condensed-latin-600-normal.woff2',
  './assets/fonts/barlow-semi-condensed-latin-700-normal.woff2',
  './assets/js/app.js',
  './assets/js/auftakt.js',
  './assets/js/datum.js',
  './assets/js/druck.js',
  './assets/js/ics.js',
  './assets/js/katalog.js',
  './assets/js/meldung.js',
  './assets/js/plakette.js',
  './assets/js/store.js',
  './assets/js/suche.js',
  './assets/js/tageswechsel.js',
  './assets/js/tasten.js',
];

// Nur lesende Anfragen an Dateien dieser Seite; alles andere geht unberührt ans Netz.
function zustaendig(methode, adresse, bereich) {
  if (methode !== 'GET') return false;
  return String(adresse).startsWith(String(bereich));
}

self.addEventListener('install', (ereignis) => {
  ereignis.waitUntil(
    caches.open(ABLAGE)
      .then((ablage) => ablage.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (ereignis) => {
  ereignis.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== ABLAGE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (ereignis) => {
  const anfrage = ereignis.request;
  if (!zustaendig(anfrage.method, anfrage.url, self.registration.scope)) return;
  ereignis.respondWith(
    fetch(anfrage)
      .then((antwort) => {
        if (antwort.ok && antwort.type === 'basic') {
          const kopie = antwort.clone();
          ereignis.waitUntil(caches.open(ABLAGE).then((ablage) => ablage.put(anfrage, kopie)).catch(() => {}));
        }
        return antwort;
      })
      .catch(async () => {
        const ablage = await caches.open(ABLAGE);
        const treffer = await ablage.match(anfrage, { ignoreSearch: true });
        if (treffer) return treffer;
        if (anfrage.mode === 'navigate') {
          const seite = await ablage.match('./index.html');
          if (seite) return seite;
        }
        return Response.error();
      }),
  );
});
