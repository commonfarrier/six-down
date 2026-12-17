#!/usr/bin/env node
// Six Down local-network server.
// Serves the game to every device on the same Wi-Fi and relays messages
// between the players at a table. The host's browser runs the game itself;
// this server only seats players and passes their messages along.
//
//   node server.js            (port 8080)
//   node server.js 3000       (another port)
//
// No dependencies: Node's built-in modules only.

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const ROOT = __dirname;
const SEATS = 4;
const IDLE_MS = 30 * 60 * 1000; // a table nobody is connected to closes after 30 minutes
const QUIET_MS = 9000; // a host silent this long may be replaced by another player at the table

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.md': 'text/plain; charset=utf-8',
};

/** @type {Map<string, {code:string, seats:(null|{name:string,token:string,conn:any,last?:number})[], host:number, ep:number, started:boolean, touched:number, r?:number, over?:boolean}>} */
const rooms = new Map();

// Tournaments: small keyed records everyone in one can read, saved to disk so they outlast a restart.
// The first device to write a key owns it, so only the organiser can change the rules and game list,
// and only a player can change their own entry and results.
const KV_FILE = path.join(ROOT, '.tournaments.json');
let kv = {};
try { kv = JSON.parse(fs.readFileSync(KV_FILE, 'utf8')); } catch {}
let kvTimer = null;
const kvSave = () => { clearTimeout(kvTimer); kvTimer = setTimeout(() => fs.writeFile(KV_FILE, JSON.stringify(kv), () => {}), 400); };
const KV_NS = /^[A-Z0-9]{5}$/, KV_KEY = /^[a-z](\/[A-Za-z0-9]{1,24}){1,2}$|^def$/;

function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal) out.push(`http://${a.address}:${PORT}/`);
    }
  }
  // home Wi-Fi addresses first; 172.x is often a virtual network phones can't reach
  const rank = u => (u.includes('//192.168.') ? 0 : u.includes('//10.') ? 1 : 2);
  return out.sort((a, b) => rank(a) - rank(b));
}

function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += A[crypto.randomInt(A.length)];
    if (!rooms.has(c)) return c;
  }
}

// a player's friend code: friends' phones spot it in the tables list
const cleanFc = c => (/^[A-Z0-9]{6}$/.test(String(c || '')) ? String(c) : '');
const friendsAt = r => Object.fromEntries(r.seats.filter(s => s && s.fc).map(s => [s.fc, s.name]));

const cleanName = n => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 12);

function lobby(room) {
  return {
    t: 'lobby',
    code: room.code,
    started: room.started,
    hs: room.host,
    ep: room.ep,
    seats: room.seats.map(s => (s ? { name: s.name, online: !!s.conn } : null)),
  };
}

function push(seat, msg) {
  if (seat && seat.conn) seat.conn.write(`data: ${JSON.stringify(msg)}\n\n`);
}

function broadcast(room, msg, exceptSeat = -1) {
  room.seats.forEach((s, i) => { if (i !== exceptSeat) push(s, msg); });
}

function findSeat(room, token) {
  return room ? room.seats.findIndex(s => s && s.token === token) : -1;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => {
      body += c;
      if (body.length > 256 * 1024) { reject(new Error('too large')); req.destroy(); }
    });
    req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch (e) { reject(e); } });
  });
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

