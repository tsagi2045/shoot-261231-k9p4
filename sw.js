/**
 * Quiet offline copy of BROS Shoot Studio.
 *
 * - App shell: saved as one set per build, so HTML and scripts always match.
 * - Media: saved in the background after the page asks for it.
 * - Video seeking: Range requests are answered from the saved file as real 206
 *   slices. Partial network responses are passed through and never saved.
 */

// The build replaces this block with the real file list (see vite.config.ts).
const PRECACHE = {"base":"/shoot-261231-k9p4/","shellVersion":"08b41fe02785","mediaVersion":"e242ba4bb494","shell":["/shoot-261231-k9p4/assets/index-D_b1a7hQ.js","/shoot-261231-k9p4/assets/index-kv_LJtrC.css","/shoot-261231-k9p4/icons/icon-180.png","/shoot-261231-k9p4/icons/icon-192.png","/shoot-261231-k9p4/icons/icon-512.png","/shoot-261231-k9p4/icons/icon-maskable-512.png","/shoot-261231-k9p4/icons/icon.svg","/shoot-261231-k9p4/","/shoot-261231-k9p4/manifest.webmanifest"],"media":["/shoot-261231-k9p4/media/ba/bath-01_after.webp","/shoot-261231-k9p4/media/ba/bath-01_before.webp","/shoot-261231-k9p4/media/ba/bath-02_after.webp","/shoot-261231-k9p4/media/ba/bath-02_before.webp","/shoot-261231-k9p4/media/ba/bath-04_after.webp","/shoot-261231-k9p4/media/ba/bath-04_before.webp","/shoot-261231-k9p4/media/ba/coat-02_after.webp","/shoot-261231-k9p4/media/ba/coat-02_before.webp","/shoot-261231-k9p4/media/ba/kitchen-01_after.webp","/shoot-261231-k9p4/media/ba/kitchen-01_before.webp","/shoot-261231-k9p4/media/ba/kitchen-03_after.webp","/shoot-261231-k9p4/media/ba/kitchen-03_before.webp","/shoot-261231-k9p4/media/ba/veranda-01_after.webp","/shoot-261231-k9p4/media/ba/veranda-01_before.webp","/shoot-261231-k9p4/media/ba/veranda-03_after.webp","/shoot-261231-k9p4/media/ba/veranda-03_before.webp","/shoot-261231-k9p4/media/loops/bath-01.mp4","/shoot-261231-k9p4/media/loops/bath-02.mp4","/shoot-261231-k9p4/media/loops/bath-03.mp4","/shoot-261231-k9p4/media/loops/bath-04.mp4","/shoot-261231-k9p4/media/loops/coat-01.mp4","/shoot-261231-k9p4/media/loops/coat-02.mp4","/shoot-261231-k9p4/media/loops/coat-03.mp4","/shoot-261231-k9p4/media/loops/coat-04.mp4","/shoot-261231-k9p4/media/loops/kitchen-01.mp4","/shoot-261231-k9p4/media/loops/kitchen-02.mp4","/shoot-261231-k9p4/media/loops/kitchen-03.mp4","/shoot-261231-k9p4/media/loops/living-01.mp4","/shoot-261231-k9p4/media/loops/living-02.mp4","/shoot-261231-k9p4/media/loops/living-03.mp4","/shoot-261231-k9p4/media/loops/veranda-01.mp4","/shoot-261231-k9p4/media/loops/veranda-02.mp4","/shoot-261231-k9p4/media/loops/veranda-03.mp4","/shoot-261231-k9p4/media/loops/veranda-04.mp4","/shoot-261231-k9p4/media/posters/bath-01.webp","/shoot-261231-k9p4/media/posters/bath-02.webp","/shoot-261231-k9p4/media/posters/bath-03.webp","/shoot-261231-k9p4/media/posters/bath-04.webp","/shoot-261231-k9p4/media/posters/coat-01.webp","/shoot-261231-k9p4/media/posters/coat-02.webp","/shoot-261231-k9p4/media/posters/coat-03.webp","/shoot-261231-k9p4/media/posters/coat-04.webp","/shoot-261231-k9p4/media/posters/kitchen-01.webp","/shoot-261231-k9p4/media/posters/kitchen-02.webp","/shoot-261231-k9p4/media/posters/kitchen-03.webp","/shoot-261231-k9p4/media/posters/living-01.webp","/shoot-261231-k9p4/media/posters/living-02.webp","/shoot-261231-k9p4/media/posters/living-03.webp","/shoot-261231-k9p4/media/posters/veranda-01.webp","/shoot-261231-k9p4/media/posters/veranda-02.webp","/shoot-261231-k9p4/media/posters/veranda-03.webp","/shoot-261231-k9p4/media/posters/veranda-04.webp"]};

