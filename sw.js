const CACHE = "mahami-main-v30";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-maskable.svg"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE && k.indexOf("mahami-archive-") !== 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

/* the page goes to the network first so a new build lands; everything else stays cache-first for offline */
self.addEventListener("fetch", function(e){
  if (e.request.method !== "GET") return;

  var isPage = e.request.mode === "navigate" || (e.request.headers.get("accept") || "").indexOf("text/html") !== -1;

  if (isPage) {
    e.respondWith(
      fetch(e.request, {cache: "reload"}).then(function(res){
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
        }
        return res;
      }).catch(function(){
        return caches.match(e.request, { ignoreSearch: true }).then(function(hit){
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  /* pair.json (الربط بكود) بيتقري من الشبكة على طول: مفيش كاش،
     عشان 404 قديم ما يعلقش الشاشة وهي بتسأل كل ٣ ثواني */
  if (e.request.url.indexOf("pair.json") !== -1) {
    e.respondWith(fetch(e.request).catch(function(){ return new Response("", {status:404}); }));
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function(hit){
      if (hit) return hit;
      return fetch(e.request).then(function(res){
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
        }
        return res;
      }).catch(function(){ return caches.match("./index.html"); });
    })
  );
});


