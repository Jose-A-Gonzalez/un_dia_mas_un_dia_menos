// Cambia este número en cada publicación para renovar los archivos guardados.
const SHELL_PREFIX = "un-dia-mas-un-dia-menos-shell-";
const SHELL_CACHE = `${SHELL_PREFIX}v21`;
const LEGACY_SHELL_CACHES = [
    "romantic-countdown-v19-music-upward-shell",
    "romantic-countdown-v19-music-upward-photos"
];
const HOME_URL = new URL("./", self.registration.scope);
const INDEX_URL = new URL("./index.html", HOME_URL);
// Cambia esta versión únicamente cuando cambien los archivos de música.
const MUSIC_CACHE = "romantic-music-v1";
const MUSIC_FILES = [
    new URL("./music/Coincidir.mp3", self.registration.scope).href,
    new URL("./music/Creo_en_ti.mp3", self.registration.scope).href
];
const APP_SHELL = [
    INDEX_URL.href,
    "./styles.css",
    "./refuge-guides.js",
    "./app.js",
    "./manifest.webmanifest",
    "./assets/photo.jpg",
    "./assets/puerto-rico-silhouette.png",
    "./assets/colombia-silhouette.png",
    "./icons/app-icon-192.png",
    "./icons/app-icon-512.png",
    "./icons/apple-touch-icon.png"
].map((path) => new URL(path, HOME_URL).href);

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE)
            .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "reload" }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => (key.startsWith(SHELL_PREFIX) && key !== SHELL_CACHE)
                        || LEGACY_SHELL_CACHES.includes(key))
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

let musicCachingPromise = null;

async function musicIsCached() {
    const cache = await caches.open(MUSIC_CACHE);
    const tracks = await Promise.all(MUSIC_FILES.map((url) => cache.match(url)));
    return tracks.every(Boolean);
}

function cacheMusic() {
    if (musicCachingPromise) {
        return musicCachingPromise;
    }

    musicCachingPromise = (async () => {
        const cache = await caches.open(MUSIC_CACHE);

        for (const url of MUSIC_FILES) {
            const cached = await cache.match(url);

            if (cached) {
                continue;
            }

            const response = await fetch(url);
            if (response.status === 200) {
                await cache.put(url, response);
            }
        }

        return musicIsCached();
    })().finally(() => {
        musicCachingPromise = null;
    });

    return musicCachingPromise;
}

function parseRange(rangeHeader, totalBytes) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader || "");
    if (!match || (!match[1] && !match[2])) {
        return null;
    }

    let start = match[1] ? Number(match[1]) : null;
    let end = match[2] ? Number(match[2]) : null;

    if (start === null && end !== null) {
        start = Math.max(totalBytes - end, 0);
        end = totalBytes - 1;
    } else {
        start = start ?? 0;
        end = end === null ? totalBytes - 1 : Math.min(end, totalBytes - 1);
    }

    if (start < 0 || end < start || start >= totalBytes) {
        return null;
    }

    return { start, end };
}

async function serveAudio(request) {
    const cache = await caches.open(MUSIC_CACHE);
    const cached = await cache.match(request.url);

    if (!cached) {
        return fetch(request);
    }

    const rangeHeader = request.headers.get("range");
    if (!rangeHeader) {
        return cached;
    }

    const audioData = await cached.blob();
    const range = parseRange(rangeHeader, audioData.size);

    if (!range) {
        return new Response(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${audioData.size}` }
        });
    }

    const chunk = audioData.slice(range.start, range.end + 1);
    return new Response(chunk, {
        status: 206,
        headers: {
            "Accept-Ranges": "bytes",
            "Content-Length": String(chunk.size),
            "Content-Range": `bytes ${range.start}-${range.end}/${audioData.size}`,
            "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg"
        }
    });
}

self.addEventListener("message", (event) => {
    const port = event.ports[0];
    if (!port) {
        return;
    }

    const type = event.data?.type;
    if (type !== "CACHE_MUSIC" && type !== "CHECK_MUSIC") {
        return;
    }

    const operation = type === "CACHE_MUSIC" ? cacheMusic() : musicIsCached();
    event.waitUntil(operation.then(
        (ready) => port.postMessage({ ready }),
        () => port.postMessage({ ready: false })
    ));
});

async function fromShellCache(url) {
    const cache = await caches.open(SHELL_CACHE);
    return await cache.match(url) ?? Response.error();
}

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);
    if (MUSIC_FILES.includes(url.href)) {
        event.respondWith(serveAudio(request));
        return;
    }

    const isHome = url.origin === HOME_URL.origin
        && (url.pathname === HOME_URL.pathname || url.pathname === INDEX_URL.pathname);

    if (request.mode === "navigate" && isHome) {
        // Keep the precached document paired with the assets from this install.
        event.respondWith(fetch(request).catch(() => fromShellCache(INDEX_URL.href)));
        return;
    }

    if (request.mode !== "navigate" && APP_SHELL.includes(url.href)) {
        event.respondWith(fetch(request).catch(() => fromShellCache(url.href)));
    }
});
