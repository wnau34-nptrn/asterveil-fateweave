import type { AdminOverview, ChatAdmin, FeedbackRow, ServerClient, TelemetryRow, WorldBossStatus } from '../platform/server-client';
import { alerts, dailyActivity, errorTotals, hardestBattles, type Alert, type DayActivity } from './gm-data';

// GM dashboard page (owner 2026-12-05). Reads the admin routes with this browser's own game account; every read is audited
// on the server. Only the overview is required; each other block shows its own "อ่านไม่ได้" when its read fails.

const DAYS = 14;
const AUTO_MS = 120_000;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const num = (n: number) => n.toLocaleString('th-TH');
const time = (at: number) => new Date(at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', dateStyle: 'short', timeStyle: 'short' });
const shortDay = (day: string) => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;
const shortId = (id: string) => id.length > 10 ? `${id.slice(0, 8)}…` : id;

const categoryText: Record<string, string> = { bug: 'บั๊ก', balance: 'สมดุลเกม', idea: 'ไอเดีย', other: 'อื่น ๆ' };
const placeText: Record<string, string> = { title: 'หน้าแรก', commander: 'สร้างผู้บัญชาการ', lobby: 'ค่าย', world: 'แผนที่', battle: 'การต่อสู้', account: 'บัญชี', unknown: 'ไม่ระบุ' };
const errorText: Record<string, string> = { js_error: 'สคริปต์ผิดพลาด', promise_error: 'งานเบื้องหลังผิดพลาด', network: 'เครือข่าย', server: 'เซิร์ฟเวอร์ตอบผิดพลาด',
  content_version: 'เวอร์ชันเนื้อหาไม่ตรง', other_device: 'เล่นซ้อนจากอีกเครื่อง', deleting: 'บัญชีรอลบ', unauthorized: 'ยืนยันตัวตนไม่ผ่าน' };
const bossText: Record<string, string> = { warden: 'ผู้คุมรอยแยก', kragmor: 'คราก์มอร์', valdrakk: 'วัลดรัค', morvane: 'มอร์เวน' };
const auditText: Record<string, string> = { overview_read: 'เปิดแดชบอร์ด', feedback_read: 'อ่านข้อเสนอแนะ', telemetry_read: 'อ่านสถิติ', verify: 'ตรวจเซฟย้อนหลัง',
  chat_read: 'อ่านรายการแชท', chat_hide: 'ซ่อนข้อความแชท', chat_unhide: 'คืนข้อความแชท', chat_mute: 'ปิดเสียงผู้เล่น' };
const levelIcon: Record<Alert['level'], string> = { good: '✓', warning: '!', critical: '✕' };
const levelText: Record<Alert['level'], string> = { good: 'ปกติ', warning: 'ควรตรวจ', critical: 'วิกฤต' };

interface State {
  overview: AdminOverview | null; latencyMs: number; telemetry: TelemetryRow[] | null; feedback: FeedbackRow[] | null; feedbackDone: boolean;
  chat: ChatAdmin | null; boss: WorldBossStatus | null; pageBuild: string; loadedAt: number; filter: string; busy: boolean; denied: string | null; accountId: string;
}

export class GmDashboard {
  private state: State = { overview: null, latencyMs: 0, telemetry: null, feedback: null, feedbackDone: false, chat: null, boss: null,
    pageBuild: '', loadedAt: 0, filter: 'all', busy: false, denied: null, accountId: '' };
  private timer: number | undefined;
  constructor(private readonly root: HTMLElement, private readonly client: ServerClient | undefined, private readonly pageContent: string,
    private readonly now: () => number = () => Date.now()) {
    root.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-gm]'); if (b) void this.act(b); });
    root.addEventListener('change', e => { const t = e.target as HTMLInputElement; if (t.id === 'gm-auto') this.auto(t.checked); });
  }

  async load(): Promise<void> {
    if (!this.client) { this.state.denied = 'no_server'; this.draw(); return; }
    this.state.busy = true; this.draw();
    const started = performance.now();
    const overview = await this.client.adminOverview();
    this.state.latencyMs = performance.now() - started;
    if (overview.kind !== 'ok') {
      this.state.overview = null;
      this.state.denied = overview.kind === 'refused' && overview.error === 'forbidden' ? 'forbidden' : overview.kind === 'failed' && overview.reason === 'unauthorized' ? 'no_account' : 'down';
      // Not an admin: show this browser's account id, which the owner adds to D1 `admins`.
      if (this.state.denied === 'forbidden') { const me = await this.client.account(); this.state.accountId = me.kind === 'ok' ? me.value.accountId : ''; }
    } else {
      this.state.denied = null; this.state.overview = overview.value;
      const [tel, fb, chat, boss, build] = await Promise.all([this.client.adminTelemetry(DAYS), this.client.adminFeedback(), this.client.chatAdmin(),
        this.client.worldBoss().catch(() => null), fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' }).then(r => r.ok ? r.json() as Promise<{ build?: string }> : {}).catch(() => ({}))]);
      this.state.telemetry = tel.kind === 'ok' ? tel.value : null;
      this.state.feedback = fb.kind === 'ok' ? fb.value : null; this.state.feedbackDone = fb.kind === 'ok' && fb.value.length < 30;
      this.state.chat = chat.kind === 'ok' ? chat.value : null; this.state.boss = boss;
      this.state.pageBuild = (build as { build?: string }).build ?? '';
    }
    this.state.loadedAt = this.now(); this.state.busy = false; this.draw();
  }

  private auto(on: boolean): void {
    if (this.timer !== undefined) { clearInterval(this.timer); this.timer = undefined; }
    if (on) this.timer = window.setInterval(() => { if (document.visibilityState === 'visible' && !this.state.busy) void this.load(); }, AUTO_MS);
  }

  private async act(b: HTMLElement): Promise<void> {
    const c = this.client; if (!c) return;
    const act = b.dataset.gm;
    if (act === 'refresh') return this.load();
    if (act === 'filter') { this.state.filter = b.dataset.cat ?? 'all'; this.draw(); return; }
    if (act === 'more' && this.state.feedback?.length) {
      const out = await c.adminFeedback(this.state.feedback.at(-1)!.id);
      if (out.kind === 'ok') { this.state.feedback = [...this.state.feedback, ...out.value]; this.state.feedbackDone = out.value.length < 30; }
      this.draw(); return;
    }
    if (act === 'hide' || act === 'mute') {
      const id = Number(b.dataset.id);
      const done = act === 'hide' ? await c.chatHide(id, b.dataset.hidden === 'true') : await c.chatMute(b.dataset.account ?? '', Number(b.dataset.minutes));
      if (done.kind === 'ok') { const chat = await c.chatAdmin(); this.state.chat = chat.kind === 'ok' ? chat.value : this.state.chat; }
      this.draw(); return;
    }
  }

  draw(): void {
    const s = this.state, now = this.now();
    const head = `<header class="gm-head"><div><h1>แดชบอร์ด GM</h1><p>Asterveil · Fateweave — สถานะผู้เล่น เซิร์ฟเวอร์ และเสียงจากผู้เล่น</p></div>
      <div class="gm-head-tools"><span class="gm-updated" aria-live="polite">${s.busy ? 'กำลังโหลด…' : s.loadedAt ? `อัปเดต ${time(s.loadedAt)}` : ''}</span>
      <label class="gm-auto"><input type="checkbox" id="gm-auto"${this.timer !== undefined ? ' checked' : ''}> รีเฟรชทุก 2 นาที</label>
      <button type="button" class="gm-button" data-gm="refresh"${s.busy ? ' disabled' : ''}>รีเฟรช</button></div></header>`;
    if (s.denied) { this.root.innerHTML = head + this.deniedView(s.denied); return; }
    if (!s.overview) { this.root.innerHTML = `${head}<p class="gm-note">กำลังโหลด…</p>`; return; }
    const days = s.telemetry ? dailyActivity(s.telemetry, now, DAYS) : [];
    const list = alerts({ reachable: true, latencyMs: s.latencyMs, overview: s.overview, days, chat: s.chat, boss: s.boss, pageContent: this.pageContent, now });
    this.root.innerHTML = head
      + `<section class="gm-alerts" aria-label="เรื่องที่ควรตรวจ"><ul>${list.map(a => `<li class="gm-alert" data-level="${a.level}"><i aria-hidden="true">${levelIcon[a.level]}</i><b>${levelText[a.level]}</b> ${esc(a.text)}</li>`).join('')}</ul></section>`
      + `<div class="gm-grid">${this.serverCard(s.overview)}${this.playersCard(s.overview, days)}</div>`
      + this.activityCard(days)
      + `<div class="gm-grid">${this.errorsCard()}${this.battlesCard()}</div>`
      + this.feedbackCard(s.overview)
      + `<div class="gm-grid">${this.chatCard()}${this.auditCard(s.overview)}</div>`;
  }

  private deniedView(why: string): string {
    const id = this.state.accountId;
    const account = why === 'forbidden' ? `${id ? `<p>รหัสบัญชีของเบราว์เซอร์นี้: <code>${esc(id)}</code></p>` : ''}<p>ให้เจ้าของเกมเพิ่มบัญชีนี้เป็นผู้ดูแลด้วยคำสั่ง <code>wrangler d1 execute</code> ตามคู่มือ <code>docs/design/GM_DASHBOARD_TH.md</code> แล้วกดรีเฟรช</p>` : '';
    const text: Record<string, string> = {
      no_server: 'หน้านี้ยังไม่ได้ตั้งที่อยู่เซิร์ฟเวอร์ เปิดเกมในเบราว์เซอร์นี้แบบออนไลน์ก่อน (หรือเปิด <code>gm.html?server=&lt;ที่อยู่ API&gt;</code>)',
      no_account: 'เบราว์เซอร์นี้ยังไม่มีบัญชีเกม เปิดเกมแบบออนไลน์และเข้าเล่นด้วยบัญชีผู้ดูแลก่อน แล้วกลับมาที่หน้านี้',
      forbidden: 'บัญชีเกมในเบราว์เซอร์นี้ไม่ใช่ผู้ดูแล',
      down: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองรีเฟรชอีกครั้ง',
    };
    return `<section class="gm-card gm-denied" role="alert"><h2>${why === 'down' ? '✕ เซิร์ฟเวอร์ไม่ตอบ' : 'เปิดแดชบอร์ดไม่ได้'}</h2><p>${text[why] ?? text.down}</p>${account}</section>`;
  }

  private serverCard(o: AdminOverview): string {
    const s = this.state, slow = s.latencyMs > 2000;
    const level = slow ? 'warning' : 'good';
    const sw = (on: boolean, label: string, detail = '') => `<li data-on="${on}"><i aria-hidden="true">${on ? '●' : '○'}</i>${label}<small>${on ? 'เปิด' : 'ปิด'}${detail}</small></li>`;
    const match = !o.server.contentVersion || o.server.contentVersion === this.pageContent;
    const bars = s.boss?.bars ?? [];
    return `<section class="gm-card" aria-labelledby="gm-server"><h2 id="gm-server">สถานะเซิร์ฟเวอร์</h2>
      <p class="gm-status" data-level="${level}"><i aria-hidden="true">${levelIcon[level]}</i><b>${slow ? 'ออนไลน์ · ตอบช้า' : 'ออนไลน์'}</b></p>
      <dl class="gm-facts"><div><dt>เวลาตอบ API</dt><dd>${Math.round(s.latencyMs)} ms</dd></div><div><dt>ฐานข้อมูล</dt><dd>${o.dbMs} ms</dd></div>
      <div><dt>เวอร์ชันเนื้อหา (เซิร์ฟเวอร์)</dt><dd><code>${esc(o.server.contentVersion || '—')}</code></dd></div>
      <div><dt>เวอร์ชันเนื้อหา (หน้าเว็บ)</dt><dd><code>${esc(this.pageContent || '—')}</code> ${match ? '✓ ตรงกัน' : '✕ ไม่ตรง'}</dd></div>
      <div><dt>บิลด์หน้าเว็บ</dt><dd><code>${esc(s.pageBuild || '—')}</code></dd></div>
      ${o.server.previousUntil && o.server.previousUntil > this.now() ? `<div><dt>ช่วงผ่อนผันถึง</dt><dd>${time(o.server.previousUntil)}</dd></div>` : ''}</dl>
      <h3>ระบบ</h3><ul class="gm-switches">${sw(o.server.chat !== 'off' && o.server.chat !== 'closed', 'แชท', o.server.chat === 'linked' ? ' · เฉพาะบัญชีผูก Google' : o.server.chat === 'closed' ? ' · ไม่มีเซิร์ฟเวอร์แชท' : '')}
      ${sw(o.server.friends, 'เพื่อนและแชทส่วนตัว')}${sw(o.server.worldBoss, 'บอสโลก')}${sw(o.server.google, 'เข้าสู่ระบบด้วย Google')}${sw(o.server.legacyImport, 'นำเข้าเซฟเก่า')}</ul>
      <h3>บอสโลก ${s.boss ? `· สัปดาห์ ${s.boss.week}` : ''}</h3>${bars.length ? `<ul class="gm-bars">${bars.map(b => { const pct = b.hp ? Math.round(b.left / b.hp * 100) : 0;
        return `<li><span>${esc(bossText[b.boss] ?? b.boss)}</span><span class="gm-meter" role="img" aria-label="เลือดเหลือ ${pct}%"><i style="width:${pct}%"></i></span><small>${pct}% · ${num(b.accounts)} คน · ${num(b.attempts)} ครั้ง</small></li>`; }).join('')}</ul>`
        : `<p class="gm-note">${s.boss ? 'สัปดาห์นี้ยังไม่มีบอส' : 'อ่านสถานะบอสโลกไม่ได้'}</p>`}</section>`;
  }

  private playersCard(o: AdminOverview, days: readonly DayActivity[]): string {
    const p = o.players, today = days.at(-1);
    const tile = (value: number | string, label: string, note = '') => `<div class="gm-tile"><b>${typeof value === 'number' ? num(value) : value}</b><span>${label}</span>${note ? `<small>${note}</small>` : ''}</div>`;
    return `<section class="gm-card" aria-labelledby="gm-players"><h2 id="gm-players">ผู้เล่น</h2><div class="gm-tiles">
      ${tile(p.total, 'บัญชีทั้งหมด')}${tile(today?.sessions ?? 0, 'เข้าเกมวันนี้', 'ครั้ง (ไม่ใช่จำนวนคน)')}
      ${tile(p.active2d, 'ใช้งานใน 2 วัน', 'โดยประมาณ')}${tile(p.active7d, 'ใช้งานใน 7 วัน', 'โดยประมาณ')}
      ${tile(p.new1d, 'บัญชีใหม่ 24 ชม.')}${tile(p.new7d, 'บัญชีใหม่ 7 วัน')}</div>
      <dl class="gm-facts"><div><dt>ผูก Google แล้ว</dt><dd>${num(p.byStatus.linked)}</dd></div><div><dt>บัญชีผู้เยี่ยมชม</dt><dd>${num(p.byStatus.guest)}</dd></div>
      <div><dt>รอลบ</dt><dd>${num(p.byStatus.deleting)}</dd></div><div><dt>ถูกระงับ</dt><dd>${num(p.byStatus.suspended)}</dd></div><div><dt>ผู้ดูแล</dt><dd>${num(p.admins)}</dd></div></dl>
      <p class="gm-note">“ใช้งาน” นับจากการต่ออายุรหัสเครื่อง (ประมาณวันละครั้งต่อเครื่องที่เปิดเกม) จึงเป็นค่าประมาณ</p></section>`;
  }

  // Sessions per day: one series, a bar per day (hover/focus shows the day's numbers); the table below is the same data.
  private activityCard(days: readonly DayActivity[]): string {
    if (!this.state.telemetry) return '<section class="gm-card"><h2>กิจกรรม 14 วัน</h2><p class="gm-note">อ่านสถิติไม่ได้</p></section>';
    const max = Math.max(1, ...days.map(d => d.sessions));
    const tip = (d: DayActivity) => `${shortDay(d.day)} · เข้าเกม ${num(d.sessions)} · ออกสำรวจ ${num(d.runStarts)} · ชนะ ${num(d.battlesWon)} แพ้ ${num(d.battlesLost)}`;
    const bars = days.map(d => `<li tabindex="0" aria-label="${tip(d)}"><span class="gm-bar" style="height:${Math.max(2, d.sessions / max * 100)}%"></span><span class="gm-tip" role="tooltip">${tip(d)}</span><small>${shortDay(d.day)}</small></li>`).join('');
    const row = (d: DayActivity) => `<tr><th scope="row">${shortDay(d.day)}</th><td>${num(d.sessions)}</td><td>${num(d.commanders)}</td><td>${num(d.runStarts)}</td><td>${num(d.runsComplete)}</td><td>${num(d.runsWiped)}</td><td>${num(d.runsWithdrawn)}</td><td>${num(d.battlesWon)}</td><td>${num(d.battlesLost)}</td><td>${num(d.gacha)}</td><td>${num(d.errors)}</td></tr>`;
    return `<section class="gm-card" aria-labelledby="gm-activity"><h2 id="gm-activity">การเข้าเกมรายวัน · 14 วัน</h2>
      <p class="gm-note">วันนี้ ${num(days.at(-1)?.sessions ?? 0)} · เฉลี่ย ${num(Math.round(days.reduce((t, d) => t + d.sessions, 0) / Math.max(1, days.length)))} · สูงสุด ${num(max)} ครั้งต่อวัน (นับครั้งที่เข้าเกม ไม่ใช่จำนวนคน)</p>
      <ol class="gm-chart" aria-label="จำนวนครั้งที่เข้าเกมต่อวัน สูงสุด ${num(max)}">${bars}</ol>
      <details class="gm-table-wrap"><summary>ดูเป็นตาราง (ทุกกิจกรรม)</summary><div class="gm-scroll"><table><thead><tr><th scope="col">วัน</th><th scope="col">เข้าเกม</th><th scope="col">ผู้เล่นใหม่</th><th scope="col">ออกสำรวจ</th><th scope="col">สำเร็จ</th><th scope="col">ล้ม</th><th scope="col">ถอนตัว</th><th scope="col">ชนะ</th><th scope="col">แพ้</th><th scope="col">กาชา</th><th scope="col">ข้อผิดพลาด</th></tr></thead>
      <tbody>${[...days].reverse().map(row).join('')}</tbody></table></div></details></section>`;
  }

  private errorsCard(): string {
    if (!this.state.telemetry) return '<section class="gm-card"><h2>ข้อผิดพลาดจากอุปกรณ์</h2><p class="gm-note">อ่านไม่ได้</p></section>';
    const rows = errorTotals(this.state.telemetry, this.now());
    return `<section class="gm-card" aria-labelledby="gm-errors"><h2 id="gm-errors">ข้อผิดพลาดจากอุปกรณ์ · 14 วัน</h2>${rows.length ? `<table><thead><tr><th scope="col">ชนิด</th><th scope="col">หน้าจอ</th><th scope="col">วันนี้</th><th scope="col">14 วัน</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${esc(errorText[r.code] ?? r.code)}</td><td>${esc(placeText[r.place] ?? r.place)}</td><td>${num(r.today)}</td><td>${num(r.total)}</td></tr>`).join('')}</tbody></table>` : '<p class="gm-note">ไม่มีรายงานข้อผิดพลาด</p>'}</section>`;
  }

  private battlesCard(): string {
    if (!this.state.telemetry) return '';
    const rows = hardestBattles(this.state.telemetry);
    return `<section class="gm-card" aria-labelledby="gm-battles"><h2 id="gm-battles">การต่อสู้ที่แพ้บ่อย · 14 วัน</h2>${rows.length ? `<table><thead><tr><th scope="col">การต่อสู้</th><th scope="col">แพ้</th><th scope="col">ชนะ</th><th scope="col">อัตราแพ้</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><code>${esc(r.encounter)}</code></td><td>${num(r.lost)}</td><td>${num(r.won)}</td><td>${Math.round(r.lost / (r.lost + r.won) * 100)}%</td></tr>`).join('')}</tbody></table>` : '<p class="gm-note">ยังไม่มีการต่อสู้ที่แพ้</p>'}
      <p class="gm-note">ใช้ดูจุดที่อาจยากเกินไป ประกอบกับข้อเสนอแนะหมวดสมดุลเกม</p></section>`;
  }

  private feedbackCard(o: AdminOverview): string {
    const s = this.state, rows = s.feedback;
    const chip = (cat: string, label: string, n?: number) => `<button type="button" class="gm-chip" data-gm="filter" data-cat="${cat}" aria-pressed="${s.filter === cat}">${label}${n !== undefined ? ` <small>${num(n)}</small>` : ''}</button>`;
    const shown = rows?.filter(r => s.filter === 'all' || r.category === s.filter) ?? [];
    return `<section class="gm-card" aria-labelledby="gm-feedback"><h2 id="gm-feedback">ข้อเสนอแนะจากผู้เล่น</h2>
      <p class="gm-note">ทั้งหมด ${num(o.feedback.total)} เรื่อง · ตัวเลขข้างหมวดคือ 7 วันล่าสุด</p>
      <div class="gm-chips" role="group" aria-label="กรองตามหมวด">${chip('all', 'ทั้งหมด')}${Object.keys(categoryText).map(c => chip(c, categoryText[c]!, o.feedback.last7d[c] ?? 0)).join('')}</div>
      ${!rows ? '<p class="gm-note">อ่านข้อเสนอแนะไม่ได้</p>' : shown.length ? `<ol class="gm-feedback">${shown.map(r => `<li data-cat="${esc(r.category)}">
        <header><b class="gm-tag">${esc(categoryText[r.category] ?? r.category)}</b><span>${esc(placeText[r.place] ?? r.place)}</span><time>${time(r.at)}</time></header>
        <p>${esc(r.text)}</p><footer>บัญชี <code title="${esc(r.accountId)}">${esc(shortId(r.accountId))}</code> · เนื้อหา <code>${esc(r.contentVersion)}</code> · #${r.id}</footer></li>`).join('')}</ol>`
        : '<p class="gm-note">ยังไม่มีข้อเสนอแนะในหมวดนี้ (ที่โหลดมา)</p>'}
      ${rows && !s.feedbackDone ? '<button type="button" class="gm-button" data-gm="more">โหลดเพิ่ม</button>' : ''}</section>`;
  }

  private chatCard(): string {
    const c = this.state.chat;
    if (!c) return '<section class="gm-card"><h2>แชทที่ถูกรายงาน</h2><p class="gm-note">อ่านรายการแชทไม่ได้ (แชทอาจปิดอยู่)</p></section>';
    const rows = [...c.rows].sort((a, b) => Number(!!a.hidden) - Number(!!b.hidden) || b.reports - a.reports);
    return `<section class="gm-card" aria-labelledby="gm-chat"><h2 id="gm-chat">แชทที่ถูกรายงาน</h2>${rows.length ? `<ol class="gm-feedback">${rows.map(r => `<li data-hidden="${!!r.hidden}">
      <header><b class="gm-tag">${r.reports} รายงาน</b><span>${esc(r.handle)}${r.channel === 'dm' ? ' · แชทส่วนตัว' : ''}</span><time>${time(r.at)}</time></header>
      <p>${esc(r.text)}</p><footer>${esc(r.reasons.join(', '))}${r.hidden ? ' · ซ่อนแล้ว' : ''}</footer>
      <div class="gm-actions"><button type="button" class="gm-button" data-gm="hide" data-id="${r.id}" data-hidden="${!r.hidden}">${r.hidden ? 'คืนข้อความ' : 'ซ่อนข้อความ'}</button>
      <button type="button" class="gm-button" data-gm="mute" data-account="${esc(r.account)}" data-minutes="60">ปิดเสียง 1 ชม.</button>
      <button type="button" class="gm-button" data-gm="mute" data-account="${esc(r.account)}" data-minutes="1440">ปิดเสียง 1 วัน</button></div></li>`).join('')}</ol>` : '<p class="gm-note">ไม่มีข้อความที่ถูกรายงาน</p>'}
      ${c.mutes.length ? `<p class="gm-note">ปิดเสียงอยู่ ${c.mutes.length} บัญชี</p>` : ''}</section>`;
  }

  private auditCard(o: AdminOverview): string {
    return `<section class="gm-card" aria-labelledby="gm-audit"><h2 id="gm-audit">การกระทำของผู้ดูแลล่าสุด</h2>${o.audit.length ? `<ol class="gm-audit">${o.audit.map(a =>
      `<li><time>${time(a.at)}</time><b>${esc(auditText[a.action] ?? a.action)}</b><small>${esc(a.target)} · ${esc(a.result)}</small></li>`).join('')}</ol>` : '<p class="gm-note">ยังไม่มี</p>'}</section>`;
  }
}
