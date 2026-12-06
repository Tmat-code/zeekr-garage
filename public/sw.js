// Zeekr Garage - service worker (P93b + P93c: prik/tal på ikonet).
//
// KUN push-beskeder og klik på dem. Med vilje INGEN fetch-handler og ingen
// cache: siden hentes altid frisk fra serveren, så der aldrig hænger en gammel
// version fast på telefonen. Registreres fra kortet i Min garage.

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', function (event) {
  var d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch (e) {
    d = { tekst: event.data ? event.data.text() : '' };
  }
  var titel = typeof d.titel === 'string' && d.titel ? d.titel : 'Zeekr Garage';
  // Kun stier på garagen selv - aldrig et link ud af siden.
  var url = typeof d.url === 'string' && d.url.charAt(0) === '/' && d.url.charAt(1) !== '/' ? d.url : '/';
  var valg = {
    body: typeof d.tekst === 'string' ? d.tekst : '',
    icon: '/icon-192.png',
    data: { url: url },
  };
  if (typeof d.tag === 'string' && d.tag) valg.tag = d.tag;
  if (typeof d.sprog === 'string' && d.sprog) valg.lang = d.sprog;
  var opgaver = [self.registration.showNotification(titel, valg)];
  // P93c: prikken/tallet på hjemmeskærms-ikonet = ulæste under klokken.
  // Siden selv retter tallet, når man læser (NotifBell).
  if (typeof d.antal === 'number' && self.navigator && 'setAppBadge' in self.navigator) {
    opgaver.push(
      (d.antal > 0 ? self.navigator.setAppBadge(d.antal) : self.navigator.clearAppBadge()).catch(function () {}),
    );
  }
  event.waitUntil(Promise.all(opgaver));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var sti = (event.notification.data && event.notification.data.url) || '/';
  var maal = new URL(sti, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (vinduer) {
      for (var i = 0; i < vinduer.length; i++) {
        var v = vinduer[i];
        if (v.url === maal && 'focus' in v) return v.focus();
      }
      for (var j = 0; j < vinduer.length; j++) {
        var w = vinduer[j];
        if (w.url.indexOf(self.location.origin) === 0 && 'navigate' in w) {
          return w
            .navigate(maal)
            .then(function (n) {
              return (n || w).focus();
            })
            .catch(function () {
              return self.clients.openWindow(maal);
            });
        }
      }
      return self.clients.openWindow(maal);
    }),
  );
});
