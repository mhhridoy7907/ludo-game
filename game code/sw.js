// MH2 LUDO PWA - Service Worker
const CACHE_NAME = "mh2-ludo-pwa-v2";

const APP_FILES = [
  "./",
  "./index.html",
  "./ludo.html",
  "./Snake.html",
  "./admin.html",
  "./manifest.json",
  "./admin-manifest.json",
  "./bg.png",
  "./MH2.jpg",
  "./sound/6.mp3",
  "./sound/entry.wav",
  "./sound/los.wav",
  "./sound/move.wav",
  "./sound/start.wav",
  "./sound/win.wav"
];

// INSTALL
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(
      APP_FILES.map(async (file) => {
        try {
          const response = await fetch(file, { cache: "reload" });
          if (response.ok && response.status === 200) {
            await cache.put(file, response);
          }
        } catch (error) {
          // Missing file হলে install বন্ধ হবে না।
        }
      })
    );
    await self.skipWaiting();
  })());
});

// ACTIVATE
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith("mh2-ludo-pwa-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

// MESSAGE
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data === "CLEAR_APP_CACHE") {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter(key => key.startsWith("mh2-ludo-pwa-")).map(key => caches.delete(key))
      );
    })());
  }
});

// Audio/video Range request (206) handle: full file cache kore, slice kore dey
async function serveRange(request, cache) {
  const url = request.url;
  let res = await cache.match(url);
  if (!res) {
    const full = await fetch(url); // Range chhara puro file
    if (full.status !== 200) return full;
    try { await cache.put(url, full.clone()); } catch (e) { }
    res = full;
  }
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const type = res.headers.get("Content-Type") || "application/octet-stream";
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get("range") || "");
  if (!m) {
    return new Response(buf, { status: 200, headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes" } });
  }
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    return new Response("", { status: 416, headers: { "Content-Range": "bytes */" + size } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": type,
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes"
    }
  });
}

// FETCH
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  // HTML PAGE
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok && response.status === 200) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          } catch (e) { }
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const exactMatch = await cache.match(request);
        if (exactMatch) return exactMatch;

        const path = url.pathname.toLowerCase();
        const page = path.endsWith("/admin.html")
          ? "./admin.html"
          : path.endsWith("/ludo.html")
            ? "./ludo.html"
            : path.endsWith("/snake.html")
              ? "./Snake.html"
              : "./index.html";

        return (
          await cache.match(page) ||
          await cache.match("./") ||
          new Response(
            "অফলাইনে এই পেজটি পাওয়া যাচ্ছে না। আগে ইন্টারনেট দিয়ে পেজটি একবার খুলুন।",
            { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
          )
        );
      }
    })());
    return;
  }

  // AUDIO / Range request
  if (request.headers.has("range")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        return await serveRange(request, cache);
      } catch (error) {
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })());
    return;
  }

  // CSS, JS, IMAGE, MANIFEST, SOUND
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && response.ok && response.status === 200) {
        try { await cache.put(request, response.clone()); } catch (e) { }
      }
      return response;
    } catch (error) {
      return new Response("", { status: 504, statusText: "Offline" });
    }
  })());
});
