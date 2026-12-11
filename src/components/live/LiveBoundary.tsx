'use client';

import { Component, type ReactNode } from 'react';

/**
 * If code cannot load (for example on a dropped connection), what was there stays: a demo's
 * screenshot, or the `fallback` given.
 */
export class LiveBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
