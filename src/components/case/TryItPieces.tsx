'use client';

import { lazy, Suspense, type ComponentType } from 'react';
import { LiveBoundary } from '@/components/live/LiveBoundary';

/*
 * The case studies' traces and viewers, each downloaded when its dialog first shows it. The studies'
 * content travels with the homepage's index, so pieces imported directly were downloaded with every
 * page, whether or not anyone opened one. (The live demos load with the page: their screenshot holds
 * the frame from the first paint, and their heavy parts already wait for the browser to be idle.)
 */

const note = 'py-8 font-mono text-xs uppercase tracking-[0.08em]';
const loading = (
  <p role="status" className={note}>
    Loading…
  </p>
);
const failed = (
  <p role="status" className={note}>
    This couldn’t load. Check your connection and reload the page.
  </p>
);

/** A piece that downloads when first shown: a line says it is loading, or that it couldn’t. */
function lazyPiece<P extends object>(load: () => Promise<ComponentType<P>>) {
  const Piece = lazy(async () => ({ default: await load() })) as unknown as ComponentType<P>;
  return function LazyPiece(props: P) {
    return (
      <LiveBoundary fallback={failed}>
        <Suspense fallback={loading}>
          <Piece {...props} />
        </Suspense>
      </LiveBoundary>
    );
  };
}

export const SaleTrace = lazyPiece(() => import('@/components/case/SaleTrace').then((m) => m.SaleTrace));
export const GeoTrace = lazyPiece(() => import('@/components/case/GeoTrace').then((m) => m.GeoTrace));
export const QuestionTrace = lazyPiece(() => import('@/components/case/QuestionTrace').then((m) => m.QuestionTrace));
export const ApplicationWalkthrough = lazyPiece(() => import('@/components/ApplicationWalkthrough').then((m) => m.ApplicationWalkthrough));
export const FullLengthViewer = lazyPiece(() => import('@/components/FullLengthViewer').then((m) => m.FullLengthViewer));
