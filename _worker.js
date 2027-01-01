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

// ---- the admin account is named "mac". Its password is NOT in this file: it is the ADMIN_PASSWORD secret set in Cloudflare.
// Admin sign-in stays off until that secret exists. Wrong guesses get a warning, then a 5 minute ban (per IP). ----
const ADMIN_NAME = "mac", ADMIN_MIN = 10, BAN_MS = 5 * 60000;
const adminPw = (env) => { const p = String((env && env.ADMIN_PASSWORD) || "").trim(); return p.length >= ADMIN_MIN ? p : null; };
const ADMIN_OFF = "Admin sign-in is off. The site owner needs to set ADMIN_PASSWORD (" + ADMIN_MIN + " or more characters) in Cloudflare, then redeploy.";
// an admin session is tied to the password it was made with, so changing the secret signs every old session out
async function adminTag(env, token) {
  const key = await crypto.subtle.importKey("raw", enc.encode(adminPw(env)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(token))));
}
const ipOf = (req) => req.headers.get("cf-connecting-ip") || "x";
async function banLeft(KV, req) {
  const st = await KV.get("mb:" + ipOf(req), "json");
  return st && st.until > Date.now() ? st.until - Date.now() : 0;
}
const banMsg = (ms) => "You are banned from signing in for " + Math.ceil(ms / 60000) + " more minute(s) because of too many wrong admin password attempts.";
async function adminAttempt(KV, env, req, pw) {
  const secret = adminPw(env);
  if (!secret) return { err: ADMIN_OFF, status: 503 };
  const key = "mb:" + ipOf(req), now = Date.now();
  let st = (await KV.get(key, "json")) || { n: 0, until: 0 };
  if (st.until > now) return { err: banMsg(st.until - now), status: 403 };
  if (st.until && st.until <= now) st = { n: 0, until: 0 };
  if (same(pw, secret)) { await KV.delete(key); return { ok: true }; }
  st.n++;
  if (st.n >= 2) { st.until = now + BAN_MS; await KV.put(key, JSON.stringify(st), { expirationTtl: 900 }); return { err: "Wrong password again. You are banned from signing in for 5 minutes.", status: 403 }; }
  await KV.put(key, JSON.stringify(st), { expirationTtl: 1800 });
  return { err: "Wrong password. Warning: one more wrong attempt and you will be banned for 5 minutes.", status: 401 };
}
async function adminSignIn(KV, env) {
  const raw = await KV.get("u:" + ADMIN_NAME), u = raw ? JSON.parse(raw) : null;
  // the account record only reserves the name; it holds no password hash
  if (!u || u.h) await KV.put("u:" + ADMIN_NAME, JSON.stringify({ name: ADMIN_NAME, t: (u && u.t) || Date.now() }));
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await KV.put("t:" + t, ADMIN_NAME + "#" + await adminTag(env, t), { expirationTtl: 60 * 60 * 24 * 60 });
  return J({ name: ADMIN_NAME, token: t });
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
// "pv:<name>" changes with every password change or reset, so sessions made before it stop working
async function newToken(KV, lname, pv) {
  if (pv === undefined) pv = await KV.get("pv:" + lname);
  const t = hex(crypto.getRandomValues(new Uint8Array(32)));
  await KV.put("t:" + t, pv ? lname + "#" + pv : lname, { expirationTtl: 60 * 60 * 24 * 60 });
  return t;
}
async function who(KV, env, req) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get("authorization") || "");
  const v = m ? await KV.get("t:" + m[1]) : null;
  if (!v) return null;
  if (v === ADMIN_NAME) return null; // made with the old built-in password
  if (v.startsWith(ADMIN_NAME + "#")) return adminPw(env) && same(v, ADMIN_NAME + "#" + await adminTag(env, m[1])) ? ADMIN_NAME : null;
  const cut = v.indexOf("#"), ln = cut < 0 ? v : v.slice(0, cut);
  return (cut < 0 ? "" : v.slice(cut + 1)) === ((await KV.get("pv:" + ln)) || "") ? ln : null;
}
async function setPassword(KV, ln, u, pw, temp) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16))), pv = hex(crypto.getRandomValues(new Uint8Array(6)));
  const rec = { name: u.name, salt, h: await pbkdf2(pw, salt), t: u.t || Date.now() };
  if (temp) rec.tmp = 1;
  await KV.put("u:" + ln, JSON.stringify(rec));
  await KV.put("pv:" + ln, pv);
  return pv;
}
async function dropPasskeys(KV, ln) {
  for (const id of (await KV.get("pkl:" + ln, "json")) || []) await KV.delete("pk:" + id);
  await KV.delete("pkl:" + ln);
}
const TEMP_ABC = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alike letters
const tempPassword = () => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => TEMP_ABC[x % TEMP_ABC.length]).join("");