async function api(req, res, url) {
  const route = url.pathname.slice(4); // after "/mp/"

  if (route === 'hello') return send(res, 200, { ok: true, urls: lanUrls() });

  // Every live table: any table whose host is connected, full or not, and whether it still takes newcomers.
  if (route === 'tables' && req.method === 'GET') {
    const tables = [...rooms.values()]
      .filter(r => r.seats[r.host] && r.seats[r.host].conn)
      .map(r => ({ code: r.code, host: r.seats[r.host].name, free: r.seats.filter(s => !s).length, started: r.started, r: r.r || 0, over: !!r.over, open: r.open !== false, fr: friendsAt(r) }));
    return send(res, 200, { tables });
  }

  if (route === 'kv' && req.method === 'GET') {
    const ns = kv[(url.searchParams.get('ns') || '').toUpperCase()] || {};
    const items = {};
    for (const k in ns) items[k] = ns[k].v;
    return send(res, 200, { items });
  }

  if (route === 'events' && req.method === 'GET') {
    const room = rooms.get((url.searchParams.get('room') || '').toUpperCase());
    const i = findSeat(room, url.searchParams.get('token'));
    if (i < 0) return send(res, 404, { error: 'gone' });
    const seat = room.seats[i];
    if (seat.conn) seat.conn.end(); // a newer tab for the same seat replaces the old one
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 1500\n\n');
    seat.conn = res;
    room.touched = Date.now();
    if (i !== room.host) push(room.seats[room.host], { t: 'online', seat: i });
    broadcast(room, lobby(room));
    const beat = setInterval(() => res.write(': beat\n\n'), 15000);
    req.on('close', () => {
      clearInterval(beat);
      if (seat.conn !== res) return;
      seat.conn = null;
      room.touched = Date.now();
      if (i !== room.host) push(room.seats[room.host], { t: 'offline', seat: i });
      else broadcast(room, { t: 'hostgone' });
      broadcast(room, lobby(room));
    });
    return;
  }

  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  let body;
  try { body = await readJson(req); } catch { return send(res, 400, { error: 'bad json' }); }

  if (route === 'create') {
    const name = cleanName(body.name) || 'Host';
    const code = newCode();
    const token = crypto.randomUUID();
    rooms.set(code, { code, seats: [{ name, token, conn: null, last: Date.now(), fc: cleanFc(body.fc) }, null, null, null], host: 0, ep: 0, started: false, touched: Date.now() });
    return send(res, 200, { room: code, seat: 0, token });
  }

  if (route === 'kv') {
    const ns = String(body.ns || '').toUpperCase(), key = String(body.key || ''), tok = String(body.tok || '');
    if (!KV_NS.test(ns) || !KV_KEY.test(key) || tok.length < 16) return send(res, 400, { error: 'bad' });
    const val = body.val == null ? null : body.val;
    if (val != null && JSON.stringify(val).length > 30000) return send(res, 413, { error: 'big' });
    if (!kv[ns] && Object.keys(kv).length >= 500) return send(res, 507, { error: 'full' });
    const box = kv[ns] || (kv[ns] = {}), cur = box[key];
    if (cur && cur.o !== tok) return send(res, 403, { error: 'owner' });
    if (val == null) delete box[key]; else box[key] = { v: val, o: tok };
    kvSave();
    return send(res, 200, { ok: true });
  }

  const room = rooms.get(String(body.room || '').toUpperCase().trim());

  if (route === 'join') {
    if (!room) return send(res, 404, { error: 'nocode' });
    const back = findSeat(room, body.token);
    if (back >= 0) return send(res, 200, { room: room.code, seat: back, token: body.token, rejoin: true });
    // after the start, a newcomer takes over a bot's seat, until the game is too far in
    if (room.started && !room.over && room.open === false) return send(res, 409, { error: 'late' });
    const free = room.seats.findIndex((s, i) => i !== room.host && !s);
    if (free < 0) return send(res, 409, { error: 'full' });
    const name = cleanName(body.name) || `Player ${free + 1}`;
    const token = crypto.randomUUID();
    room.seats[free] = { name, token, conn: null, fc: cleanFc(body.fc) };
    room.touched = Date.now();
    broadcast(room, lobby(room));
    return send(res, 200, { room: room.code, seat: free, token, started: room.started });
  }

  const from = findSeat(room, body.token);
  if (from < 0) return send(res, 403, { error: 'notseated' });
  room.touched = Date.now();
  room.seats[from].last = Date.now();

  if (route === 'send') {
    // The host may message any seat; everyone else may only message the host.
    const to = from === room.host ? body.to : room.host;
    if (to === 'all') broadcast(room, { from, msg: body.msg }, from);
    else if (Number.isInteger(to) && to >= 0 && to < SEATS) push(room.seats[to], { from, msg: body.msg });
    return send(res, 200, { ok: true });
  }

  if (route === 'info' && from === room.host) {
    room.r = Math.max(0, Math.min(6, body.r | 0));
    room.over = !!body.over;
    room.open = body.open !== false;
    return send(res, 200, { ok: true });
  }

  // The host went quiet (closed the app, lost signal): another player takes over running the game.
  // Only one claim wins: the first one made once the host has been silent long enough.
  if (route === 'promote') {
    if (from === room.host) return send(res, 200, { ok: true, ep: room.ep });
    const h = room.seats[room.host];
    if (h && h.conn && Date.now() - (h.last || 0) < QUIET_MS) return send(res, 409, { error: 'hostalive' });
    room.host = from;
    room.ep++;
    broadcast(room, { t: 'newhost', seat: from, ep: room.ep });
    broadcast(room, lobby(room));
    return send(res, 200, { ok: true, ep: room.ep });
  }

  if (route === 'start' && from === room.host) {
    room.started = true;
    broadcast(room, lobby(room));
    return send(res, 200, { ok: true });
  }

  if (route === 'leave') {
    if (from === room.host) {
      broadcast(room, { t: 'closed' }, 0);
      room.seats.forEach(s => s && s.conn && s.conn.end());
      rooms.delete(room.code);
    } else {
      // the seat goes back to its bot (mid-game) or opens up again (in the lobby)
      const s = room.seats[from];
      room.seats[from] = null;
      if (s.conn) s.conn.end();
      broadcast(room, lobby(room));
    }
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: 'route' });
}

function serveFile(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) || path.basename(file).startsWith('.') || file.endsWith('server.js')) {
    res.writeHead(404); return res.end('Not found');
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  if (url.pathname.startsWith('/mp/')) {
    api(req, res, url).catch(e => { console.error(e); if (!res.headersSent) send(res, 500, { error: 'server' }); });
  } else serveFile(req, res, url);
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (!room.seats.some(s => s && s.conn) && now - room.touched > IDLE_MS) rooms.delete(code);
  }
}, 60000).unref();

server.on('error', e => {
  if (e.code === 'EACCES' || e.code === 'EADDRINUSE') {
    console.error(`\n  Port ${PORT} is ${e.code === 'EADDRINUSE' ? 'already in use' : 'reserved on this computer'}. Try another port, for example:\n\n    node server.js ${PORT === 8090 ? 8095 : 8090}\n`);
    process.exit(1);
  }
  throw e;
});

server.listen(PORT, '0.0.0.0', () => {
  const urls = lanUrls();
  console.log('\n  Six Down is running on your network.\n');
  console.log(`  On this computer:  http://localhost:${PORT}/`);
  for (const u of urls) console.log(`  On phones:         ${u}`);
  if (!urls.length) console.log('  No network address found. Connect this computer to Wi-Fi first.');
  console.log('\n  Everyone must be on the same Wi-Fi. Press Ctrl+C to stop.\n');
});
