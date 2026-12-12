/**
 * منصة بَيَان - عامل الخدمة لتطبيق الويب التقدمي (PWA Service Worker)
 * الإصدار: 2.0.0 (يتجاوز التخزين المؤقت على localhost، قارئ القرآن بآلية SWR، التنقل بأولوية الشبكة، وصفحة بديلة دون اتصال)
 */

const CACHE_NAME = 'bayan-pwa-v2';
const OFFLINE_URL = '/offline';

// الأصول الأساسية المخزنة مسبقًا في الذاكرة المؤقتة
const PRECACHE_ASSETS = [
  '/',
  OFFLINE_URL,
  '/favicon.ico',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

// 1. مرحلة التثبيت
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn('[SW Precache Warning]:', err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// 2. مرحلة التفعيل (تنظيف الذاكرة المؤقتة - يحذف جميع الذاكرات المؤقتة القديمة)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              console.log('[SW Cache Prune] Deleting old cache:', name);
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// 3. مرحلة الجلب
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // التعامل فقط مع طلبات GET
  if (request.method !== 'GET') {
    return;
  }

  // تجاوز إضافات المتصفح (chrome-extension) وأدوات التحليل الخارجية
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // في بيئة التطوير على localhost/127.0.0.1، يتم تجاوز التخزين المؤقت لعامل الخدمة بالكامل
  // لضمان تحديثات فورية للكود دون الوقوع في مشاكل التخزين المؤقت القديم للمتصفح
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return;
  }

  // الاستراتيجية A: مقاطع Next.js الثابتة والخطوط والصور (الذاكرة المؤقتة أولًا مع الرجوع للشبكة)
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // الاستراتيجية B: طلبات التنقل (صفحات HTML) -> الشبكة أولًا مع صفحة بديلة عند انقطاع الاتصال
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // تخزين تنقلات الصفحات الناجحة مؤقتًا
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          // في حال انقطاع الاتصال وفشل التنقل، يتم إرجاع الصفحة البديلة المخزنة مؤقتًا
          return caches.match(OFFLINE_URL).then((offlineFallback) => {
            if (offlineFallback) {
              return offlineFallback;
            }
            return new Response(
              `<!DOCTYPE html>
              <html lang="ar" dir="rtl">
                <head>
                  <meta charset="utf-8">
                  <title>غير متصل | مجمع بَيَان القرآني</title>
                  <style>
                    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background-color: #FAF7F2; color: #1C4B33; text-align: center; }
                    .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); max-width: 400px; border: 1px solid #E7E5E4; }
                    h1 { font-size: 1.25rem; font-weight: bold; margin-bottom: 0.5rem; }
                    p { font-size: 0.875rem; color: #78716C; margin-bottom: 1.5rem; }
                    button { background: #1C4B33; color: white; border: none; padding: 0.625rem 1.25rem; border-radius: 0.5rem; font-size: 0.875rem; cursor: pointer; }
                  </style>
                </head>
                <body>
                  <div class="card">
                    <h1>أنت غير متصل بالإنترنت</h1>
                    <p>تعذر الاتصال بخادم مجمع بَيَان. يرجى التحقق من اتصالك بالشبكة وإعادة المحاولة.</p>
                    <button onclick="window.location.reload()">إعادة المحاولة</button>
                  </div>
                </body>
              </html>`,
              {
                status: 503,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              }
            );
          });
        })
    );
    return;
  }

  // الاستراتيجية C: محتوى القرآن الديناميكي / نص القارئ (Stale-While-Revalidate)
  if (url.pathname.includes('/quran/') || url.pathname.includes('/verses/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          const fetchPromise = fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(request, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);

          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }
});