const banOf = async (KV, ln) => { const b = await KV.get("bn:" + ln, "json"); if (!b) return null; if (b.until && b.until < Date.now()) { await KV.delete("bn:" + ln); return null; } return b; };
const banText = (b) => "This account is banned" + (b.until ? " until " + new Date(b.until).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "") + (b.why ? ": " + b.why : ".");
const cleanTxt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const TN = 16;
const idxSet = async (KV, key, name, until) => { const m = (await KV.get(key, "json")) || {}; if (until === null) delete m[name]; else m[name] = until; const now = Date.now(); for (const k of Object.keys(m)) if (m[k] && m[k] < now) delete m[k]; await KV.put(key, JSON.stringify(m)); };
function lvDecode(code) {
  const m = /^PRL1-([A-Za-z0-9+\/=]+)$/.exec(String(code || ""));
  if (!m || code.length > 60000) return null;
  let d; try { const bin = atob(m[1]), u = Uint8Array.from(bin, (c) => c.charCodeAt(0)); d = JSON.parse(new TextDecoder().decode(u)); } catch (e) { return null; }
  if (!d || !Array.isArray(d.o) || d.o.length < 10 || d.o.length > 4000) return null;
  for (const x of d.o) if (!Array.isArray(x) || x.length < 3 || typeof x[0] !== "string" || !/^[A-Za-z0-9]{1,3}$/.test(x[0]) || !Number.isFinite(+x[1]) || !Number.isFinite(+x[2]) || Math.abs(+x[1]) > 1e5 || Math.abs(+x[2]) > 1e3) return null;
  return { n: cleanTxt(d.n, 24) || "Shared level", len: d.o.length };
}
// ---- free AI level planner: the provider key lives only in the AI_KEY secret on the server, never in the page ----
const AI_SYS = `You design levels for a Geometry Dash style auto-runner. Read the player's request and reply with ONLY a JSON object, no other text:
{"name": short level name, letters and spaces only, max 20 chars,
"diff": integer 1-6 (1 easy, 3 normal, 5 hard, 6 extreme),
"len": integer 40-110 (how long, or null to pick from difficulty),
"orbs": boolean, "ship": boolean, "wave": boolean, "ufo": boolean, "rev": boolean (gravity flip portals),
"modes": array of up to 5 items from "ship","wave","ufo","rev" giving the order of vehicle/portal sections, or [],
"curve": one of "ramp","flat","wave","finale" (how difficulty changes along the level),
"style": {"spiky": boolean, "blocks": boolean, "coins": boolean, "tight": boolean, "rhythm": boolean, "sparse": boolean, "stairs": boolean, "secret": boolean (secret coin, only with ship)},
"notes": array of up to 6 short plain phrases describing what you set}
Turn on only what the request asks for or clearly implies.`;
async function aiPlan(env, KV, req, body) {
  if (!env.AI_KEY) return J({ error: "off" }, 503);
  const ip = ipOf(req), hour = Math.floor(Date.now() / 3600000), day = Math.floor(Date.now() / 86400000);
  const kh = "ai:" + ip + ":" + hour, kd = "aig:" + day;
  const nh = parseInt((await KV.get(kh)) || "0", 10), nd = parseInt((await KV.get(kd)) || "0", 10);
  if (nh >= (parseInt(env.AI_PER_HOUR, 10) || 12)) return J({ error: "You used your free AI plans for this hour." }, 429);
  if (nd >= (parseInt(env.AI_DAILY, 10) || 1500)) return J({ error: "The free AI is used up for today." }, 429);
  await KV.put(kh, String(nh + 1), { expirationTtl: 4000 });
  await KV.put(kd, String(nd + 1), { expirationTtl: 90000 });
  const want = cleanTxt(body.want, 300) || "a fun level", diff = ["Easy", "Normal", "Hard", "Extreme"].includes(body.diff) ? body.diff : "Normal";
  const base = String(env.AI_BASE || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/+$/, "");
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
  try {
    const go = (json) => fetch(base + "/chat/completions", { method: "POST", signal: ac.signal, headers: { "content-type": "application/json", authorization: "Bearer " + env.AI_KEY },
      body: JSON.stringify(Object.assign({ model: env.AI_MODEL || "gemini-2.5-flash", temperature: 0.7, messages: [{ role: "system", content: AI_SYS }, { role: "user", content: "Difficulty setting chosen by the player: " + diff + ".\nRequest: " + want }] }, json ? { response_format: { type: "json_object" } } : {})) });
    let r = await go(true); if (r.status === 400) r = await go(false);
    if (!r.ok) return J({ error: "upstream", status: r.status }, 502);
    const j = await r.json(), txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    const mt = /\{[\s\S]*\}/.exec(String(txt || ""));
    if (!mt) return J({ error: "upstream" }, 502);
    return J({ plan: JSON.parse(mt[0]) });
  } catch (e) { return J({ error: "upstream" }, 502); }
  finally { clearTimeout(to); }
}
// ---- Touch ID / Face ID sign-in (passkeys). The server keeps only a public key; fingerprints never leave the device. ----
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => { if (typeof s !== "string" || !s || s.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(s)) return null; try { return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)); } catch (e) { return null; } };
const sha256 = async (u8) => new Uint8Array(await crypto.subtle.digest("SHA-256", u8));
async function newChallenge(KV, what) {
  const c = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await KV.put("wc:" + c, what, { expirationTtl: 300 });
  return c;
}
// what every Touch ID answer must get right: our one-time challenge, our site, and a verified person
async function pkCheck(KV, url, body, type, what) {
  const cd = unb64u(body.clientDataJSON), ad = unb64u(body.authenticatorData);
  if (!cd || !ad || ad.length < 37) return null;
  let c; try { c = JSON.parse(new TextDecoder().decode(cd)); } catch (e) { return null; }
  if (!c || c.type !== type || c.origin !== url.origin || !/^[A-Za-z0-9_-]{43}$/.test(String(c.challenge))) return null;
  if ((await KV.get("wc:" + c.challenge)) !== what) return null;
  await KV.delete("wc:" + c.challenge); // works once
  if (!same(hex(ad.slice(0, 32)), hex(await sha256(enc.encode(url.hostname))))) return null;
  if ((ad[32] & 5) !== 5) return null; // "present" and "verified" flags
  return { cd, ad };
}
function derToRaw(sig) { // elliptic curve signatures arrive DER encoded; WebCrypto wants r then s
  if (sig[0] !== 0x30) return null;
  let i = sig[1] & 0x80 ? 2 + (sig[1] & 0x7f) : 2;
  const out = new Uint8Array(64);
  for (let part = 0; part < 2; part++) {
    if (sig[i] !== 2) return null;
    const n = sig[i + 1]; let v = sig.slice(i + 2, i + 2 + n); i += 2 + n;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    if (v.length > 32) return null;
    out.set(v, part * 32 + 32 - v.length);
  }
  return out;
}
const pkKey = (alg, spki) => crypto.subtle.importKey("spki", spki, alg === -7 ? { name: "ECDSA", namedCurve: "P-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
async function pkVerify(alg, spki, sig, data) {
  try {
    const key = await pkKey(alg, spki);
    if (alg !== -7) return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, data);
    const raw = derToRaw(sig);
    return !!raw && await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, raw, data);
  } catch (e) { return false; }
}
async function pkLogin(env, KV, url, body) {
  const no = (m) => J({ error: m }, 401), id = String(body.id || "");
  const rec = /^[A-Za-z0-9_-]{16,1400}$/.test(id) && id.length <= 480 ? await KV.get("pk:" + id, "json") : null;
  if (!rec) return no("Touch ID is not set up here for this device. Log in with your password, then turn it on.");
  const got = await pkCheck(KV, url, body, "webauthn.get", "login"), sig = unb64u(body.signature), spki = unb64u(rec.spki);
  if (!got || !sig || !spki) return no("Touch ID sign-in did not check out. Try again.");
  const hash = await sha256(got.cd), data = new Uint8Array(got.ad.length + hash.length);
  data.set(got.ad); data.set(hash, got.ad.length);
  if (!(await pkVerify(rec.alg, spki, sig, data))) return no("Touch ID sign-in did not check out. Try again.");
  if (rec.u === ADMIN_NAME) { // tied to the admin password it was set up under, like admin sessions
    if (!adminPw(env) || !rec.k || !same(rec.k, await adminTag(env, id))) return no("The admin password changed. Log in with the new password, then turn Touch ID on again.");
    return adminSignIn(KV, env);
  }
  const u = await KV.get("u:" + rec.u, "json");
  if (!u) return no("That account no longer exists.");
  const bn = await banOf(KV, rec.u);
  if (bn) return J({ error: banText(bn) }, 403);
  return J({ name: u.name, token: await newToken(KV, rec.u) });
}
async function pkRegister(env, KV, url, body, me) {
  const id = String(body.id || ""), raw = unb64u(id), spki = unb64u(body.publicKey), alg = body.alg;
  const bad = () => J({ error: "Could not set up Touch ID. Try again." }, 400);
  if (!raw || raw.length < 12 || id.length > 480 || !spki || (alg !== -7 && alg !== -257)) return bad();
  const got = await pkCheck(KV, url, body, "webauthn.create", "reg:" + me);
  if (!got || !(got.ad[32] & 64) || got.ad.length < 55) return bad();
  const n = (got.ad[53] << 8) | got.ad[54];
  if (b64u(got.ad.slice(55, 55 + n)) !== id) return bad(); // the key must be the one the device just made
  try { await pkKey(alg, spki); } catch (e) { return bad(); }
  const old = await KV.get("pk:" + id, "json");
  if (old && old.u !== me) return bad();
  const rec = { u: me, alg, spki: body.publicKey, t: Date.now() };
  if (me === ADMIN_NAME) rec.k = await adminTag(env, id);
  await KV.put("pk:" + id, JSON.stringify(rec));
  const list = ((await KV.get("pkl:" + me, "json")) || []).filter((x) => x !== id); list.push(id);
  while (list.length > 5) await KV.delete("pk:" + list.shift());
  await KV.put("pkl:" + me, JSON.stringify(list));
  return J({ ok: true });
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

    if (route === "ai" && req.method === "POST") return aiPlan(env, KV, req, body);

    if (route === "register" && req.method === "POST") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      const name = String(body.name || ""), pw = String(body.pw || "");
      { const bl = await banLeft(KV, req); if (bl) return J({ error: banMsg(bl) }, 403); }
      if (name.toLowerCase() === ADMIN_NAME) { const r = await adminAttempt(KV, env, req, pw); return r.ok ? adminSignIn(KV, env) : J({ error: r.err }, r.status); }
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
      if (ln === ADMIN_NAME) { const r = await adminAttempt(KV, env, req, pw); return r.ok ? adminSignIn(KV, env) : J({ error: r.err }, r.status); }
      const raw = NAME_RE.test(ln) ? await KV.get("u:" + ln) : null;
      if (!raw) return J({ error: "Wrong username or password" }, 401);
      const u = JSON.parse(raw);
      if (!same(await pbkdf2(pw, u.salt), u.h)) return J({ error: "Wrong username or password" }, 401);
      { const bn = await banOf(KV, ln); if (bn) return J({ error: banText(bn) }, 403); }
      return J({ name: u.name, token: await newToken(KV, ln), temp: !!u.tmp });
    }

    // checks the admin password for the "skip the start page" and "admin login" buttons, without signing in
    if (route === "admincheck" && req.method === "POST") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      const r = await adminAttempt(KV, env, req, String(body.pw || ""));
      return r.ok ? J({ ok: true }) : J({ error: r.err }, r.status);
    }

    if (route === "pk/options" && req.method === "POST" && body.for === "login") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      return J({ challenge: await newChallenge(KV, "login"), rpId: url.hostname });
    }
    if (route === "pk/login" && req.method === "POST") {
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      { const bl = await banLeft(KV, req); if (bl) return J({ error: banMsg(bl) }, 403); }
      return pkLogin(env, KV, url, body);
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
      const rl = (await KV.get("rl:" + n, "json")) || {}, rf = (await KV.get("rf:" + n, "json")) || [];
      return J({ p: Object.assign({ name: u.name, joined: u.t, fl: rf.length, fg: (rl.fo || []).length, ff: (rl.fr || []).length }, pub) });
    }

    // ---- public records (time trials and speedruns) ----
    const REC_RE = /^(tl|tp|sr|sp|ga|nd):[A-Za-z0-9_-]{1,24}$/;
    if (route === "recs" && req.method === "GET") {
      const k = url.searchParams.get("k") || "";
      if (!REC_RE.test(k)) return J({ error: "Bad board" }, 400);
      const b = (await KV.get("r:" + k, "json")) || {};
      return J({ list: Object.values(b).sort((a, c) => a.v - c.v || a.t - c.t).slice(0, 25) });
    }
    if (route === "ghost" && req.method === "GET") {
      const k = url.searchParams.get("k") || "";
      if (!REC_RE.test(k)) return J({ error: "Bad board" }, 400);
      const gn = (url.searchParams.get("n") || "").toLowerCase();
      if (gn) { if (!/^[a-z0-9_]{3,16}$/.test(gn)) return J({ error: "Bad name" }, 400); return J({ g: (await KV.get("pg:" + k + ":" + gn, "json")) || null }); }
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

    if (route === "muted" && req.method === "GET") {
      const m = (await KV.get("mdi", "json")) || {}, now = Date.now();
      return J({ names: Object.keys(m).filter((k) => !m[k] || m[k] > now) });
    }
    if (route === "tourn" && req.method === "GET") {
      const wk = weekOf(Date.now()), b = (await KV.get("tb:" + wk, "json")) || {}, pb = (await KV.get("tb:" + (wk - 1), "json")) || {};
      const sort = (o) => Object.values(o).sort((x, y) => x.v - y.v || x.ts - y.ts);
      const pw = sort(pb)[0];
      return J({ wk, end: weekEnd(wk), id: "L" + (1 + (wk % TN)), top: sort(b).slice(0, 25).map((r) => ({ name: r.n, v: r.v })), prev: { id: "L" + (1 + ((wk - 1) % TN)), winner: pw ? { name: pw.n, v: pw.v } : null } });
    }
    if (route === "teams" && req.method === "GET") {
      const idx = (await KV.get("tmi", "json")) || [], bd = (await KV.get("board", "json")) || {}, out = [];
      for (const k of idx.slice(0, 300)) { const t = await KV.get("tm:" + k, "json"); if (t) out.push({ name: t.name, n: t.members.length, power: t.members.reduce((a, m) => a + ((bd[m] && bd[m].score) || 0), 0), owner: t.owner }); }
      out.sort((a, b) => b.power - a.power);
      return J({ teams: out.slice(0, 30) });
    }
    if (route === "team" && req.method === "GET") {
      const k = String(url.searchParams.get("n") || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const t = k ? await KV.get("tm:" + k, "json") : null;
      if (!t) return J({ error: "No such team" }, 404);
      const bd = (await KV.get("board", "json")) || {};
      return J({ team: { name: t.name, gid: t.gid, owner: t.owner, members: t.members.map((m) => ({ l: m, n: (bd[m] && bd[m].name) || m, score: (bd[m] && bd[m].score) || 0, seen: (bd[m] && bd[m].seen) || 0 })) } });
    }
    if (route === "clv" && req.method === "GET") {
      const id = url.searchParams.get("id");
      if (id) { if (!/^[a-z0-9]{6,12}$/.test(id)) return J({ error: "Bad id" }, 400); const r = await KV.get("cl:" + id, "json"); if (!r) return J({ error: "Level not found" }, 404); return J({ l: { id: r.id, name: r.name, by: r.by, code: r.code } }); }
      const idx = (await KV.get("cli", "json")) || [], sp = url.searchParams.get("s"), s = sp === "new" ? "new" : sp === "feat" ? "feat" : "top";
      let list;
      if (s === "feat") {
        const cut = Date.now() - 14 * 86400000;
        list = idx.filter((x) => x.n >= 3 && x.a >= 4 && x.t > cut).sort((a, b) => b.a * Math.log(1 + b.n) - a.a * Math.log(1 + a.n));
      } else list = idx.slice().sort((a, b) => s === "new" ? b.t - a.t : (b.n ? b.a : 0) - (a.n ? a.a : 0) || b.n - a.n || b.t - a.t);
      return J({ list: list.slice(0, 40) });
    }

    const me = await who(KV, env, req);
    if (!me) return J({ error: "Sign in first" }, 401);

    { const bn = await banOf(KV, me); if (bn) return J({ error: banText(bn) }, 403); }

    // turning Touch ID on or off needs you to be signed in already
    if (route === "pk/options" && req.method === "POST") {
      const u = (await KV.get("u:" + me, "json")) || {};
      return J({ challenge: await newChallenge(KV, "reg:" + me), rpId: url.hostname, name: u.name || me, userId: b64u(await sha256(enc.encode("pr-user|" + me))) });
    }
    if (route === "pk/register" && req.method === "POST") return pkRegister(env, KV, url, body, me);
    if (route === "pk/remove" && req.method === "POST") {
      await dropPasskeys(KV, me);
      return J({ ok: true });
    }

    if (route === "password" && req.method === "POST") {
      if (me === ADMIN_NAME) return J({ error: "The admin password is changed in Cloudflare, not here." }, 400);
      if (await limited(KV, req)) return J({ error: "Too many tries. Wait a few minutes." }, 429);
      const old = String(body.old || ""), pw = String(body.pw || ""), u = await KV.get("u:" + me, "json");
      // 403, not 401: a wrong current password must not sign the player out
      if (!u || !u.h || old.length > 100 || !same(await pbkdf2(old, u.salt), u.h)) return J({ error: "Your current password is wrong" }, 403);
      if (pw.length < 4 || pw.length > 100) return J({ error: "Password must be 4 or more characters" }, 400);
      if (pw === old) return J({ error: "Pick a password that is different from the old one" }, 400);
      const pv = await setPassword(KV, me, u, pw, false);
      return J({ name: u.name, token: await newToken(KV, me, pv) });
    }

    if (route === "mystatus" && req.method === "GET") {
      const m = (await KV.get("mdi", "json")) || {};
      return J({ mute: me in m && (m[me] === 0 || m[me] > Date.now()) ? (m[me] || 8.64e15) : 0 });
    }
    if (route === "report" && req.method === "POST") {
      const rl = "rp:" + me + ":" + Math.floor(Date.now() / 3600000), cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
      await KV.put(rl, String(cnt), { expirationTtl: 7200 });
      if (cnt > 10) return J({ error: "Too many reports this hour." }, 429);
      const type = ["player", "level", "msg"].includes(body.t) ? body.t : "player", who2 = cleanTxt(body.who, 24), why = cleanTxt(body.why, 80);
      if (!who2) return J({ error: "Say who or what you are reporting." }, 400);
      const list = (await KV.get("rp", "json")) || [];
      list.push({ id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), by: me, type, who: who2, ref: cleanTxt(body.ref, 12), text: cleanTxt(body.text, 160), why, ts: Date.now() });
      while (list.length > 150) list.shift();
      await KV.put("rp", JSON.stringify(list));
      return J({ ok: true });
    }
    if (route === "mod") {
      if (me !== ADMIN_NAME) return J({ error: "Admins only" }, 403);
      if (req.method === "GET") {
        const rp = (await KV.get("rp", "json")) || [], md = (await KV.get("mdi", "json")) || {}, bi = (await KV.get("bni", "json")) || {}, now = Date.now();
        const live = (o) => Object.keys(o).filter((k) => !o[k] || o[k] > now).map((k) => ({ name: k, until: o[k] }));
        return J({ reports: rp.slice().reverse(), muted: live(md), banned: live(bi) });
      }
      if (req.method === "POST") {
        const op = String(body.op || ""), nm = String(body.name || "").toLowerCase(), mins = num(body.min, 525600);
        const until = mins ? Date.now() + mins * 60000 : 0;
        if (op === "dismiss") { const rp = ((await KV.get("rp", "json")) || []).filter((r) => r.id !== String(body.id)); await KV.put("rp", JSON.stringify(rp)); return J({ ok: true }); }
        if (op === "delclv") { const id = String(body.id || ""); if (!/^[a-z0-9]{6,12}$/.test(id)) return J({ error: "Bad id" }, 400); await KV.delete("cl:" + id); await KV.put("cli", JSON.stringify(((await KV.get("cli", "json")) || []).filter((x) => x.id !== id))); return J({ ok: true }); }
        if (op === "disband") { const k = nm.replace(/[^a-z0-9]/g, ""), t = await KV.get("tm:" + k, "json"); if (!t) return J({ error: "No such team" }, 404); for (const m of t.members) await KV.delete("ut:" + m); await KV.delete("tm:" + k); await KV.put("tmi", JSON.stringify(((await KV.get("tmi", "json")) || []).filter((x) => x !== k))); return J({ ok: true }); }
        if (!NAME_RE.test(nm) || nm === ADMIN_NAME) return J({ error: "Bad name" }, 400);
        if (!(await KV.get("u:" + nm))) return J({ error: "No player with that name" }, 404);
        if (op === "resetpw") {
          const temp = tempPassword(), u = await KV.get("u:" + nm, "json");
          await setPassword(KV, nm, u, temp, true);
          await dropPasskeys(KV, nm); // whoever added a Face ID or Touch ID key has to add it again
          return J({ ok: true, name: u.name, temp });
        }
        if (op === "mute") { await idxSet(KV, "mdi", nm, until); return J({ ok: true }); }
        if (op === "unmute") { await idxSet(KV, "mdi", nm, null); return J({ ok: true }); }
        if (op === "ban") { await KV.put("bn:" + nm, JSON.stringify({ until, why: cleanTxt(body.why, 60) })); await idxSet(KV, "bni", nm, until); return J({ ok: true }); }
        if (op === "unban") { await KV.delete("bn:" + nm); await idxSet(KV, "bni", nm, null); return J({ ok: true }); }
        return J({ error: "Bad request" }, 400);
      }
    }

    if (route === "tourn" && req.method === "POST") {
      const op = String(body.op || ""), wk = weekOf(Date.now());
      if (op === "submit") {
        const rl = "tr:" + me + ":" + Math.floor(Date.now() / 600000), cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
        await KV.put(rl, String(cnt), { expirationTtl: 900 });
        if (cnt > 30) return J({ error: "Too many submissions. Wait a few minutes." }, 429);
        if (String(body.id) !== "L" + (1 + (wk % TN))) return J({ error: "That is not this week's level" }, 400);
        const v = Math.floor(Number(body.v));
        if (!(v >= 1 && v <= 5000)) return J({ error: "Bad value" }, 400);
        if (!Array.isArray(body.g) || body.g.length < 1 || body.g.length > 4000) return J({ error: "A recorded run is required" }, 400);
        for (const e of body.g) if (!Array.isArray(e) || e.length < 2 || e.length > 4) return J({ error: "Bad run" }, 400);
        const b = (await KV.get("tb:" + wk, "json")) || {}, ureg = JSON.parse((await KV.get("u:" + me)) || "{}");
        if (b[me] && b[me].v <= v) return J({ ok: true, kept: true, best: b[me].v });
        b[me] = { n: ureg.name || me, v, ts: Date.now() };
        await KV.put("tb:" + wk, JSON.stringify(b), { expirationTtl: 60 * 86400 });
        const rank = Object.values(b).filter((r) => r.v < v || (r.v === v && r.ts < b[me].ts)).length + 1;
        return J({ ok: true, rank, best: v });
      }
      if (op === "claim") {
        const pb = (await KV.get("tb:" + (wk - 1), "json")) || {}, list = Object.values(pb).sort((x, y) => x.v - y.v || x.ts - y.ts), i = list.findIndex((r) => r.n.toLowerCase() === me);
        if (i < 0) return J({ ok: true, shards: 0 });
        const key = "tcl:" + (wk - 1) + ":" + me;
        if (await KV.get(key)) return J({ ok: true, shards: 0 });
        await KV.put(key, "1", { expirationTtl: 90 * 86400 });
        const rank = i + 1, shards = rank === 1 ? 600 : rank === 2 ? 400 : rank === 3 ? 300 : rank <= 10 ? 150 : 50;
        return J({ ok: true, shards, rank });
      }
      return J({ error: "Bad request" }, 400);
    }

    if (route === "team" && req.method === "POST") {
      const op = String(body.op || ""), rl = "tm2:" + me + ":" + Math.floor(Date.now() / 600000), cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
      await KV.put(rl, String(cnt), { expirationTtl: 900 });
      if (cnt > 30) return J({ error: "Too many actions. Wait a few minutes." }, 429);
      const mineK = await KV.get("ut:" + me), tk = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const save = (k, t) => KV.put("tm:" + k, JSON.stringify(t));
      const drop = async (k, t, m) => { t.members = t.members.filter((x) => x !== m); await KV.delete("ut:" + m); if (!t.members.length) { await KV.delete("tm:" + k); await KV.put("tmi", JSON.stringify(((await KV.get("tmi", "json")) || []).filter((x) => x !== k))); return; } if (t.owner === m) t.owner = t.members[0]; await save(k, t); };
      if (op === "create") {
        if (mineK) return J({ error: "Leave your current team first" }, 409);
        const name = cleanTxt(body.name, 16), k = tk(name);
        if (!/^[A-Za-z0-9 ]{3,16}$/.test(name) || k.length < 3) return J({ error: "Team name: 3 to 16 letters, numbers or spaces" }, 400);
        if (await KV.get("tm:" + k)) return J({ error: "That team name is taken" }, 409);
        const idx = (await KV.get("tmi", "json")) || [];
        if (idx.length >= 300) return J({ error: "Too many teams right now" }, 400);
        const gid = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
        await save(k, { name, gid, owner: me, members: [me], t: Date.now() }); idx.push(k); await KV.put("tmi", JSON.stringify(idx)); await KV.put("ut:" + me, k);
        return J({ ok: true, k });
      }
      if (op === "join") {
        if (mineK) return J({ error: "Leave your current team first" }, 409);
        const k = tk(body.name), t = k ? await KV.get("tm:" + k, "json") : null;
        if (!t) return J({ error: "No such team" }, 404);
        if (t.members.length >= 20) return J({ error: "That team is full (20)" }, 400);
        t.members.push(me); await save(k, t); await KV.put("ut:" + me, k);
        return J({ ok: true, k });
      }
      const t = mineK ? await KV.get("tm:" + mineK, "json") : null;
      if (!t) return J({ error: "You are not in a team" }, 404);
      if (op === "leave") { await drop(mineK, t, me); return J({ ok: true }); }
      if (op === "kick") { if (t.owner !== me) return J({ error: "Only the owner can remove players" }, 403); const m = String(body.name || "").toLowerCase(); if (m === me || !t.members.includes(m)) return J({ error: "Not a member" }, 400); await drop(mineK, t, m); return J({ ok: true }); }
      if (op === "disband") { if (t.owner !== me) return J({ error: "Only the owner can disband" }, 403); for (const m of t.members) await KV.delete("ut:" + m); await KV.delete("tm:" + mineK); await KV.put("tmi", JSON.stringify(((await KV.get("tmi", "json")) || []).filter((x) => x !== mineK))); return J({ ok: true }); }
      return J({ error: "Bad request" }, 400);
    }
    if (route === "myteam" && req.method === "GET") {
      const k = await KV.get("ut:" + me), t = k ? await KV.get("tm:" + k, "json") : null;
      return J({ team: t ? { name: t.name, gid: t.gid, owner: t.owner, k } : null });
    }

    if (route === "clv" && req.method === "POST") {
      const op = String(body.op || "");
      if (op === "publish") {
        const day = "cp:" + me + ":" + Math.floor(Date.now() / 86400000), cnt = parseInt((await KV.get(day)) || "0", 10) + 1;
        if (cnt > 5) return J({ error: "You can publish up to 5 levels a day" }, 429);
        const info = lvDecode(body.code);
        if (!info) return J({ error: "That level code is not valid" }, 400);
        const name = cleanTxt(body.name, 24) || info.name, ureg = JSON.parse((await KV.get("u:" + me)) || "{}");
        const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
        await KV.put(day, String(cnt), { expirationTtl: 90000 });
        await KV.put("cl:" + id, JSON.stringify({ id, name, by: ureg.name || me, byl: me, t: Date.now(), code: body.code, votes: {} }));
        const idx = (await KV.get("cli", "json")) || [];
        idx.push({ id, name, by: ureg.name || me, t: Date.now(), a: 0, n: 0, len: info.len });
        while (idx.length > 150) { const o = idx.shift(); await KV.delete("cl:" + o.id); }
        await KV.put("cli", JSON.stringify(idx));
        return J({ ok: true, id });
      }
      const id = String(body.id || "");
      if (!/^[a-z0-9]{6,12}$/.test(id)) return J({ error: "Bad id" }, 400);
      const r = await KV.get("cl:" + id, "json");
      if (!r) return J({ error: "Level not found" }, 404);
      if (op === "rate") {
        if (r.byl === me) return J({ error: "You can't rate your own level" }, 400);
        const v = Math.floor(Number(body.v)); if (!(v >= 1 && v <= 5)) return J({ error: "Bad rating" }, 400);
        r.votes[me] = v;
        const vs = Object.values(r.votes), a = vs.reduce((x, y) => x + y, 0) / vs.length;
        if (vs.length > 800) return J({ error: "This level has enough votes" }, 400);
        await KV.put("cl:" + id, JSON.stringify(r));
        const idx = (await KV.get("cli", "json")) || [], e = idx.find((x) => x.id === id);
        if (e) { e.a = Math.round(a * 100) / 100; e.n = vs.length; await KV.put("cli", JSON.stringify(idx)); }
        return J({ ok: true, a: Math.round(a * 100) / 100, n: vs.length });
      }
      if (op === "delete") {
        if (r.byl !== me && me !== ADMIN_NAME) return J({ error: "Not your level" }, 403);
        await KV.delete("cl:" + id); await KV.put("cli", JSON.stringify(((await KV.get("cli", "json")) || []).filter((x) => x.id !== id)));
        return J({ ok: true });
      }
      return J({ error: "Bad request" }, 400);
    }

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

    if (route === "social") {
      const NAME = /^[a-z0-9_]{3,16}$/;
      const rd = async (n) => Object.assign({ fo: [], fr: [], rq: [], ou: [] }, (await KV.get("rl:" + n, "json")) || {});
      const wr = (n, r) => KV.put("rl:" + n, JSON.stringify(r));
      const add = (a, x, cap) => { if (!a.includes(x)) a.push(x); while (a.length > cap) a.shift(); };
      const del = (a, x) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); };
      if (req.method === "GET") {
        const r = await rd(me), rf = (await KV.get("rf:" + me, "json")) || [], b = (await KV.get("board", "json")) || {};
        const card = async (n) => {
          const e = b[n];
          if (e) return { l: n, n: e.name || n, score: e.score || 0, seen: e.seen || 0 };
          const u = await KV.get("u:" + n, "json"); return { l: n, n: (u && u.name) || n, score: 0, seen: 0 };
        };
        const L = async (a) => { const o = []; for (const n of a.slice(-100)) o.push(await card(n)); return o; };
        return J({ fr: await L(r.fr), rq: await L(r.rq), ou: await L(r.ou), fo: await L(r.fo), fw: await L(rf), nfw: rf.length });
      }
      if (req.method === "POST") {
        const rl = "sr:" + me + ":" + Math.floor(Date.now() / 600000), cnt = parseInt((await KV.get(rl)) || "0", 10) + 1;
        await KV.put(rl, String(cnt), { expirationTtl: 900 });
        if (cnt > 80) return J({ error: "Too many actions. Wait a few minutes." }, 429);
        const op = String(body.op || ""), to = String(body.to || "").toLowerCase();
        if (!NAME.test(to)) return J({ error: "Bad player name" }, 400);
        if (to === me) return J({ error: "That's you" }, 400);
        if (!(await KV.get("u:" + to))) return J({ error: "No player with that name" }, 404);
        const r = await rd(me);
        if (op === "follow") {
          if (r.fo.length >= 300 && !r.fo.includes(to)) return J({ error: "You can follow up to 300 players" }, 400);
          add(r.fo, to, 300); await wr(me, r);
          const rf = (await KV.get("rf:" + to, "json")) || []; add(rf, me, 2000); await KV.put("rf:" + to, JSON.stringify(rf));
          return J({ ok: true });
        }
        if (op === "unfollow") {
          del(r.fo, to); await wr(me, r);
          const rf = (await KV.get("rf:" + to, "json")) || []; del(rf, me); await KV.put("rf:" + to, JSON.stringify(rf));
          return J({ ok: true });
        }
        const t = await rd(to);
        if (op === "request") {
          if (r.fr.includes(to)) return J({ error: "You are already friends" }, 409);
          if (r.rq.includes(to)) { del(r.rq, to); del(t.ou, me); add(r.fr, to, 100); add(t.fr, me, 100); await wr(me, r); await wr(to, t); return J({ ok: true, friends: true }); }
          if (t.rq.length >= 50 && !t.rq.includes(me)) return J({ error: "That player has too many requests right now" }, 400);
          if (r.fr.length >= 100) return J({ error: "Your friends list is full (100)" }, 400);
          add(r.ou, to, 50); add(t.rq, me, 50); await wr(me, r); await wr(to, t);
          return J({ ok: true, sent: true });
        }
        if (op === "accept") {
          if (!r.rq.includes(to)) return J({ error: "No request from that player" }, 404);
          if (r.fr.length >= 100) return J({ error: "Your friends list is full (100)" }, 400);
          del(r.rq, to); del(t.ou, me); add(r.fr, to, 100); add(t.fr, me, 100); await wr(me, r); await wr(to, t);
          return J({ ok: true });
        }
        if (op === "decline") { del(r.rq, to); del(t.ou, me); await wr(me, r); await wr(to, t); return J({ ok: true }); }
        if (op === "cancel") { del(r.ou, to); del(t.rq, me); await wr(me, r); await wr(to, t); return J({ ok: true }); }
        if (op === "unfriend") { del(r.fr, to); del(t.fr, me); await wr(me, r); await wr(to, t); return J({ ok: true }); }
        return J({ error: "Bad request" }, 400);
      }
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
      entry.bd = Array.isArray(body.bd) ? body.bd.filter((x) => typeof x === "string" && /^[a-z0-9_]{2,16}$/.test(x)).slice(0, 40) : [];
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
      else if (kind === "ga" || kind === "nd") { v = Math.floor(v); if (v < 1 || v > 10000000) return J({ error: "Bad value" }, 400); }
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
      if (g) await KV.put("pg:" + k + ":" + me, JSON.stringify({ name, v, e: g }));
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
