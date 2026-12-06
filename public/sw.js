const CACHE_NAME = 'v=260906001'; 

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/lookup.html',
  '/navigation.html',
  '/tips.html',
  '/manifest.json',
  '/resource/gunko-chibi-32.png',
  '/resource/gunko-chibi-192.png',
  '/resource/gunko-chibi-512.png',
  '/css/tom-select.css',
  '/js/tom-select.complete.min.js',
  '/js/tex-chtml-nofont.min.js',
];

const DYNAMIC_ASSETS = [/* AUTO_GENERATED_ASSETS */]; // Vite build 後自動注入

const ASSETS_TO_CACHE = [...new Set([...STATIC_ASSETS, ...DYNAMIC_ASSETS])];

// 1. 安裝階段：快取靜態資源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('正在快取靜態資源...');
      const cachePromises = ASSETS_TO_CACHE.map(url => {
        const request = new Request(url, { cache: 'reload' }); 
        return fetch(request)
          .then(response => {
            if (!response.ok) throw new TypeError(`下載失敗: ${url}`);
            return cache.put(url, response); 
          })
          .catch(err => console.error(`無法快取資源: ${url}`, err));
      });
      return Promise.all(cachePromises);
    })
  );
});

// 2. 激活階段：清理舊快取
self.addEventListener('activate', event => {
  // 不主動接管頁面；新版等待所有舊版頁面關閉後自然啟用。
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            console.log('刪除舊快取:', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

// 3. 攔截請求 (Network First for HTML, Cache First for others)
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return; 
  }
  // 檢查是否為內網 IP 請求 (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  const isPrivateIp = /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(url.hostname);
  if (isPrivateIp) {
    // 獨立處理內網 API，補回 targetAddressSpace 並直接向網絡請求，完全不做快取
    event.respondWith(
      (async () => {
        const requestInit = {
          method: event.request.method,
          headers: event.request.headers,
          mode: event.request.mode,
          credentials: event.request.credentials,
          cache: 'no-store',
          redirect: event.request.redirect,
          referrer: event.request.referrer,
          signal: event.request.signal,
          targetAddressSpace: 'private' // 強制補回私人網路宣告
        };

        if (['POST', 'PUT', 'PATCH'].includes(event.request.method)) {
          requestInit.body = await event.request.clone().arrayBuffer();
        }

        return fetch(event.request.url, requestInit);
      })()
    );
    return;
  }
  if (event.request.cache === 'no-store') {
    return;
  }
  const isHtmlRequest = event.request.mode === 'navigate' || 
                        url.pathname.endsWith('.html') || 
                        ASSETS_TO_CACHE.includes(url.pathname);

  if (isHtmlRequest) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(url.pathname, copy);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(url.pathname).then(fallbackResponse => {
            return fallbackResponse || caches.match('/index.html') || caches.match('/');
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse; 
      }
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        event.waitUntil(caches.open(CACHE_NAME)
          .then(cache => cache.put(event.request, responseToCache))
          .catch(err => console.error('無法快取資源:', event.request.url, err)));
        return response;
      });
    })
  );
});

// 不呼叫 skipWaiting：讓瀏覽器在舊版頁面全部關閉後自然啟用新版。
