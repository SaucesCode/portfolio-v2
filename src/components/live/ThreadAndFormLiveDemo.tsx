'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState, type ReactNode } from 'react';
import { featuredWebsite } from '@/data/projects';
import { stylePresets, typePairs } from '@/data/thread-and-form';
import { LiveFrame } from './LiveFrame';
import { StyleControls } from './StyleControls';
import { useIdleMount } from './useIdleMount';
import layout from './LiveDemo.module.css';

// The live storefront is its own chunk, fetched only once the browser is idle.
const WebLayer = dynamic(() => import('./LiveLayers').then((m) => m.WebLayer), { ssr: false });

/**
 * The Thread & Form storefront, live: pick a colour preset and a type pairing from the theme and the
 * storefront restyles. The children are the section's heading and a line about the demo.
 */
export function ThreadAndFormLiveDemo({ children }: { children: ReactNode }) {
  const idle = useIdleMount();
  const [ready, setReady] = useState(false);
  const [preset, setPreset] = useState(stylePresets[0]);
  const [type, setType] = useState(typePairs[0]);
  const [status, setStatus] = useState('');
  const markReady = useCallback(() => setReady(true), []);

  return (
    <div className={layout.demo} data-demo="thread-and-form">
      <div className={layout.copy}>{children}</div>
      <div className={layout.window} data-window aria-hidden>
        <LiveFrame
          shot={featuredWebsite.poster}
          id="web"
          ready={ready}
          layer={idle ? <WebLayer preset={preset} type={type} onReady={markReady} /> : null}
        />
      </div>
      <div className={layout.tryRow}>
        {ready && <StyleControls preset={preset} type={type} onPreset={setPreset} onType={setType} announce={setStatus} />}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}
