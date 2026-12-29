// ==UserScript==
// @name         Turnout screens (reads the SAS Turnout page)
// @version      0.1
// @match        https://sas.em.vic.gov.au/*
// @grant        none
// ==/UserScript==
// Reads only what the Turnout view has already drawn. No login token, no SAS API calls.
// Keys: T show/hide, A all, 1 screen 1, 2 screen 2.
(() => {
'use strict';
const ACTIVE_MINUTES = 60;   // how long a job holds the screen
const feed = 'sas';
let only = localStorage.getItem('turnoutSide'), current = {state:'standby'}, lost = true, shown = '';
const host = document.createElement('div'); host.style.display = 'none';
const root = host.attachShadow({mode:'open'});
const style = document.createElement('style'); style.textContent = `*{box-sizing:border-box;margin:0;padding:0}
:host{all:initial;position:fixed;inset:0;z-index:2147483647;background:#05070a;overflow:hidden;display:block;font-family:Helvetica,Arial,sans-serif;color:#f4f6f8}
#stage{position:absolute;left:0;top:0;display:flex;gap:16px;transform-origin:0 0}
.screen{width:1080px;height:1920px;background:#0d1117;display:flex;flex-direction:column;overflow:hidden}
header{background:var(--c);padding:28px 36px}
header .row{display:flex;justify-content:space-between;align-items:center;gap:20px}
h1{font-size:96px;line-height:1}
.clock{font-size:64px;font-weight:700;font-variant-numeric:tabular-nums}
.meta{font-size:38px;margin-top:14px;font-weight:700}
.body{flex:1;min-height:0;display:flex;flex-direction:column;gap:18px;padding:22px}
.card{background:#171d26;border-radius:18px;padding:24px 28px}
.label{font-size:28px;font-weight:700;letter-spacing:3px;color:#9fb0c3;text-transform:uppercase;margin-bottom:8px}
.big{font-size:76px;font-weight:700;line-height:1.08}
.page{font-size:42px;line-height:1.3;overflow-wrap:anywhere}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.num{font-size:120px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.map{flex:1;min-height:420px;border:0;border-radius:18px;width:100%;background:#222b36}
.turn{background:#ffd400;color:#111;text-align:center;font-size:84px;font-weight:800;padding:22px;border-radius:18px}
.people{display:grid;grid-template-columns:1fr 1fr;gap:6px 28px;font-size:44px;font-weight:700}
.stats.three{grid-template-columns:1fr 1fr 1fr}
.people.many{grid-template-columns:1fr 1fr 1fr;font-size:32px}
.chips{display:flex;flex-wrap:wrap;gap:12px}
.chip{font-size:44px;font-weight:700;background:#2a3442;border-radius:12px;padding:8px 22px}
.safety{border:6px solid #ffd400;font-size:44px;font-weight:700;line-height:1.3}
.grow{flex:1;min-height:0;overflow:hidden}
.hist{border-left:12px solid var(--h);font-size:32px;line-height:1.3}
footer{font-size:24px;color:#9fb0c3;padding:10px 24px;display:flex;justify-content:space-between}
.lost header{background:#ffd400;color:#111}
.banner{background:#ffd400;color:#111;font-size:46px;font-weight:800;text-align:center;padding:18px}
#demo{position:fixed;right:12px;bottom:12px;display:flex;gap:8px}
#demo button{font:700 14px Helvetica,Arial,sans-serif;padding:10px 14px;border:0;border-radius:8px;cursor:pointer}
`;
const stage = document.createElement('div'); stage.id = 'stage'; root.append(style, stage); document.body.append(host);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const card = (label, ...kids) => { const c = el('div','card'); if (label) c.append(el('div','label',label)); c.append(...kids.filter(Boolean)); return c; };
const when = t => t ? new Date(t).toLocaleString('en-AU',{weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false}) : '—';
const colour = s => ({emergency:'#c8102e',nonEmergency:'#7b2a7d'}[s] || '#46505d');
const maps = {};                    // reuse iframes so the map does not reload on every update
function map(side, query){
  if (!query) return null;
  const k = side + query;
  if (!maps[k]) { const f = el('iframe','map'); f.src = 'https://maps.google.com/maps?z=16&output=embed&q=' + encodeURIComponent(query); maps[k] = f; }
  return maps[k];
}
const chips = list => { const d = el('div','chips'); (list && list.length ? list : ['None yet']).forEach(x => d.append(el('span','chip',x))); return d; };

function jobPanel(d, body){
  body.append(card(d.status ? d.status : 'Job', el('div','big',d.jobType || 'Unknown'), el('div','big',d.address || '')));
  const stats = el('div','stats');
  const t = el('div','num','0:00'); t.dataset.since = d.time;
  stats.append(card('Time since page', t), card('Members attending', el('div','num',d.counts ? d.counts[0] ?? '—' : (d.members||[]).length)));
  body.append(stats, card('Pager message', el('div','page',d.pageText || '')));
  const m = map('L', d.mapQuery); if (m) body.append(m);
}
function crewPanel(d, body){
  if (d.state === 'emergency') {
    if (d.counts) {
      const g = el('div','stats three');
      [['Attending',d.counts[0]],['Other',d.counts[1]],['Unavailable',d.counts[2]]].forEach(([l,n]) => g.append(card(l, el('div','num', n ?? '—'))));
      body.append(g, card('Pager message', el('div','page',d.pageText || ''))); return;
    }
    if (d.turn) body.append(el('div','turn', d.turn === 'left' ? '◀◀  TURN LEFT' : 'TURN RIGHT  ▶▶'));
    const s = el('div','stats');
    s.append(card('CFA fireground', el('div','big',d.channels?.cfa || '—')), card('FRV fireground', el('div','big',d.channels?.frv || '—')));
    const people = el('div','people'); (d.members||[]).forEach(n => people.append(el('div','',n)));
    if ((d.members||[]).length > 18) people.classList.add('many');
    const who = card(`Members attending (${(d.members||[]).length})`, people); who.classList.add('grow');
    const r = el('div','stats');
    r.append(card('CFA resources', chips(d.resources?.cfa)), card('FRV resources', chips(d.resources?.frv)));
    body.append(s, who, r);
    if (d.safetyNote) { const n = card('Safety note', el('div','',d.safetyNote)); n.classList.add('safety'); body.append(n); }
  } else {
    body.append(card('Pager message', el('div','page',d.pageText || '')));
    const m = map('R', d.mapQuery); if (m) body.append(m);
  }
}
function historyCard(h){
  const c = card(`${when(h.time)} · ${h.jobType || ''}`, el('div','',h.pageText || ''));
  c.classList.add('hist'); c.style.setProperty('--h', colour(h.state)); return c;
}

function screen(side, d, lost){
  const s = el('section','screen' + (lost ? ' lost' : ''));
  const idle = d.state === 'standby';
  s.style.setProperty('--c', colour(d.state));
  const h = el('header'), row = el('div','row'), clock = el('div','clock'); clock.dataset.clock = 1;
  row.append(el('h1','', idle ? 'STAND BY' : d.state === 'emergency' ? 'EMERGENCY' : 'NON-EMERGENCY'), clock);
  h.append(row); if (!idle) h.append(el('div','meta',`Event ${d.eventId || '—'}  ·  ${when(d.time)}`));
  s.append(h);
  if (lost) s.append(el('div','banner','FEED LOST: CHECK YOUR PAGER'));
  const body = el('div','body');
  if (!idle) (side === 'left' ? jobPanel : crewPanel)(d, body);
  else if (side === 'left') {
    const [last, ...older] = d.history || [];
    if (last) {
      body.append(card('Last page', el('div','big',last.jobType || ''), el('div','page',`${when(last.time)} · ${last.attending ?? 0} attended`), el('div','page',last.pageText || '')));
      const m = map('L', last.mapQuery); if (m) body.append(m);
    }
    else { const c = card('Last page', el('div','page','No recent jobs in the list.')); c.classList.add('grow'); body.append(c); }
    older.slice(0,2).forEach(x => body.append(historyCard(x)));
  } else {
    if (d.holdingUrl) { const f = el('iframe','map'); f.src = d.holdingUrl; body.append(f); }
    else { const c = card(d.holdingTitle || 'Notices', el('div','page', d.holdingText || 'No notices.')); c.classList.add('grow'); body.append(c); }
  }
  s.append(body);
  const f = el('footer'); f.append(el('span','', feed ? (lost ? 'Feed error' : 'Live feed') : 'DEMO DATA: NOT A REAL ALERT'), el('span','', 'Updated ' + new Date().toLocaleTimeString('en-AU',{hour12:false})));
  s.append(f); return s;
}

function fit(){
  const w = stage.scrollWidth || 1080, k = Math.min(innerWidth / w, innerHeight / 1920);
  stage.style.transform = `translate(${(innerWidth - w*k)/2}px,${(innerHeight - 1920*k)/2}px) scale(${k})`;
}
function tick(){
  const now = new Date();
  root.querySelectorAll('[data-clock]').forEach(e => e.textContent = now.toLocaleTimeString('en-AU',{hour12:false}));
  root.querySelectorAll('[data-since]').forEach(e => {
    const s = Math.max(0, Math.floor((now - new Date(e.dataset.since))/1000)), h = Math.floor(s/3600), m = Math.floor(s/60)%60;
    e.textContent = (h ? h + ':' + String(m).padStart(2,'0') : m) + ':' + String(s%60).padStart(2,'0');
  });
}

function render(){
  const sides = only === 'left' || only === 'right' ? [only] : ['left','right'];
  stage.replaceChildren(...sides.map(side => screen(side, current, lost)));
  fit(); tick();
}
const txt = (c, s) => c.querySelector(`[class*=${s}]`)?.textContent.trim() || '';
function address(text){
  // street number, name, type, suburb. No match means no map, rather than a guessed one.
  const m = text.match(/\b(\d+[A-Z]?(?:-\d+)? (?:[A-Z']+ ){1,4}?(?:RD|ST|AV|CR|CT|DR|GR|PL|WY|HWY|CL|BVD|TCE|PDE|LANE|LA|WAY)\b(?: [A-Z]+){1,3}?)(?= \/| M \d| SV[A-Z]+ \d|$)/);
  return m ? m[1] : '';
}
function parse(c){
  const kind = txt(c,'PagerEvent_alertType').toUpperCase(), stamp = txt(c,'PagerEvent_timeStamp').match(/(\d\d):(\d\d):(\d\d)\s+(\d\d)-(\d\d)-(\d{4})/);
  if (!stamp) return null;
  const [,H,M,S,d,mo,y] = stamp, pageText = txt(c,'PagerEvent_pagerTurnoutDetails'), addr = address(pageText);
  const counts = [...c.querySelectorAll('[class*=AttendanceCount_countLarge]')].map(x => { const n = x.textContent.replace(/\D/g,''); return n === '' ? null : +n; });
  return {state: /NON/.test(kind) ? 'nonEmergency' : /EMERGENCY/.test(kind) ? 'emergency' : 'admin',
    time: new Date(y, mo-1, d, H, M, S).toISOString(), jobType: txt(c,'PagerEvent_pagerGroup'), address: addr,
    mapQuery: addr && addr + ' VIC', eventId: pageText.match(/\bF\d{9}\b/)?.[0], pageText,
    counts: counts.length ? counts : null, attending: counts[0] ?? 0};
}
function read(){
  const list = document.querySelector('[class*=TurnoutView_pagerEvents__]');
  const all = list ? [...list.querySelectorAll('[class*=PagerEvent_pagerMessage__]')].map(parse).filter(Boolean) : [];
  if (!list || !navigator.onLine) { if (!lost) { lost = true; render(); } return; }
  all.sort((a,b) => b.time.localeCompare(a.time));
  const jobs = all.filter(x => x.state !== 'admin'), notice = all.find(x => x.state === 'admin');
  const live = jobs.find(x => Date.now() - new Date(x.time) < ACTIVE_MINUTES*60000);
  const next = live || {state:'standby', history:jobs, holdingTitle:'Latest notice', holdingText:notice?.pageText || 'No alerts in the SAS list.'};
  const key = JSON.stringify(next);
  if (key !== shown || lost) { shown = key; current = next; lost = false; render(); }
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key.toLowerCase() === 't') { host.style.display = host.style.display === 'none' ? 'block' : 'none'; fit(); }
  else if (['a','1','2'].includes(e.key.toLowerCase())) { only = {a:'both',1:'left',2:'right'}[e.key.toLowerCase()]; localStorage.setItem('turnoutSide', only); render(); }
});
addEventListener('resize', fit); setInterval(tick, 1000); setInterval(read, 2000); render(); read();
})();
