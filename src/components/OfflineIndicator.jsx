import React, { useEffect, useState } from 'react';
import { CheckCircle2, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const OFFLINE_CACHE_NAME = 'ae-eee-data-v1';
const CORE_DATA_URLS = [
  '/data/bundle.json',
  '/data/tnpsc-extra-pyqs.json',
  '/data/yct/index.json',
  '/data/yct-notes/index.json'
];

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [cachedReady, setCachedReady] = useState(false);

  // Opportunistically warm core study JSONs in browser Cache API when online
  useEffect(() => {
    if (!isOnline || typeof caches === 'undefined') return undefined;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const cache = await caches.open(OFFLINE_CACHE_NAME);
        let okCount = 0;
        for (const url of CORE_DATA_URLS) {
          try {
            const existing = await cache.match(url);
            if (existing) {
              okCount++;
              continue;
            }
            const res = await fetch(url, { cache: 'default' });
            if (res.ok) {
              await cache.put(url, res.clone());
              okCount++;
            }
          } catch {
            // skip individual cache failure
          }
        }
        if (active && okCount > 0) setCachedReady(true);
      } catch {
        // Cache API unavailable in private browsing or restricted iframe
      }
    }, 2500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isOnline]);

  if (isOnline) return null;

  return (
    <div className="offline-toast" role="status" aria-live="polite">
      <WifiOff size={15} />
      <span>
        Offline mode — showing cached study data
        {cachedReady ? ' ' : ''}
      </span>
      {cachedReady && <CheckCircle2 size={14} />}
    </div>
  );
}
