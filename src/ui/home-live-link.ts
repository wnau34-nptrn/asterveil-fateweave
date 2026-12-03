import { LIVE, parseServerMessage, PING, type ClientMessage, type LiveRefusal, type ServerMessage } from '../core/world/home-live';

// PET-HOME H5 (docs/design/PET_HOME_PLAN_TH.md §H5): one device's connection to a home's live room. It opens the socket
// (`ServerClient.openHomeRoom`), checks every room message (`parseServerMessage`), keeps the connection alive, and on a
// dropped connection tries again (the room keeps the person for `LIVE.awayMs`, so a quick return takes the same id).
// A refusal (room full, not friends, live rooms off …) ends it with the reason. Leaving the home closes with 1000, which
// the room takes as a goodbye.
export type LiveStatus = { kind: 'connecting' | 'live' | 'reconnecting' } | { kind: 'off'; reason: LiveRefusal | 'network' };
const RETRY_MS = [600, 1500, 3000, 5000];

export class HomeLiveLink {
  private ws: WebSocket | undefined; private stopped = false; private tries = 0; private retry = 0; private ping = 0; private refused: LiveRefusal | undefined;
  constructor(private readonly open: () => WebSocket | undefined, private readonly heroes: () => readonly string[], private readonly kinds: readonly string[],
    private readonly onMessage: (m: ServerMessage) => void, private readonly onStatus: (s: LiveStatus) => void) {}

  start(): void { this.stopped = false; this.connect(); }
  stop(): void {
    this.stopped = true; window.clearTimeout(this.retry); window.clearInterval(this.ping);
    const ws = this.ws; this.ws = undefined; if (ws) { ws.onclose = null; ws.onmessage = null; ws.onerror = null; try { ws.close(1000, 'bye'); } catch { /* closed */ } }
  }
  get connected(): boolean { return this.ws?.readyState === 1; }
  send(m: ClientMessage): void { if (this.ws?.readyState === 1) try { this.ws.send(JSON.stringify(m)); } catch { /* closing */ } }

  private connect(): void {
    if (this.stopped) return;
    this.onStatus({ kind: this.tries ? 'reconnecting' : 'connecting' });
    const ws = this.open(); if (!ws) { this.onStatus({ kind: 'off', reason: 'network' }); return; }
    this.ws = ws; this.refused = undefined; let opened = false;
    ws.onopen = () => { opened = true; };
    ws.onmessage = e => {
      if (typeof e.data !== 'string') return;
      const m = parseServerMessage(e.data, this.heroes(), this.kinds); if (!m) return;
      if (m.t === 'refused') { this.refused = m.reason; return; }
      if (m.t === 'snapshot') {
        this.tries = 0; this.onStatus({ kind: 'live' });
        window.clearInterval(this.ping); this.ping = window.setInterval(() => { if (ws.readyState === 1) ws.send(PING); }, LIVE.pingEveryMs);
      }
      this.onMessage(m);
    };
    ws.onclose = e => {
      window.clearInterval(this.ping); if (this.ws !== ws) return; this.ws = undefined;
      if (this.stopped) return;
      // A refusal (sent before the close, or a 4xxx code) ends the room for this visit; anything else retries.
      const reason = this.refused ?? (e.code >= 4000 && e.code < 5000 ? (e.reason as LiveRefusal) || 'closed' : undefined);
      if (reason) { this.onStatus({ kind: 'off', reason }); return; }
      if (this.tries >= RETRY_MS.length) { this.onStatus({ kind: 'off', reason: 'network' }); return; }
      this.onStatus({ kind: 'reconnecting' });
      this.retry = window.setTimeout(() => this.connect(), RETRY_MS[this.tries++]! * (opened ? 1 : 1.5));
    };
    ws.onerror = () => { /* onclose follows */ };
  }
}
