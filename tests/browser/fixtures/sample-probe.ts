import { expect, type Page } from '@playwright/test';

// Records which recorded WAV each started Web Audio source plays. data-sfx only names the cue (and its synth fallback),
// so tests that claim a recorded sound read the decoded file behind every buffer that actually started.
type Probe = { decoded: string[]; started: string[] };
export async function installSampleProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe: Probe = { decoded: [], started: [] };
    (window as unknown as { sampleProbe: Probe }).sampleProbe = probe;
    const urlOf = new WeakMap<ArrayBuffer, string>(), fileOf = new WeakMap<AudioBuffer, string>();
    const fetchOriginal = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const response = await fetchOriginal(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!/\.wav(\?|$)/.test(url)) return response;
      const read = response.arrayBuffer.bind(response);
      response.arrayBuffer = async () => { const bytes = await read(); urlOf.set(bytes, url); return bytes; };
      return response;
    };
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      decodeAudioData(bytes: ArrayBuffer, ok?: DecodeSuccessCallback | null, fail?: DecodeErrorCallback | null): Promise<AudioBuffer> {
        const url = urlOf.get(bytes);
        return super.decodeAudioData(bytes, ok, fail).then(buffer => { if (url) { fileOf.set(buffer, url); probe.decoded.push(url); } return buffer; });
      }
      createBufferSource(): AudioBufferSourceNode {
        const source = super.createBufferSource(), start = source.start.bind(source);
        source.start = (when?: number, offset?: number, duration?: number) => {
          const url = source.buffer && fileOf.get(source.buffer); if (url) probe.started.push(url);
          start(when, offset, duration);
        };
        return source;
      }
    };
  });
}
// A file name matches in dev (`world/step.wav`) and in the hashed build (`step-AbC12_-9.wav`).
const matches = (name: string) => (url: string) => new RegExp(`(^|/)${name}(-[\\w-]{8})?\\.wav$`).test(new URL(url, 'http://x').pathname);
const read = (page: Page) => page.evaluate(() => (window as unknown as { sampleProbe: Probe }).sampleProbe);
export const waitForSamples = (page: Page, names: readonly string[]) =>
  expect.poll(async () => { const { decoded } = await read(page); return names.filter(n => !decoded.some(matches(n))); }, { timeout: 15000 }).toEqual([]);
export const startedCount = async (page: Page, name: string) => (await read(page)).started.filter(matches(name)).length;
export const startedTotal = async (page: Page) => (await read(page)).started.length;
export const expectStarted = (page: Page, name: string, atLeast = 1) => expect.poll(() => startedCount(page, name)).toBeGreaterThanOrEqual(atLeast);