const SHELL_CACHE = `studio-shell-${PRECACHE.shellVersion}`;
const MEDIA_CACHE = `studio-media-${PRECACHE.mediaVersion}`;
const SHELL_PATHS = new Set(PRECACHE.shell);
const MEDIA_PREFIX = `${PRECACHE.base}media/`;
const NAVIGATION_TIMEOUT_MS = 2500;
const PARALLEL_SAVES = 4;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(PRECACHE.shell.map((path) => new Request(path, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      const stale = names.filter((name) => name.startsWith("studio-") && name !== SHELL_CACHE && name !== MEDIA_CACHE);
      await Promise.all(stale.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "save-media") event.waitUntil(saveMedia());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(openPage(request));
  else if (url.pathname.startsWith(MEDIA_PREFIX)) event.respondWith(readMedia(event, url.pathname));
  else if (SHELL_PATHS.has(url.pathname)) event.respondWith(readShell(request, url.pathname));
});

/** Network first so a new build shows up, saved copy when the signal is weak or the server answers with an error. */
async function openPage(request) {
  // Caught here, because on a weak signal this can still fail after the timeout has won the race.
  const network = fetch(request).catch(() => undefined);
  const timeout = new Promise((resolve) => setTimeout(resolve, NAVIGATION_TIMEOUT_MS));
  const response = await Promise.race([network, timeout]);
  if (response?.ok) return response;
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(PRECACHE.base)) ?? (await network) ?? Response.error();
}

async function readShell(request, path) {
  const cache = await caches.open(SHELL_CACHE);
  return (await cache.match(path)) ?? fetch(request);
}

async function readMedia(event, path) {
  const { request } = event;
  const range = request.headers.get("range");
  const cache = await caches.open(MEDIA_CACHE);
  const saved = await cache.match(path);
  if (saved) return range ? slice(saved, range) : saved;
  const response = await fetch(request);
  if (response.status === 200 && !range) event.waitUntil(cache.put(path, response.clone()));
  return response;
}

/** Answers one byte range from a complete saved response. */
async function slice(saved, range) {
  const [, first = "", last = ""] = /^bytes=(\d*)-(\d*)$/.exec(range.trim()) ?? [];
  // Unsupported range syntax: the full file is always a valid answer.
  if (first === "" && last === "") return saved;
  const body = await saved.blob();
  const start = first === "" ? Math.max(0, body.size - Number(last)) : Number(first);
  const end = first === "" || last === "" ? body.size - 1 : Math.min(Number(last), body.size - 1);
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${body.size}` } });
  }
  const headers = {
    "Accept-Ranges": "bytes",
    "Content-Length": String(end - start + 1),
    "Content-Range": `bytes ${start}-${end}/${body.size}`,
    "Content-Type": saved.headers.get("Content-Type") ?? "application/octet-stream",
  };
  return new Response(body.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers });
}

let running = null;

/** Saves whatever is missing. Repeat calls join the run already in progress. */
function saveMedia() {
  running ??= saveMissingMedia().finally(() => {
    running = null;
  });
  return running;
}

async function saveMissingMedia() {
  const cache = await caches.open(MEDIA_CACHE);
  const present = new Set((await cache.keys()).map(({ url }) => new URL(url).pathname));
  const missing = PRECACHE.media.filter((path) => !present.has(path));
  const total = PRECACHE.media.length;
  let saved = total - missing.length;
  await report({ saved, total, finished: missing.length === 0 });
  const worker = async () => {
    for (let path = missing.shift(); path; path = missing.shift()) {
      try {
        const response = await fetch(path);
        if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
        await cache.put(path, response);
        saved += 1;
      } catch (error) {
        // The page shows the count, and asks again when the signal returns.
        console.info(`[studio] ${path} is not saved yet`, error);
      }
      await report({ saved, total, finished: false });
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_SAVES }, worker));
  await report({ saved, total, finished: true });
}

async function report(progress) {
  const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const page of pages) page.postMessage({ type: "media-progress", ...progress });
}
