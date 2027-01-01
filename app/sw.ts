import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { disableNavigationPreload, Serwist } from "serwist";

// Safari patch for FetchEvent.respondWith
const setupSafariPatch = () => {
  // Only apply in Safari browsers
  if (
    typeof navigator !== "undefined" &&
    /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
  ) {
    const originalAddEventListener = self.addEventListener;
    self.addEventListener = function (
      type: string,
      listener: any,
      options?: any
    ) {
      if (type === "fetch") {
        const wrappedListener = function (event: any) {
          if (event.respondWith) {
            const originalRespondWith = event.respondWith;
            event.respondWith = function (response: any) {
              try {
                return originalRespondWith.call(this, response);
              } catch (error) {
                console.warn(
                  "Safari FetchEvent.respondWith error caught and handled:",
                  error
                );
                return originalRespondWith.call(self, response);
              }
            };
          }
          return listener(event);
        };
        return originalAddEventListener.call(
          this,
          type,
          wrappedListener,
          options
        );
      }
      return originalAddEventListener.call(this, type, listener, options);
    };
  }
};

// This declares the value of `injectionPoint` to TypeScript.
// `injectionPoint` is the string that will be replaced by the
// actual precache manifest. By default, this string is set to
// `"self.__SW_MANIFEST"`.
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

// Use WorkerGlobalScope which is available in TypeScript lib.webworker.d.ts
declare const self: WorkerGlobalScope;

// Apply Safari patch
setupSafariPatch();

// The pages come from the cache. With preload they would wait for the network first, and on a
// train that can take minutes. Earlier versions switched it on, and the browser remembers that.
disableNavigationPreload();

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: defaultCache,
  // Disable debug logs
  disableDevLogs: process.env.NODE_ENV === "production",
});

serwist.addEventListeners();
