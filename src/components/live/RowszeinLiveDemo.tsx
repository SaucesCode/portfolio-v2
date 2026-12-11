'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { featuredSoftware } from '@/data/projects';
import { CLOSED_SENTENCE, describeFlow, flowFor, OPENED_SENTENCE } from '@/lib/stack-flow';
import { LayerStack } from '../stack/LayerStack';
import { DataLayer, DesignLayer, LogicLayer } from '../stack/RowszeinLayers';
import { StackToggle } from '../stack/StackToggle';
import { usePeek } from '../stack/usePeek';
import { LiveFrame } from './LiveFrame';
import { SaleControls } from './SaleControls';
import { useIdleMount } from './useIdleMount';
import { useRowszeinDemo } from './useRowszeinDemo';
import layout from './LiveDemo.module.css';
import styles from './RowszeinLiveDemo.module.css';

// The live dashboard is its own chunk, fetched only once the browser is idle.
const SoftwareLayer = dynamic(() => import('./LiveLayers').then((m) => m.SoftwareLayer), { ssr: false });
// The phone view carries its own dashboard; it is shown only once the live layer is ready.
const PhoneDemo = dynamic(() => import('./PhoneDemo').then((m) => m.PhoneDemo), { ssr: false });

const shot = featuredSoftware.walkthrough?.[0].shot ?? featuredSoftware.poster;

/**
 * The Rowszein's Delight dashboard, live: record a sale and the figures, the stock and the newest
 * sale change, and the stack opens to show the design, logic and data underneath. The children are
 * the section's heading and a line about the demo, which step back while the stack is open.
 */
export function RowszeinLiveDemo({ children }: { children: ReactNode }) {
  const idle = useIdleMount();
  const demo = useRowszeinDemo();
  const [ready, setReady] = useState(false);
  // A sale's sentence is made when it is recorded, but its flow only exists once the demo has
  // re-rendered, so the announcement keeps whether to add what happened underneath.
  const [announcement, setAnnouncement] = useState({ text: '', underneath: false });
  const [stackOpen, setStackOpen] = useState(false);
  const [stackOpened, setStackOpened] = useState(false);
  const windowRef = useRef<HTMLDivElement>(null);
  const peek = usePeek({ ready, interacted: stackOpened || demo.event !== null, target: windowRef });
  const flow = useMemo(() => flowFor(demo.event), [demo.event]);
  const announce = useCallback((text: string) => setAnnouncement({ text, underneath: false }), []);
  const announceSale = (text: string) => setAnnouncement({ text, underneath: stackOpen });
  const status = announcement.underneath && flow ? `${announcement.text} ${describeFlow(flow)}` : announcement.text;
  // Only a sale recorded with the stack open travels from its dashboard row; a refusal adds no row.
  const pulseKey = announcement.underneath && flow && !flow.shortOf ? flow.key : null;
  const markReady = useCallback(() => setReady(true), []);

  const toggleStack = () => {
    setStackOpen(!stackOpen);
    setStackOpened(true);
    announce(stackOpen ? CLOSED_SENTENCE : OPENED_SENTENCE);
  };

  const frame = (
    <LiveFrame
      shot={shot}
      id="software"
      ready={ready}
      layer={
        idle ? <SoftwareLayer state={demo.state} recent={demo.recent} pulseKey={pulseKey} onReady={markReady} /> : null
      }
    />
  );

  return (
    <div className={`${layout.demo} ${styles.poses}`} data-demo="rowszein" data-stack={stackOpen ? 'open' : 'closed'}>
      {/* While the stack is open the copy is dimmed and partly under the sheets, so it leaves the tab order. */}
      <div className={layout.copy} inert={stackOpen}>
        {children}
      </div>

      <div ref={windowRef} className={layout.window} data-window aria-hidden>
        <LayerStack
          open={stackOpen}
          peek={peek}
          layers={[
            { id: 'design', label: 'Design', offset: 1, content: <DesignLayer />, hiddenWhenClosed: true },
            { id: 'interface', label: 'Interface', offset: 0, content: frame },
            { id: 'logic', label: 'Logic', offset: -1, content: <LogicLayer flow={flow} /> },
            {
              id: 'data',
              label: 'Data · demonstration data',
              offset: -2,
              content: <DataLayer state={demo.state} recent={demo.recent} flow={flow} />,
            },
          ]}
        />
      </div>

      <div className={layout.tryRow}>
        {ready && (
          <>
            <span className={layout.stackToggle}>
              <StackToggle open={stackOpen} hint={!stackOpen && !stackOpened && demo.recent.length > 0} onToggle={toggleStack} />
            </span>
            <SaleControls demo={demo} announce={announceSale} />
            <PhoneDemo demo={demo} announce={announce} />
          </>
        )}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}
