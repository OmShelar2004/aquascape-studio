'use client';
import dynamic from 'next/dynamic';
import { Component, type ComponentProps, type ReactNode } from 'react';

const Canvas = dynamic(() => import('./tank-canvas').then((m) => m.TankCanvas), {
  ssr: false,
  loading: () => (
    <p role="status" className="grid h-full place-items-center text-sm text-lichen">
      Filling the tank…
    </p>
  ),
});

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid h-full place-items-center p-8 text-center">
        <p className="max-w-sm text-sm text-lichen">
          The 3D view couldn’t start. Turn on hardware acceleration (WebGL) in your browser
          settings, then reload this page. Your design is not affected.
        </p>
      </div>
    );
  }
}

export function LazyTankCanvas(props: ComponentProps<typeof Canvas>) {
  return (
    <CanvasBoundary>
      <Canvas {...props} />
    </CanvasBoundary>
  );
}
