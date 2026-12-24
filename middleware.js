// Tracking Hub A/B — файл керується трекером (Tracking Hub), не редагувати вручну.
// Розподіл відвідувачів між варіантами сторінок без редиректу; помилка — звичайна сторінка.
export const config = { matcher: ["/","/index.html"] };
const VERSION = 4;
const AB = /*TH:AB:BEGIN*/{"rev":4,"tests":{"index.html":{"id":"1cfbd35d","rev":2,"variants":[{"k":"a","f":"index.html","w":1},{"k":"b","f":"index-b.html","w":1},{"k":"c","f":"index-c.html","w":1},{"k":"d","f":"index-d.html","w":0}]}}}/*TH:AB:END*/;
const DAYS = 30;
const BOT = /bot|crawler|spider|crawling|headless|lighthouse|preview|facebookexternalhit|slurp|bingpreview|python-requests|curl\/|wget\//i;
const pass = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

function pageOf(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  p = p.replace(/^\/+/, '');
  if (p === '' ) return 'index.html';
  if (p.endsWith('/')) return p + 'index.html';
  if (!/\.html?$/i.test(p)) return p + '/index.html';
  return p;
}

function cookieOf(req, name) {
  const h = req.headers.get('cookie') || '';
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

function country(req) {
  const c = (req.headers.get('x-vercel-ip-country') || req.headers.get('cf-ipcountry') || '').slice(0, 2).toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : '';
}

function pool(vars, c) {
  const geo = vars.filter((v) => v.g && v.g.length && c && v.g.includes(c));
  return geo.length ? geo : vars.filter((v) => !(v.g && v.g.length));
}

function pick(vars) {
  const sum = vars.reduce((n, v) => n + v.w, 0);
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  let r = (a[0] % sum) + 1;
  for (const v of vars) { r -= v.w; if (r <= 0) return v; }
  return vars[0];
}

const toBin = (buf) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return s; };
const fromBin = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };

async function serve(req, file, mark, header, cookie) {
  const url = new URL(req.url);
  const res = await fetch(new URL('/' + file.split('/').map(encodeURIComponent).join('/'), url.origin), {
    headers: { 'x-th-ab-inner': '1', 'user-agent': req.headers.get('user-agent') || '' },
  });
  if (!res.ok) return pass();
  let html = toBin(await res.arrayBuffer());
  const cs = /<meta[^>]+charset\s*=\s*["']?([A-Za-z0-9_-]{2,30})/i.exec(html.slice(0, 4096));
  let metas = /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,199}$/.test(file) ? '<meta name="th-file" content="' + file + '">' : '';
  if (mark) metas += '<meta name="th-ab" content="' + mark + '">';
  if (metas) {
    const m = /<head\b[^>]*>/i.exec(html);
    html = m ? html.slice(0, m.index + m[0].length) + metas + html.slice(m.index + m[0].length) : metas + html;
  }
  const h = new Headers({
    'content-type': 'text/html; charset=' + (cs ? cs[1].toLowerCase() : 'utf-8'),
    'cache-control': 'private, no-cache, no-store, max-age=0',
    'cdn-cache-control': 'no-store',
    'vercel-cdn-cache-control': 'no-store',
    vary: 'Cookie',
    'x-th-ab': header,
    'x-th-ab-v': String(VERSION),
  });
  if (cookie) h.append('set-cookie', cookie);
  return new Response(req.method === 'HEAD' ? null : fromBin(html), { status: 200, headers: h });
}

async function route(req) {
  if (req.headers.get('x-th-ab-inner') || (req.method !== 'GET' && req.method !== 'HEAD')) return pass();
  const url = new URL(req.url);
  if (url.searchParams.has('th_p')) return pass();
  const path = pageOf(url.pathname);
  const test = path && Object.prototype.hasOwnProperty.call(AB.tests, path) ? AB.tests[path] : null;
  if (!test || !/^[a-z0-9]{8}$/.test(test.id)) return pass();
  const id = test.id;
  const all = {};
  const vars = [];
  for (const v of test.variants || []) {
    if (!/^[a-z]$/.test(v.k) || typeof v.f !== 'string') continue;
    const item = { k: v.k, f: v.f, w: Math.max(0, Math.min(100, v.w | 0)), g: Array.isArray(v.g) ? v.g : [] };
    all[item.k] = item;
    if (item.w > 0) vars.push(item);
  }
  if (!vars.length) return pass();
  const first = all.a || vars[0];
  const forced = (url.searchParams.get('th_ab') || '').toLowerCase();
  if (test.follow) {
    if (forced && all[forced]) return serve(req, all[forced].f, null, id + ':' + forced + ':follow-preview');
    const have = cookieOf(req, 'th_ab_' + id);
    if (have && all[have]) return serve(req, all[have].f, null, id + ':' + have + ':follow');
    return serve(req, path, null, id + ':-:follow');
  }
  if (forced && all[forced]) return serve(req, all[forced].f, id + ':' + forced + ':p', id + ':' + forced + ':preview');
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return serve(req, first.f, null, id + ':' + first.k + ':bot');
  const gp = (url.searchParams.get('th_ab_geo') || '').slice(0, 2).toUpperCase();
  if (/^[A-Z]{2}$/.test(gp)) {
    const pp = pool(vars, gp);
    const best = pp.reduce((b, v) => (!b || v.w > b.w ? v : b), null) || first;
    return serve(req, best.f, id + ':' + best.k + ':p', id + ':' + best.k + ':geo-preview:' + gp);
  }
  const c = country(req);
  const tag = c ? ':' + c : '';
  const pl = pool(vars, c);
  if (!pl.length) return serve(req, first.f, id + ':' + first.k, id + ':' + first.k + ':nogeo' + tag);
  const have = cookieOf(req, 'th_ab_' + id);
  const keep = pl.find((v) => v.k === have);
  if (keep) return serve(req, keep.f, id + ':' + keep.k, id + ':' + keep.k + ':sticky' + tag);
  const p = pick(pl);
  const cookie = 'th_ab_' + id + '=' + p.k + '; Max-Age=' + DAYS * 86400 + '; Path=/; SameSite=Lax' + (url.protocol === 'https:' ? '; Secure' : '');
  return serve(req, p.f, id + ':' + p.k, id + ':' + p.k + ':new' + tag, cookie);
}

export default async function middleware(req) {
  try {
    return await route(req);
  } catch {
    return pass();
  }
}
