// Pulse Runner: Cloudflare Pages "advanced mode" worker.
// Serves index.html and adds /api/* for accounts, cloud saves, the records board,
// the time trial / speedrun leaderboards with the number one player's ghost, and player-to-player trading.
// Needs one KV namespace bound to the Pages project with the variable name PR_KV.

const enc = new TextEncoder();
/*LANESIM-START*/
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LNW=960,LNH=540,LN_JV=9.5,LN_GR=26,LN_SPK=.62;
const lnV=z=>{z=z>0?z:0;return 16+22*z/(z+900)};
function lnNew(seed){return{R:rng(seed),x:0,tl:1,y:0,vy:0,g:true,z:0,t:0,v:16,rows:[],nextZ:34,safe:1,dead:false,coins:0,jb:0,ev:[],tilt:0}}
function lnRow(s){
  const R=s.R,df=Math.min(1,s.nextZ/2500);let safe=s.safe;
  if(R()<.55+.3*df)safe=Math.max(0,Math.min(2,safe+(R()<.5?-1:1)*(R()<.7?1:2)));
  s.safe=safe;const row={z:s.nextZ,l:[0,0,0],c:[0,0,0]};
  if(R()<.16+.2*df)row.l=[1,1,1];
  else{for(let i=0;i<3;i++){if(i===safe)continue;const q=R();row.l[i]=q<.5+.3*df?2:q<.82?1:0}
    if(R()<.5)row.l[safe]=R()<.3+.3*df?1:3}
  s.rows.push(row);s.nextZ+=lnV(s.nextZ)*(.95-.1*df)}
function lnStep(s,dt,inp){
  if(s.dead)return;
  s.t+=dt;s.v=lnV(s.z);s.z+=s.v*dt;
  if(inp.dir){s.tl=Math.max(0,Math.min(2,s.tl+inp.dir));s.ev.push("move")}
  if(inp.jump)s.jb=.12;
  s.jb=Math.max(0,s.jb-dt);
  const tx=(s.tl-1)*2,dx=tx-s.x,st=12*dt;s.x+=Math.abs(dx)<=st?dx:Math.sign(dx)*st;s.tilt=Math.max(-1,Math.min(1,(tx-s.x)/2));
  if(s.g&&s.jb>0){s.vy=LN_JV;s.g=false;s.jb=0;s.ev.push("jump")}
  s.vy-=LN_GR*dt;s.y+=s.vy*dt;if(s.y<=0){s.y=0;s.vy=0;s.g=true}
  for(const r of s.rows){if(r.z>s.z+1.9)break;const dz=Math.abs(r.z-s.z);if(dz>1.9)continue;
    for(let i=0;i<3;i++){const k=r.l[i];if(!k||r.c[i])continue;if(Math.abs(s.x-(i-1)*2)>=1.35)continue;
      if(k===3){if(dz<1.4){r.c[i]=1;s.coins++;s.ev.push("coin")}}
      else if(dz<1.25&&(k===2||s.y<LN_SPK)){s.dead=true;s.ev.push("crash");return}}}
  while(s.rows.length&&s.rows[0].z<s.z-12)s.rows.shift();
  while(s.nextZ<s.z+230)lnRow(s)}
/*LANESIM-END*/

