import { unitDownFrame, unitDrawnIdleFrame, unitIdleFrame, unitSample, type UnitFrames } from './unit-frames';

export interface FrameImage {
  setFrame(frame: number): unknown;
  setTexture?(key: string, frame?: string | number): unknown;
  setAlpha(alpha: number): unknown;
  setVisible(visible: boolean): unknown;
}
// A drawn standing loop kept in its own optional atlas (W1c): `key` once `ready()`, frame 0 from the main atlas `main`.
export interface DrawnIdle { main: string; key: string; ready(): boolean }
// Only two instances of an already-loaded texture; no new atlas or render target.
export function unitFrameView(art: string, primary: FrameImage, next: FrameImage, alive: () => boolean, align: () => void, drawn?: DrawnIdle): UnitFrames {
  let looped: number | undefined;
  // True while the primary shows a frame of the separate idle atlas; every other frame lives in the main atlas.
  let onIdleAtlas = false;
  const main = (frame: number) => {
    if (onIdleAtlas && drawn) { primary.setTexture?.(drawn.main, frame); onIdleAtlas = false; } else primary.setFrame(frame);
  };
  const drawnLoop = drawn && unitDrawnIdleFrame(art, 0) !== undefined;
  return {
    show: (pose, phase, progress, clip, duration) => {
      const sample = unitSample(pose, phase, progress, clip, art, duration);
      if (!sample) return false;
      looped = undefined;
      main(sample.from); primary.setAlpha(1 - sample.mix);
      next.setFrame(sample.to); next.setAlpha(sample.mix); next.setVisible(sample.mix > 0);
      align(); return true;
    },
    idle: elapsed => {
      if (!alive()) return;
      if (drawnLoop) {
        if (!drawn!.ready()) return;
        const frame = unitDrawnIdleFrame(art, elapsed)!;
        if (frame === looped) return;
        looped = frame;
        if (frame === 0) main(0); else { primary.setTexture?.(drawn!.key, String(frame)); onIdleAtlas = true; }
        primary.setAlpha(1); next.setAlpha(0); next.setVisible(false);
        return;
      }
      const frame = unitIdleFrame(art, elapsed);
      if (frame === undefined || frame === looped) return;
      looped = frame; primary.setFrame(frame); primary.setAlpha(1); next.setAlpha(0); next.setVisible(false);
    },
    reset: () => {
      looped = undefined;
      main(alive() ? 0 : unitDownFrame(art)); primary.setAlpha(1);
      next.setAlpha(0); next.setVisible(false);
    },
  };
}
