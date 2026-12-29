/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "7c9e3f74f3be96b1c5f894e3dc3454d0"
  }, {
    "url": "pwa-512x512.png",
    "revision": "1ff1964b2c6d2b3a95d9026966d2184e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "992fa2a47864664221a70da8ade43776"
  }, {
    "url": "index.html",
    "revision": "8dae046169b51f21e439d7e302b0e7f1"
  }, {
    "url": "icon.svg",
    "revision": "94a89ef5e438829b9636b68717400994"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "dc21aba06e9681014ca6764b3c57b0b9"
  }, {
    "url": "assets/index-D_Isq3ne.css",
    "revision": null
  }, {
    "url": "assets/index-CBatPFfi.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "dc21aba06e9681014ca6764b3c57b0b9"
  }, {
    "url": "icon.svg",
    "revision": "94a89ef5e438829b9636b68717400994"
  }, {
    "url": "pwa-192x192.png",
    "revision": "992fa2a47864664221a70da8ade43776"
  }, {
    "url": "pwa-512x512.png",
    "revision": "1ff1964b2c6d2b3a95d9026966d2184e"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "7c9e3f74f3be96b1c5f894e3dc3454d0"
  }, {
    "url": "manifest.webmanifest",
    "revision": "43c3725f7d5458453ba8de7bdf9d5699"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