const WEEK_MS = 7 * 86400000, JST_MS = 9 * 3600000;
const weekOf = (t) => Math.floor((Math.floor((t + JST_MS) / 86400000) + 3) / 7);
const weekEnd = (wk) => (wk * 7 + 4) * 86400000 - JST_MS;
function verifyLane(seed, n, ev) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) return null;
  if (!Number.isInteger(n) || n < 1 || n > 120 * 1500) return null;
  if (!Array.isArray(ev) || ev.length > 30000) return null;
  const s = lnNew(seed); let k = 0, last = 0;
  for (let i = 1; i <= n; i++) {
    let inp = { dir: 0, jump: false };
    if (k < ev.length) {
      const e = ev[k];
      if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] <= last || (e[1] !== 0 && e[1] !== 1 && e[1] !== -1)) return null;
      if (e[0] === i) { inp = { dir: e[1], jump: !!e[2] }; last = i; k++; }
    }
    lnStep(s, 1 / 120, inp); s.ev.length = 0;
    if (s.dead && i < n) return null;
  }
  return s.dead ? Math.floor(s.z) : null;
}
const laneWinner = (b) => { let w = null; for (const k in b) { const r = b[k]; if (!w || r.m > w.m || (r.m === w.m && r.ts < w.ts)) w = { l: k, name: r.n, m: r.m, ts: r.ts }; } return w; };

// ---- the admin account: name "mac", password "canada". Wrong guesses get a warning, then a 5 minute ban (per IP). ----
const ADMIN_NAME = "mac", ADMIN_PW = "canada", BAN_MS = 5 * 60000;
const ipOf = (req) => req.headers.get("cf-connecting-ip") || "x";
async function banLeft(KV, req) {
  const st = await KV.get("mb:" + ipOf(req), "json");
  return st && st.until > Date.now() ? st.until - Date.now() : 0;
}
const banMsg = (ms) => "You are banned from signing in for " + Math.ceil(ms / 60000) + " more minute(s) because of too many wrong admin password attempts.";
async function adminAttempt(KV, req, pw) {
  const key = "mb:" + ipOf(req), now = Date.now();
  let st = (await KV.get(key, "json")) || { n: 0, until: 0 };
  if (st.until > now) return { err: banMsg(st.until - now), status: 403 };
  if (st.until && st.until <= now) st = { n: 0, until: 0 };
  if (pw === ADMIN_PW) { await KV.delete(key); return { ok: true }; }
  st.n++;
  if (st.n >= 2) { st.until = now + BAN_MS; await KV.put(key, JSON.stringify(st), { expirationTtl: 900 }); return { err: "Wrong password again. You are banned from signing in for 5 minutes.", status: 403 }; }
  await KV.put(key, JSON.stringify(st), { expirationTtl: 1800 });
  return { err: "Wrong password. Warning: one more wrong attempt and you will be banned for 5 minutes.", status: 401 };
}
async function adminSignIn(KV) {
  const raw = await KV.get("u:" + ADMIN_NAME), u = raw ? JSON.parse(raw) : null, salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  if (!u || !same(await pbkdf2(ADMIN_PW, u.salt), u.h)) await KV.put("u:" + ADMIN_NAME, JSON.stringify({ name: ADMIN_NAME, salt, h: await pbkdf2(ADMIN_PW, salt), t: (u && u.t) || Date.now() }));
  return J({ name: ADMIN_NAME, token: await newToken(KV, ADMIN_NAME) });
}
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const hex = (u8) => [...u8].map((x) => x.toString(16).padStart(2, "0")).join("");
const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;

async function pbkdf2(pw, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return hex(new Uint8Array(bits));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const num = (v, max) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0; };

