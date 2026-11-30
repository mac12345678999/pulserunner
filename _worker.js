// Pulse Runner: Cloudflare Pages "advanced mode" worker.
// Serves index.html and adds /api/* for accounts, cloud saves, the records board,
// the time trial / speedrun leaderboards with the number one player's ghost, and player-to-player trading.
// Needs one KV namespace bound to the Pages project with the variable name PR_KV.

const enc = new TextEncoder();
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

    const me = await who(KV, req);
    if (!me) return J({ error: "Sign in first" }, 401);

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