async function limited(KV, req) {
  const ip = req.headers.get("cf-connecting-ip") || "x";
  const key = "rl:" + ip + ":" + Math.floor(Date.now() / 600000);
  const n = parseInt((await KV.get(key)) || "0", 10) + 1;
  await KV.put(key, String(n), { expirationTtl: 900 });
  return n > 30;
}
async function newToken(KV, lname) {
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await KV.put("t:" + t, lname, { expirationTtl: 60 * 60 * 24 * 60 });
  return t;
}
async function who(KV, req) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get("authorization") || "");
  return m ? await KV.get("t:" + m[1]) : null;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const KV = env.PR_KV;
    const route = url.pathname.slice(5);
    if (route === "ping") return J({ ok: !!KV });
    if (!KV) return J({ error: "Storage is not set up" }, 500);

    let body = {};
    if (req.method === "POST" || req.method === "PUT") {
      try { const txt = await req.text(); if (txt.length > 400000) return J({ error: "Too large" }, 413); body = JSON.parse(txt || "{}"); }
      catch (e) { return J({ error: "Bad request" }, 400); }
    }

    if (route === "register" && req.method === "POST") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      const name = String(body.name || ""), pw = String(body.pw || "");
      { const bl = await banLeft(KV, req); if (bl) return J({ error: banMsg(bl) }, 403); }
      if (name.toLowerCase() === ADMIN_NAME) { const r = await adminAttempt(KV, req, pw); return r.ok ? adminSignIn(KV) : J({ error: r.err }, r.status); }
      if (!NAME_RE.test(name)) return J({ error: "Username must be 3 to 16 letters, numbers or _" }, 400);
      if (pw.length < 4 || pw.length > 100) return J({ error: "Password must be 4 or more characters" }, 400);
      const ln = name.toLowerCase();
      if (await KV.get("u:" + ln)) return J({ error: "That username is taken" }, 409);
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      await KV.put("u:" + ln, JSON.stringify({ name, salt, h: await pbkdf2(pw, salt), t: Date.now() }));
      return J({ name, token: await newToken(KV, ln) });
    }

    if (route === "login" && req.method === "POST") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      const ln = String(body.name || "").toLowerCase(), pw = String(body.pw || "");
      { const bl = await banLeft(KV, req); if (bl) return J({ error: banMsg(bl) }, 403); }
      if (ln === ADMIN_NAME) { const r = await adminAttempt(KV, req, pw); return r.ok ? adminSignIn(KV) : J({ error: r.err }, r.status); }
      const raw = NAME_RE.test(ln) ? await KV.get("u:" + ln) : null;
      if (!raw) return J({ error: "Wrong username or password" }, 401);
      const u = JSON.parse(raw);
      if (!same(await pbkdf2(pw, u.salt), u.h)) return J({ error: "Wrong username or password" }, 401);
      return J({ name: u.name, token: await newToken(KV, ln) });
    }

    if (route === "board" && req.method === "GET") {
      const b = (await KV.get("board", "json")) || {};
      return J({ board: Object.values(b) });
    }

    // ---- public player profiles and search ----
    if (route === "players" && req.method === "GET") {
      const q = String(url.searchParams.get("q") || "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 16);
      if (q.length < 2) return J({ players: [] });
      const b = (await KV.get("board", "json")) || {};
      const r = Object.values(b).filter((e) => String(e.name || "").toLowerCase().includes(q)).sort((x, y) => (String(x.name).toLowerCase().startsWith(q) ? 0 : 1) - (String(y.name).toLowerCase().startsWith(q) ? 0 : 1) || y.score - x.score).slice(0, 12);
      return J({ players: r.map((e) => ({ name: e.name, score: e.score })) });
    }
    if (route === "player" && req.method === "GET") {
      const n = String(url.searchParams.get("n") || "").toLowerCase();
      if (!/^[a-z0-9_]{3,16}$/.test(n)) return J({ error: "Bad name" }, 400);
      const u = await KV.get("u:" + n, "json");
      if (!u) return J({ error: "No player with that name" }, 404);
      const b = (await KV.get("board", "json")) || {};
      const e = b[n] || {};
      const { best, lc, mc, ...pub } = e;
      return J({ p: Object.assign({ name: u.name, joined: u.t }, pub) });
    }

    // ---- public records (time trials and speedruns) ----
    const REC_RE = /^(tl|tp|sr|sp):[A-Za-z0-9_-]{1,24}$/;
    if (route === "recs" && req.method === "GET") {
      const k = url.searchParams.get("k") || "";
      if (!REC_RE.test(k)) return J({ error: "Bad board" }, 400);
      const b = (await KV.get("r:" + k, "json")) || {};
      return J({ list: Object.values(b).sort((a, c) => a.v - c.v || a.t - c.t).slice(0, 25) });
    }
    if (route === "ghost" && req.method === "GET") {
      const k = url.searchParams.get("k") || "";
      if (!REC_RE.test(k)) return J({ error: "Bad board" }, 400);
      return J({ g: (await KV.get("g:" + k, "json")) || null });
    }
    if (route === "top" && req.method === "GET") {
      const p = url.searchParams.get("p") || "";
      if (!/^(tl|tp|sr|sp)$/.test(p)) return J({ error: "Bad board" }, 400);
      return J({ top: (await KV.get("i:" + p, "json")) || {} });
    }

    if (route === "lane" && req.method === "GET") {
      const now = Date.now(), wk = weekOf(now);
      const b = (await KV.get("lb:" + wk, "json")) || {};
      const top = Object.values(b).sort((x, y) => y.m - x.m || x.ts - y.ts).slice(0, 25).map((r) => ({ name: r.n, m: r.m }));
      const pb = (await KV.get("lb:" + (wk - 1), "json")) || {}, pw = laneWinner(pb);
      return J({ wk, end: weekEnd(wk), top, prev: { winner: pw ? { name: pw.name, m: pw.m } : null } });
    }

    const me = await who(KV, req);
    if (!me) return J({ error: "Sign in first" }, 401);

    if (route === "lane" && req.method === "POST") {
      const op = String(body.op || ""), now = Date.now(), wk = weekOf(now);
      const rl = "lr:" + me + ":" + Math.floor(now / 600000);
      const cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
      await KV.put(rl, String(cnt), { expirationTtl: 900 });
      if (cnt > 120) return J({ error: "Too many runs. Wait a few minutes." }, 429);
      if (op === "start") {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0];
        await KV.put("ls:" + me, JSON.stringify({ seed, ts: now }), { expirationTtl: 7200 });
        return J({ seed });
      }
      if (op === "submit") {
        const rec = await KV.get("ls:" + me, "json");
        if (!rec || rec.seed !== body.seed) return J({ error: "That run was not started here" }, 400);
        await KV.delete("ls:" + me);
        const n = Number(body.n);
        if (!(n / 120 <= (now - rec.ts) / 1000 + 3)) return J({ error: "Run was too fast to be real" }, 400);
        const m = verifyLane(rec.seed, n, body.ev);
        if (m === null) return J({ error: "Run could not be verified" }, 400);
        const key = "lb:" + wk, b = (await KV.get(key, "json")) || {};
        const cur = b[me];
        if (!cur || m > cur.m) {
          const meRec = await KV.get("u:" + me, "json");
          b[me] = { n: (meRec && meRec.name) || me, m, ts: now };
          await KV.put(key, JSON.stringify(b), { expirationTtl: 60 * 86400 });
        }
        const best = b[me].m, rank = 1 + Object.values(b).filter((r) => r.m > best).length;
        return J({ ok: true, m, best, rank });
      }
      if (op === "claim") {
        let total = 0;
        for (const w of [wk - 1, wk - 2, wk - 3]) {
          const win = laneWinner((await KV.get("lb:" + w, "json")) || {});
          if (win && win.l === me && win.m >= 20 && !(await KV.get("lc:" + w))) { await KV.put("lc:" + w, me, { expirationTtl: 90 * 86400 }); total += win.m; }
        }
        return J({ ok: true, shards: total });
      }
      return J({ error: "Bad request" }, 400);
    }

    if (route === "code" && req.method === "POST") {
      const op = String(body.op || ""), CODE_RE = /^[A-Z0-9_-]{3,24}$/;
      const norm = (x) => String(x || "").toUpperCase().replace(/\s+/g, "");
      if (op === "redeem") {
        const rl = "cf:" + me + ":" + Math.floor(Date.now() / 600000);
        const cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
        await KV.put(rl, String(cnt), { expirationTtl: 900 });
        if (cnt > 12) return J({ error: "Too many tries. Wait a few minutes." }, 429);
        const code = norm(body.code);
        const c = CODE_RE.test(code) ? await KV.get("cd:" + code, "json") : null;
        if (!c) return J({ error: "That code isn't valid" }, 404);
        if (c.exp && Date.now() > c.exp) return J({ error: "That code has expired" }, 410);
        if (c.used >= c.max) return J({ error: "That code has been used up" }, 410);
        if (await KV.get("cr:" + code + ":" + me)) return J({ error: "You already used that code" }, 409);
        await KV.put("cr:" + code + ":" + me, "1", { expirationTtl: 400 * 86400 });
        c.used++; await KV.put("cd:" + code, JSON.stringify(c), { expirationTtl: 400 * 86400 });
        return J({ ok: true, shards: c.shards, items: c.items, note: c.note || "" });
      }
      if (me !== "mac") return J({ error: "Admins only" }, 403);
      if (op === "list") {
        const idx = (await KV.get("cdx", "json")) || [], out = [];
        for (const k of idx.slice(-100)) { const c = await KV.get("cd:" + k, "json"); if (c) out.push(c); }
        return J({ codes: out.reverse() });
      }
      if (op === "create") {
        const code = norm(body.code);
        if (!CODE_RE.test(code)) return J({ error: "Code must be 3 to 24 letters, numbers, - or _" }, 400);
        if (await KV.get("cd:" + code)) return J({ error: "That code already exists" }, 409);
        const items = [...new Set((Array.isArray(body.items) ? body.items : []).map(String))].filter((s) => /^[a-z0-9_]{1,24}$/.test(s)).slice(0, 10);
        const shards = num(body.shards, 1000000), max = Math.max(1, num(body.max, 1000000)), days = num(body.days, 3650);
        if (!shards && !items.length) return J({ error: "Give the code a reward" }, 400);
        const c = { code, shards, items, max, used: 0, exp: days ? Date.now() + days * 86400000 : 0, note: String(body.note || "").slice(0, 80), ts: Date.now() };
        await KV.put("cd:" + code, JSON.stringify(c), { expirationTtl: 400 * 86400 });
        const idx = (await KV.get("cdx", "json")) || []; idx.push(code); await KV.put("cdx", JSON.stringify(idx.slice(-200)));
        return J({ ok: true, code: c });
      }
      if (op === "delete") {
        const code = norm(body.code);
        if (!CODE_RE.test(code)) return J({ error: "Bad code" }, 400);
        await KV.delete("cd:" + code);
        const idx = ((await KV.get("cdx", "json")) || []).filter((x) => x !== code); await KV.put("cdx", JSON.stringify(idx));
        return J({ ok: true });
      }
      return J({ error: "Bad request" }, 400);
    }

    if (route === "trade") {
      const ID_RE = /^[a-z0-9_]{1,24}$/, WEEK = 7 * 86400000;
      const cleanSide = (x) => {
        const items = [...new Set((Array.isArray(x && x.i) ? x.i : []).map(String))].filter((s) => ID_RE.test(s)).slice(0, 6);
        return { i: items, s: num(x && x.s, 100000) };
      };
      const mine = async () => (await KV.get("xu:" + me, "json")) || [];
      if (req.method === "GET") {
        const ids = new Set([...((await KV.get("xo", "json")) || []).slice(-40), ...(await mine()).slice(-40)]);
        const out = [];
        for (const id of ids) { const t = await KV.get("x:" + id, "json"); if (t) out.push(t); }
        out.sort((a, b) => b.ts - a.ts);
        return J({ trades: out.map((t) => Object.assign(t, { exp: t.st === "open" && Date.now() - t.ts > WEEK })) });
      }
      if (req.method === "POST") {
        const op = String(body.op || "");
        if (op === "create") {
          if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
          const give = cleanSide(body.give), want = cleanSide(body.want);
          if (!give.i.length && !give.s) return J({ error: "Offer something" }, 400);
          if (!want.i.length && !want.s && body.to === "") return J({ error: "Ask for something" }, 400);
          const to = String(body.to || "").trim();
          if (to && !NAME_RE.test(to)) return J({ error: "Bad player name" }, 400);
          if (to.toLowerCase() === me) return J({ error: "You can't trade with yourself" }, 400);
          if (to && !(await KV.get("u:" + to.toLowerCase()))) return J({ error: "No player with that name" }, 404);
          const list = await mine(); let open = 0;
          for (const id of list.slice(-30)) { const t = await KV.get("x:" + id, "json"); if (t && t.from === me && t.st === "open") open++; }
          if (open >= 5) return J({ error: "You already have 5 open offers" }, 400);
          const id = hex(crypto.getRandomValues(new Uint8Array(8)));
          const meRec = await KV.get("u:" + me, "json");
          const t = { id, from: me, fl: (meRec && meRec.name) || me, to: to.toLowerCase(), tn: to, give, want, st: "open", ts: Date.now(), fc: 0 };
          await KV.put("x:" + id, JSON.stringify(t), { expirationTtl: 60 * 60 * 24 * 60 });
          list.push(id); await KV.put("xu:" + me, JSON.stringify(list.slice(-60)));
          if (t.to) { const l2 = (await KV.get("xu:" + t.to, "json")) || []; l2.push(id); await KV.put("xu:" + t.to, JSON.stringify(l2.slice(-60))); }
          else { const o = (await KV.get("xo", "json")) || []; o.push(id); await KV.put("xo", JSON.stringify(o.slice(-80))); }
          return J({ ok: true, id });
        }
        const t = await KV.get("x:" + String(body.id || ""), "json");
        if (!t) return J({ error: "Offer not found" }, 404);
        const save = () => KV.put("x:" + t.id, JSON.stringify(t), { expirationTtl: 60 * 60 * 24 * 60 });
        if (op === "accept") {
          if (t.st !== "open") return J({ error: "That offer is no longer open" }, 409);
          if (Date.now() - t.ts > WEEK) return J({ error: "That offer expired" }, 409);
          if (t.from === me) return J({ error: "That's your own offer" }, 400);
          if (t.to && t.to !== me) return J({ error: "That offer is for someone else" }, 403);
          t.st = "done"; t.by = me; t.bt = Date.now(); await save();
          const l = (await mine()); l.push(t.id); await KV.put("xu:" + me, JSON.stringify(l.slice(-60)));
          return J({ ok: true, give: t.give, want: t.want });
        }
        if (op === "cancel") {
          if (t.st !== "open") return J({ error: "That offer is no longer open" }, 409);
          if (t.from !== me && t.to !== me) return J({ error: "Not your offer" }, 403);
          t.st = "cancelled"; await save(); return J({ ok: true });
        }
        if (op === "collect") {
          if (t.from !== me) return J({ error: "Not your offer" }, 403);
          if (t.st === "open" || t.fc) return J({ error: "Nothing to collect" }, 409);
          t.fc = 1; await save();
          return J({ ok: true, got: t.st === "done" ? t.want : t.give, why: t.st });
        }
        return J({ error: "Bad request" }, 400);
      }
    }

    if (route === "save" && req.method === "GET") return J({ d: (await KV.get("s:" + me)) || null });
    if (route === "save" && req.method === "PUT") {
      if (typeof body.d !== "string" || body.d.length > 300000) return J({ error: "Bad save" }, 400);
      await KV.put("s:" + me, body.d);
      return J({ ok: true });
    }

    if (route === "score" && req.method === "POST") {
      const ureg = JSON.parse((await KV.get("u:" + me)) || "{}");
      const clean = (o, max) => { const r = {}; if (o && typeof o === "object") for (const k of Object.keys(o).slice(0, 60)) if (/^L\d{1,2}$/.test(k)) r[k] = num(o[k], max); return r; };
      const entry = { name: ureg.name || me, score: num(body.score, 1e6), cleared: num(body.cleared, 100), coins: num(body.coins, 1000), tc: num(body.tc, 1e9), best: clean(body.best, 100), lc: clean(body.lc, 20), mc: clean(body.mc, 1e6) };
      const sx = body.sel && typeof body.sel === "object" ? body.sel : {}, sc = (v) => (/^[A-Za-z0-9#]{1,12}$/.test(String(v)) ? String(v) : "");
      Object.assign(entry, { sh: num(body.sh, 1e9), ow: num(body.ow, 500), eg: num(body.eg, 100), st: num(body.st, 100), tw: num(body.tw, 100), qc: num(body.qc, 100), ck: num(body.ck, 1e4), ms: num(body.ms, 1e7), ln: num(body.ln, 1e6), sel: { shape: sc(sx.shape), c1: sc(sx.c1), c2: sc(sx.c2), face: sc(sx.face), trail: sc(sx.trail) }, seen: Date.now() });
      const board = (await KV.get("board", "json")) || {};
      board[me] = entry;
      const keys = Object.keys(board);
      if (keys.length > 400) { keys.sort((a, b) => board[a].score - board[b].score); for (const k of keys.slice(0, keys.length - 400)) delete board[k]; }
      await KV.put("board", JSON.stringify(board));
      return J({ ok: true });
    }

    if (route === "rec" && req.method === "POST") {
      const k = String(body.k || "");
      if (!REC_RE.test(k)) return J({ error: "Bad board" }, 400);
      const rl = "rr:" + me + ":" + Math.floor(Date.now() / 600000);
      const cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
      await KV.put(rl, String(cnt), { expirationTtl: 900 });
      if (cnt > 60) return J({ error: "Too many posts. Wait a few minutes." }, 429);
      const kind = k.slice(0, 2);
      let v = Number(body.v);
      if (!Number.isFinite(v)) return J({ error: "Bad value" }, 400);
      if (kind === "tl") { v = Math.floor(v); if (v < 1 || v > 5000) return J({ error: "Bad value" }, 400); }
      else { v = Math.round(v * 100) / 100; if (v < 1 || v > 86400) return J({ error: "Bad value" }, 400); }
      let g = null;
      if (body.g !== undefined && body.g !== null) {
        if (!Array.isArray(body.g) || body.g.length > 4000) return J({ error: "Bad ghost" }, 400);
        g = [];
        for (const e of body.g) {
          if (!Array.isArray(e) || e.length < 2 || e.length > 4) return J({ error: "Bad ghost" }, 400);
          g.push(e.map((x) => num(x, 1e7)));
        }
      }
      const ureg = JSON.parse((await KV.get("u:" + me)) || "{}");
      const name = ureg.name || me;
      const b = (await KV.get("r:" + k, "json")) || {};
      const old = b[me];
      if (old && old.v <= v) return J({ ok: true, kept: true });
      b[me] = { name, v, t: Date.now() };
      const keys = Object.keys(b);
      if (keys.length > 100) { keys.sort((x, y) => b[x].v - b[y].v); for (const x of keys.slice(100)) delete b[x]; }
      await KV.put("r:" + k, JSON.stringify(b));
      const best = Object.values(b).sort((x, y) => x.v - y.v || x.t - y.t)[0];
      if (best && best.name === name && best.v === v) {
        if (g) await KV.put("g:" + k, JSON.stringify({ name, v, e: g }));
        const idx = (await KV.get("i:" + kind, "json")) || {};
        idx[k.slice(3)] = { name, v };
        await KV.put("i:" + kind, JSON.stringify(idx));
      }
      return J({ ok: true });
    }

    return J({ error: "Not found" }, 404);
  },
};
