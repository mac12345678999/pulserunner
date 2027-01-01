Pulse Runner on Cloudflare Pages (with online accounts)

1. In the Cloudflare dashboard go to Storage & Databases > KV and create a namespace called pulserunner.
2. Go to Workers & Pages > Create > Pages > Upload assets. Upload this folder (index.html and _worker.js).
3. Open the new Pages project > Settings > Bindings (or Functions) > add a KV namespace binding.
   Variable name must be exactly: PR_KV   Namespace: pulserunner
4. Deploy again (upload the folder once more) so the binding takes effect.
5. Open your site, go to Profile. You should see Log in / Create account.

Without the binding or _worker.js the game still works, but accounts stay on this device only.
Cloudflare's dashboard changes sometimes, so check their Pages and KV docs if a menu has moved.

New in this version: real-player leaderboards (Time Trials, Speedruns, Cube Quest) use the same KV
namespace and need no extra setup. Ghosts you race come from the #1 real player; if nobody has posted yet,
the bot record is used. Times are submitted by the browser, so a determined cheater could fake one.

Trading: uses the same KV namespace, no extra setup. Offers are held on the server until accepted or cancelled.
Inventories and shards live in each player's browser save, so a player who edits their own save can still cheat.

Player profiles and search: public /api/player and /api/players routes read the leaderboard entry each account syncs.
Shown stats (shards, progress) are reported by each player's own game, so treat them as unverified.

New leaderboards (shards, items, messages, secrets, tower, quest, story, clicker) read the same synced profile data.
These numbers are reported by each player's own browser, so they can be faked.

Weekly Lane Rush: the server hands out the track (seed) and replays every submitted run to verify it, so times
cannot be typed in. The week ends Sunday 23:59 Tokyo time; the winner gets shards equal to their metres,
claimed automatically the next time they open Lane Rush (within 3 weeks). Needs the same KV namespace.

Redeem codes: the account named "mac" can create codes (shards and/or items, max uses, optional expiry) from the Codes screen.
Everyone else can redeem each code once. Codes are checked on the server. Register the "mac" account on your live site first.

Admin account (name "mac"): the password is a private Cloudflare setting, not part of the game files.
To turn admin sign-in on:
  1. In the Cloudflare dashboard open Workers & Pages and select your Pages project.
  2. Settings > Variables and Secrets > Add.
  3. Variable name: ADMIN_PASSWORD (exactly that). Value: your new password, 10 or more characters.
  4. Choose Encrypt, then Save.
  5. Deploy the site again so the new setting is used.
Use a long password you have not used anywhere else, and never put it in the game files or GitHub.
Until it is set, nobody can sign in as admin. A wrong password gets a warning, a second wrong attempt blocks that
IP address from signing in for 5 minutes. Changing the secret signs out old admin logins. Nobody else can take the name "mac".
Admin login needs the online site; it does not work when the game is opened as a file.

FRIENDS AND FOLLOWING
- Menu > Friends (needs the online version and an account).
- Follow: one-way, no approval. Friend: needs the other player to accept (if they already asked you, adding them makes you friends at once).
- Limits: 300 following, 100 friends, 50 pending requests; 80 actions per 10 minutes.
- Profiles show followers / following / friends counts plus Follow and Add friend buttons.
- "Active ... ago" is the player's last stats sync, not live presence (avoids heavy KV writes).
- Stored in KV keys rl:<name> and rf:<name>.

GLOBAL MESSAGE POP-UPS (BROADCASTS)
- In Global chat, the "📢 1000" button next to the message box turns on Broadcast. Sending then costs 1000 shards and the message pops up as a banner at the top of every screen for everyone who has the game open. Normal Global chat messages stay free and do not pop up.
- Only broadcasts under 30 seconds old pop up (no replay on reconnect). Players can switch pop-ups off with the checkbox in the Chat sidebar.
- Note: chat runs through the public relay and shards are stored on each player's device, so a modified client could skip the payment.

DAILY GOALS + STREAK
- The Challenges screen now draws 3 daily goals from 10 (adds Lane Rush runs/distance, Cube Quest clears, chat messages). Claiming at least one goal a day keeps a streak: +10 shards per streak day (max 200), plus 250 on every 7th day.

SEASON PASS (free)
- Menu > Season Pass. 20 tiers per calendar month, 120 XP each. XP comes from level wins, Lane Rush runs, Cube Quest clears, tower/story wins and daily goals. Tiers give shards, and every 5th tier unlocks a cosmetic you don't own yet (300 shards if you own them all). Nothing is random.

BADGES
- 16 badges, earned once and kept. They show on your profile (stored in the board entry field "bd").

LEVEL SHARING
- Play > My levels: "Share" copies a code (PRL1-...). Paste a code into the Import box to add the level to your list. Codes are validated before they are added.

FRIEND CHALLENGES AND GHOST RACES
- Friends > Challenge sends a level challenge as a DM. After a Lane Rush run, "Challenge a friend" sends the same course (seed) and your distance; the friend's result is replied back automatically.
- Friends > Race ghost replays a friend's best run on a level as the gray cube. The server now stores each player's own best ghost (KV keys pg:<board>:<name>); only runs recorded after this update exist.

MODERATION
- Players: Report button on profiles and a flag next to chat messages. Reports go to the admin account.
- Admin (account "mac"): Admin screen > Moderation lists reports with Mute 1h / Ban 24h / Dismiss / Delete level, shows active mutes and bans, and has a manual mute/ban/disband form.
- Bans are enforced by the server (login and all account features). Mutes block sending in the sender's game and hide that player's messages in other players' games. Chat itself runs on the public relay, so a modified client could still post; the server cannot stop that.
- KV keys: rp (reports), bn:<name>, bni, mdi.

WEEKLY TOURNAMENT
- Community > Weekly tournament. One built-in level per week (rotates through the 16 levels), fewest clicks wins, week resets Monday 00:00 Tokyo time. Next week: #1 600, #2 400, #3 300, top 10 150, other entrants 50 (claim button). Clicks are client-reported (a recorded run is required but not replayed on the server).

TEAMS
- Community > Teams. Up to 20 players, unique names, owner can remove players or disband. Team power = sum of member profile scores. Each team gets a chat room (shown in Chat as a group).
- KV keys: tm:<team>, tmi, ut:<name>.

COMMUNITY LEVELS
- Publish from Play > My levels (you must have cleared it 100% in your game; max 5 a day). Browse, play, rate 1-5 and report in Community > Levels. Server validates the level code format. Latest 150 levels are kept. KV keys: cli, cl:<id>.

PRACTICE MODE, ACCESSIBILITY, SHARE IMAGE, BOSS RUSH
- Practice (P or the Practice button in a runner level): C places a checkpoint, X clears it, dying returns to it, optional half speed. Practice runs never count for records.
- Accessibility screen: reduce flashing/motion, high-contrast view, extra jump key.
- "Share image" on level complete, Lane Rush crash and Boss Rush screens saves or shares a PNG.
- Boss Rush (Story screen): the five chapter bosses with 3 lives, 100/150/200/250/300 shards per boss and 1000 for finishing.
- Badges now pay shards, and four hard ones also unlock a hatch-only cosmetic.

AI LEVEL MAKER V2
- Plans a level as sections (intro, runs, breathers, ship/wave/UFO/flip sections, finale) along a difficulty curve (ramp, steady, ups and downs, hard finish).
- Understands order and counts ("start with a ship, then a wave", "two UFO sections", "end with a flip"), secret coins (ship sections), stairs, sparse layouts, curve words, plus everything the old maker understood.
- Every section is test-played by the solver bot while the level is being built; sections the bot cannot clear are rebuilt. Fast (1 candidate) or Best of 3 (picks the best scoring). Seeds recreate a level; Easier / Harder keep the seed. Default length now scales with difficulty.
- Still a rule-based designer (no Claude or internet needed). "Bot cleared" does not mean easy for humans.

EGGS
- 46 new hidden eggs across two rounds (64 in total). Hints are in the Eggs screen. All rewards are fixed shard amounts.

AI LEVEL MAKER V3 (round 2)
- 12 more section patterns (all bot-checked), themes (rhythm, gauntlet, precision/puzzle, marathon), Best of 5 mode, an "Add more" button that extends the level in the editor (the whole level is re-verified), a difficulty-curve preview, and deterministic bot checking so the same seed rebuilds the same level.
- Fix: the Publish button for community levels is now in Play > My levels (it was missing before).

OPENING MOVIE
- First time the game opens (per browser), a ~44 second animated intro plays: the city runs on a rhythm
  called the Pulse, the beat skips, the world falls apart, and your cube lands in Pulse Runner's world.
- Press Skip, Esc or Enter any time. Sound is synthesized in the browser; it follows the Sound button.
- Replay it from the "Watch the opening movie" button on the home screen.
- Calm/reduced-motion setting turns off screen shake and glitch flashes.

ENDING MOVIES AND MOVIE THEATER
- Six short (~34 s) movies play the first time you finish something big: Cube Quest (the Pulse Stone),
  the Adventure tower (all 24 floors), Story mode, every main level, Boss Rush, and every secret.
  A seventh plays once you have all of the others.
- They start a moment after the result screen appears (never in the middle of a run). Skip with the button, Esc or Enter.
- Things you had already finished before this update do not play automatically; they are unlocked in the Movie theater.
- Home screen > Movie theater replays the opening movie and every unlocked ending. Locked ones show what to do.
- Sound is synthesized in the browser and follows the Sound button; the calm setting removes screen shake.

CREDITS
- "The World Is Whole" now continues into a ~30 second scrolling credits roll after its title card: your name, your own totals
  (levels, tower floors, story, secrets, shards), the game's features, and thanks. Skip works as before.

CREDITS NAME
- Home > Movie theater has a "Name in the credits" box. Whatever you type appears in the credits ("Starring" and "Made by").
  Empty = your account name.

PHONE FIX, CONTROLLER, LANDSCAPE
- Text selection, the "Copy" popup and the blue tap highlight are turned off everywhere except text boxes.
- Gamepad: A/B/X/Y, bumpers, triggers or d-pad up jump; stick or d-pad moves in Cube Quest; Start pauses.
- Short landscape screens get a compact layout.

NEW GAME+ REMIX (Play > Levels > Remix, after you clear a level)
- Turbo (25% faster), Mirror (flipped left to right), Blackout (small circle of light, 2D view).
- First clear of each twist pays 40 shards. Records and ghosts are not changed. 10 remix clears = the Remixer badge.

STORY CUTSCENES
- A 16 second movie plays before the first level of each chapter, once. Replay in Home > Movie theater.

DAILY CHALLENGE RUN (Community > Daily Run)
- One level per UTC day, identical for everyone (seeded, bot-verified). Ranked by fewest clicks.
  Needs worker routes already present (rec/recs/ghost). First clear each day pays 80 shards.
- Clicks and replays are reported by each player's game, so the board is friendly competition, not tamper-proof.

WATCH REPLAYS
- Friends > Race ghost: each level now has Race and Watch. Daily Run leaderboard rows also have Watch.
  Watching changes no records or rewards.

SKIN STUDIO and MUSIC MAKER (Customize)
- Patterns on your cube (free). Custom body/outline/trail colors cost 300 shards once. Private to your game.
- Music maker: write a loop (tempo, key, scale, waves, drums, melody grid). Use it as your music, or pick it per level in My levels.
  Songs are stored in your save on your device and are not part of shared level codes.

COMMUNITY FEATURED
- Community > Levels has a Featured tab: levels from the last 14 days with 3+ ratings averaging 4 stars or more.
  (Needs the updated _worker.js in this zip.)

EASY MODE (Play > Levels and Adventure, top of the screen)
- Ship and wave tunnels get 2 tiles wider. Spikes are not changed.
- Applies to built-in levels and the Adventure tower (not your own custom levels, speedruns, daily challenge or ghost races).
- A clear still counts for progress, shards and unlocking floors. Fewest-click records, ghosts and tournament entries are off while it is on.

INSTALL AS AN APP (Chrome / Edge / Android / iPhone)
- The zip now also holds manifest.webmanifest, sw.js and three icons. Upload ALL files to Cloudflare Pages together
  (unzip, then upload the folder, or upload the zip). Missing files = no install option.
- On the live https site: Chrome/Edge show an install icon in the address bar, and the home screen has an
  "Install as an app" button. After installing, Pulse Runner appears in your computer's apps, can be pinned to the taskbar/dock,
  and opens in its own window. Android Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen.
- It also opens offline (levels, story, Cube Quest etc.). Accounts, scores, chat and other online features still need internet.
- Installing does NOT work when you open pulserunner.html directly from your computer; the browser requires https.
- To force installed copies to pick up a new version, change V in sw.js (e.g. "pulserunner-v2"). Normally updates arrive on their own
  because pages are fetched network-first.

3D VIEW FIXES
- Wave: drawn as a forward-pointing dart that pitches as you climb or sink, with a glowing zigzag ribbon behind it (was a flat side-on arrow).
- Spikes: the three pyramids per spike are now drawn back to front for the camera side, so faces no longer overlap wrongly.

3D DEPTH GUIDES AND HITBOXES
- Customize > "3D depth guides" (on by default): red footprints on the floor under spikes, yellow under blocks, a dashed drop line from your cube to the floor,
  a dashed height ruler running ahead of it, and a floor square under your cube. Together they make it easier to judge how far away things are.
- Hitboxes (the button in a level) now show real 3D wireframe boxes for spikes and blocks, plus a box around your own cube, instead of flat outlines.

EASIER SHIP SECTIONS IN THE MAIN LEVELS
- In 13 of the 39 main levels (L2, L3, L5, L6, L7, L19, L24, L25, L27, L31, L37, L38, L39) every ship tunnel is now 2 tiles wider. Nothing else in those levels changed.
- Bot-checked: each of those levels is still beatable.
- Because the layout changed, the built-in bot world-record ghosts for these 13 levels were removed, and each player's own saved ghost on them is cleared once.
  Click-count records are kept. Leaderboard ghosts already stored on the server for these levels are from the old layout; reset those boards if you want clean ones.

--- VISUAL TOUCH-UP + INSTALL FIX ---
* Screens fade/slide in, home tiles stagger in, logo shimmers, nicer buttons/focus rings/scrollbars/toasts.
* In-game: pulsing horizon glow, beat-reactive ground line, drifting embers, glowing spike bases.
  All of it is off when Reduce motion / calm mode is on.
* sw.js is now v2 (hardened). If the installed app ever shows a stale/blank page, uninstall it,
  clear site data once, and reinstall from the https site. Upload ALL 8 files to Cloudflare Pages.
* NOTE: ghosts stored on the server for the 13 ship-tunnel levels are stale; reset those boards if wanted.

--- POLISH PASS 2 ---
* Blocks: diagonal sheen + corner studs. Level clear: confetti fountain. Home tiles: light sweep + glow on hover.
* Nicer input focus glow. All effects off in calm / Reduce motion mode.

--- MEGA POLISH ---
* Gradient screen titles, calmer page backdrop, cards lift with a gradient top line, glowing progress bar,
  shimmering primary buttons, staggered card entrance, animated pop-ups.
* In-game: soft light shafts drifting through the sky (plus earlier glow, embers, block sheen).
* All motion effects respect calm mode / Reduce motion; hover lift is off on touch screens.

--- ENDLESS SURGE (new mode) ---
* Home tile "Endless Surge": a run of freshly generated stages, each one longer and harder (orbs, ship, wave, saucer
  parts appear as you go). Every stage is test-played by the built-in solver so it can be beaten.
  Three lives for the whole run; a death restarts the stage. Clearing a stage pays shards (15 + 5 per stage).
* Best stage count and run count are stored on the device only (no server board). No records/ghosts are touched.
* Practice is off in this mode.

--- MOVIE GRAPHICS UPGRADE ---
* Opening movie, all 7 ending movies and the 5 chapter cutscenes now share a film-look pass: glow (bloom) on bright
  parts, soft vignette, film grain and drifting dust. Grain and dust are off in calm / Reduce motion mode (glow and vignette stay).
* It costs a little extra drawing per frame; on a very old phone the movies may look less smooth (Skip always works).

--- SHARPER + SMOOTHER ---
* The game picture used to be a fixed 960x540 image stretched to fit. It now renders at 2x (1920x1080) or 3x
  on big / high-density screens, plus a light glow pass.
* Motion: the physics still run at a fixed 120 steps per second, but the picture is now drawn between steps
  (interpolated), so on a 120/144 Hz screen the cube and camera move smoothly instead of in steps.
* Auto quality: if the device averages slower than about 38 fps, the game drops the glow first, then the extra
  resolution. The real frame rate is set by your screen (60 Hz screens show 60 fps); a web page cannot go past it.

--- INSTALL ON SAFARI AND OTHER BROWSERS ---
* New file: apple-touch-icon.png (home-screen icon for iPhone/iPad/Safari). The zip now has 9 files - upload ALL of them.
* The "Install as an app" button now detects your browser and shows the right steps:
  iPhone/iPad Safari: Share > Add to Home Screen; Safari on Mac (17+): File > Add to Dock; Chrome/Edge: address-bar install
  icon; Android: menu > Install app. Firefox on a computer cannot install web apps (use the copy download).
* New "Download a copy (works offline)" button saves pulserunner.html from the online site; it opens in any browser.
* Installing only works on the https site, never from a local file.

--- ACCOUNT FIX ---
* BUG FIXED: the Accessibility page and the Account page shared the same internal id ("accbox"), so the sign-up /
  sign-in form was drawn into the hidden Accessibility page and the Profile screen looked empty. They now use separate ids.
* The Profile screen now also says WHY accounts are off when the server part is not connected:
  - no KV storage: add a KV binding named PR_KV (Pages project > Settings > Bindings), then REDEPLOY;
  - no server file: _worker.js must sit at the top level of the repo next to index.html;
  - opened as a local file: accounts only work on the online https site.
  A "Check again" button re-tests without reloading.

--- GALAXY ATTACK (new mode) + SMARTER LEVEL AI ---
* Home tile "Galaxy Attack": a space shooter. Your ship fires automatically. Move with mouse/touch drag or arrow keys/WASD;
  Space or B drops a bomb; P or Esc pauses. Five enemy types, a mothership boss every 5th wave, 3 lives.
  Power-ups: each enemy has a 12% chance to drop one (bosses always drop 3): 40% weapon, 25% shield, 20% bomb, 15% extra life.
  Shards at the end: score/500 + 4 per wave (max 400). Best score/wave are stored on the device only (no online board).
* Level AI maker: understands more words (calm, tutorial, boss, jumpy, coin hunt, speed, memory...), has clickable example
  prompts, Enter to generate, and picks the best candidate using variety and pacing as well as bot-clearance.

--- GALAXY ATTACK: EASIER BOSS + SHIPS + PRIZE WHEEL ---
* Mothership: about 30% less health (74 at wave 5, was 120), slower and sparser shots (3-shot fan, 10-bullet ring every third volley),
  and you get a 4 second shield when it arrives.
* Hangar (under the Galaxy Attack screen): 8 ships with small perks (speed, fire rate, starting shield/weapon, smaller hitbox, 4 lives).
* Prize wheel: 150 shards per spin (shards only, no real money). Odds: common 55%, rare 30%, epic 12%, legendary 3%
  (split evenly between the ships of that rarity; the wheel segments are drawn to scale). Duplicate = 60 shards back.
  Pity: every 15th spin without an epic or legendary is guaranteed to be one. Ships are stored on this device only.

--- GALAXY ATTACK: BUDDIES (each does something different) ---
* 10 buddies bought with shards (Pebble 200, Spark 450, Twin 800, Guard 1300, Seeker 2000, Medic 3000, Magnet 4200, Blaster 6000,
  Nova 8500, Overlord 12000). Each has its own job:
  Pebble slow single shot - Spark rapid weak stream - Twin two bots firing - Guard no gun, big bullet-eating bubble -
  Seeker slow strong homing missiles - Medic no gun, heals a life ~30s and shields ~22s - Magnet no gun, pulls power-ups far,
  +6 points drop chance, +25% score - Blaster close-range five-pellet shotgun - Nova no gun, mini bomb ~22s that hits every enemy.
* Overlord does all of it at once: two bots with fast homing triple shots, bullet shield, healing, shields, magnet, bombs,
  +8 points drop chance and +35% score. In a damage test its level-1 version out-damaged every other buddy at level 5.
* Equip one at a time. Upgrade up to level 5 (cost = half the price x current level): ~15% stronger and timers ~6% quicker per level.
* Purchases of 2000+ ask you to confirm. Stored on this device only. Buddies are in Galaxy Attack only.

--- ORGANIZED HOME SCREEN ---
* Home tiles are now grouped under headings: Play, Create, Rewards and shops, Compete and friends, You.
* The two "Records" tiles are renamed to tell them apart: "Leaderboards" (online top scores) and "My Records" (your stars and best runs).

--- GALAXY ATTACK: CAMPAIGN, ENDLESS, LEADERBOARD ---
* The Galaxy Attack menu now has: Campaign (12 levels), Endless (the original wave-after-wave run) and Leaderboard.
* Campaign: levels 1-12 (3 to 8 waves each, a mothership at the end of levels 4, 8 and 12). Clear one to unlock the next.
  Stars: 3 = no lives lost, 2 = one lost, 1 = more. First clear pays 100 + 20 x level shards, plus 40 per newly earned star.
* Leaderboard: top 10 runs on this device (Endless) and your best score per level (Campaign), plus an ONLINE board
  (Endless score, Campaign total) when the server part is running and you are signed in.
  UPLOAD THE NEW _worker.js for the online board (it adds a "ga" board type). Scores are sent by the game, so they can be faked.

GALAXY ATTACK: 12 BUDDIES, STEEPER PRICES
- Buddies now cost 300 / 600 / 1,200 / 2,200 / 3,800 / 6,000 / 9,500 / 15,000 / 24,000 / 38,000 / 60,000 / 100,000 shards (each at least 1.3x the last).
- New: Frost (slows enemy bullets near it) and Laser (constant beam up the column).
- Overlord (100,000) now has everything: homing triple shots, laser, slow field, shield, heal, magnet, bombs.
- Upgrade cost = half the base price x current level, so top buddies are a long grind. Buddies already owned stay owned.

POLISH + BUG SWEEP
- Pop-up windows are now nearly opaque with a darker backdrop (text no longer shows through) and scroll if tall.
- Header is more compact on phones.
- Galaxy Attack menu no longer overflows onto the Hangar on small screens.
- Random-click fuzz test (350 clicks x 6 setups incl. corrupt/garbage/old saves, 320px wide) found no errors.

HIGHER DEFINITION
- Sunset background now renders at 960x540 (was 480x270).
- Galaxy Attack renders up to 3x pixels on sharp screens (was 2x).
- Skin/egg/wheel/car/chest preview canvases render at the screen's pixel density instead of being stretched.
- Main runner view was already up to 3x; unchanged.

GALAXY ATTACK VISUAL UPGRADE
- Ringed planet in the background, vignette, shaded enemy bodies with inner panel lines and engine trails, glowing bullet trails, ship hull highlight, glass cockpit and blinking wing lights.

NEON DEPTHS (new game mode, ~890 lines)
- Top-down roguelite: 5 floors x 5 rooms (fights, a shop or rest stop, and a boss), 8 enemy types, 5 bosses with telegraphed patterns.
- 4 weapons (Pulse Blaster, Scatter Gun, Rail Lance, Arc Coil), 21 upgrades in 3 rarities, dash with i-frames, auto-aim.
- Forge: permanent perks and weapon unlocks bought with shards. Local records only (no server changes).
- Controls: WASD/arrows or drag, Space/Shift dash, P/Esc pause, gamepad supported.

BUG SWEEP (round 2)
- Fixed: boss-intro toast could throw after leaving a level quickly.
- Fixed: Lane Rush garage crashed because its car canvases shared the data-cp attribute with custom-level Play buttons.
- Fixed: sound-preview buttons (Customize) and Story level buttons shared data-sp, so one screen's handler overwrote the other's.
- Neon Depths: point-blank enemies could not be hit, pillars could trap enemies, turrets/ranged stragglers could stall a room. All fixed.
- Fuzz test: random clicks, keys, mouse drags and touch across all screens at 6 screen sizes, no errors; no game loops left running on the home screen.

- Service worker cache bumped to v3 so installed/cached copies pick up Neon Depths.

SWITCHABLE AUTO-FIRE (Galaxy Attack and Neon Depths)
- Button under each game screen ("Auto-fire: ON/OFF") or press T. Saved in your settings.
- Off = you shoot only while holding: J, Z or K, the on-screen Fire button, or (Galaxy) holding the mouse/finger; in Neon Depths a mouse click-and-hold aims at the cursor, J/Z/K and the Fire button aim at the nearest enemy.

NEON DEPTHS UPDATE: PILOTS, SHIP CUSTOMIZING, FIRST-PERSON, HD, LEADERBOARD
- Pilots (Forge > Pilots): 8 companions (Rookie 300 ... Ace 60,000 shards), each upgradable to level 5. One flies with you per run. Ace is the strongest.
- Ship (Forge > Ship): attack colour (8 colours, weapon default, Rainbow 600 shards), ship colour, 4 hull shapes, Blast strength slider (light = faster/weaker, heavy = slower/stronger/bigger shots).
- First-person view: View button or V. Real raycast 3D room; WASD relative to where you look, mouse look (click to capture), Q/E or arrows to turn, touch: left half moves, right half looks. Auto-fire shoots what is in front of you.
- HD: canvas always renders at 2x or more (supersampled) with a soft glow pass; a quality governor lowers it automatically on slow devices.
- Leaderboard: local top runs plus online board ("nd:run"). _worker.js was updated to accept the new "nd" board kind, so re-upload it if you use the KV features.

DEMON MODE, PULSE BEAT, POWERUP NERF, EASIER FIRST-PERSON, LESS LAG
-------------------------------------------------------------------
DEMON MODE (home screen, top of the Play group, and a bar on the Levels screen)
- One switch makes every game harder and pay more. It turns Easy mode off (and Easy turns it off).
- The 39 main levels run faster: 1.0 to 1.3 times speed. Every speed was checked with the built-in
  level solver, and each level uses the highest speed (1.3, 1.2, 1.1 or 1.0) the solver could clear.
  L16 and L24 stay at 1.0 because the solver could not clear them faster.
  Assist hitboxes and Practice are off. Rewards are x3, the first Demon clear of a level pays +300.
  Fewest-click records and ghosts stay on normal speed.
- Story, Adventure, Speedruns: assist hitboxes and practice off.
- Endless Surge: 1 life instead of 3, stages start harder (solver-checked), x2 shards.
- Lane Rush: 20% faster, x2 shards, no ranked weekly run, no best-distance or car unlocks.
- Galaxy Attack: enemies have 60% more health (bosses 50%), fire faster, half the drops, 2 lives, x2 shards.
- Neon Depths: enemies have 50% more health, hits do 50% more damage, x2 shards.
- Galaxy and Depths Demon runs are not sent to the online boards.
- Not covered: Cube Quest, Time Trials, Daily, Clicker, Gamble, Arcade.

PULSE BEAT (new game, Play group)
- Four-lane rhythm game. Keys D F J K or arrow keys, or tap the lanes. Perfect and Good timing,
  combo multiplier up to x4, health bar, tempo ramps up. Demon: 150 BPM, faster fall, tighter timing.

POWERUPS NERFED
- Galaxy: drop chance 12% -> 7%, shield lasts 4s (was 8s), bombs max 2 (was 3) and do less damage,
  max 4 lives, bomb refill every 4 waves.
- Depths upgrades: smaller bonuses (damage, fire rate, crits, Fat Rounds, Overdrive, Glass Cannon,
  Phase Dash) and lower stack limits (Double Barrel 2, Piercing 3, Orbit 3, Volatile 2, Nova 1).

FIRST-PERSON (Depths) EASIER
- Gentle turn assist toward the nearest enemy when you are not turning, wider auto-aim cone,
  easier manual aim, enemy shots 20% slower, longer invulnerability after a hit.

LESS LAG
- Glow sprites are cached, Depths and Galaxy lower their own resolution and bloom when frames get slow,
  Graphics: Auto/Low switch. Tested only in headless software rendering, not on real devices.

LOOK AND FEEL POLISH
- New home hero banner with quick buttons, glass-style header that stays at the top, softer cards,
  lifted menu tiles on hover, a red Demon Mode tile under Play, tidier phone layout.

ARCADE: SAVE FOR OFFLINE
- Each arcade game has Save offline: the page copies the game's HTML, styles, scripts and images into this
  device (IndexedDB) and plays them without wifi. It only works for sites that allow other pages to read
  them (CORS); otherwise you get a message. Add a game file lets you add a downloaded .html game.
- Offline copies run in a sandbox without access to Pulse Runner's own data. Some games cannot save progress there.
- Pulse Runner itself works offline after one visit (service worker, cache v4).
- Arcade top card: "Save all games offline" (saves every linked game in one go) and "Install Pulse Runner (works offline)".

EASIER TO FIND
- The home banner now has a button for every game (Story, Adventure, Cube Quest, Speedruns, Time Trials,
  Lane Rush, Endless Surge, Galaxy Attack, Neon Depths, Pulse Beat, Arcade, Level Maker, Shop), and a bar
  that stays on screen with jump buttons to each menu section.

ARCADE: SHOWS IF A GAME CAN BE SAVED
- Each game card now says "Can be saved offline", "Cannot be saved: the site blocks copying", "Saved on this device"
  or "Cannot check without wifi". The check only asks the site whether it allows copying. Blocked games have
  the Save offline button turned off (use Add a game file instead).

ARCADE: AUTO DOWNLOAD SWITCH
- A switch at the top of Arcade. When on, every game you add is saved for offline by itself if its site allows
  copying, and games that were not saved yet are saved when you open the app with wifi. Off by default.

PROFESSIONAL LOOK PASS
- Calmer, consistent styling: solid panels with thin borders, one accent colour for primary buttons,
  tidier banner, header with a small logo mark, consistent corner radius and form fields, and a footer.

NEON GRADIENT PASS
- Gradients are back and brighter: pink to violet to cyan on the logo, banner title (slowly animated),
  gradient edge on the banner, glowing gradient buttons and tiles, glassy header and chips.

FPS COUNTER AND ADVENT CALENDAR
- FPS button in the top bar shows a small live frames-per-second and frame-time box on every screen
  (green 55+, yellow 30+, red below). It stays on until you turn it off.
- Advent Calendar (Rewards and shops, and the banner): 25 doors for December. Door N opens on December N.
  Missed doors can be opened until the end of December. Rewards grow each day (day 25 pays 1000),
  opening all 25 adds 500. It uses your device's date and starts a fresh calendar every year.

PETS (100 pets, 6 rarities)
- Pets screen (Rewards and shops, and the banner). Rarities: Common 22, Uncommon 20, Rare 20, Epic 16,
  Legendary 12, Mythic 10. Each has a colour tag; Legendary and Mythic glow, Epic and above have sparkles,
  Mythic has a shifting rainbow. Pets are drawn in code with different bodies, ears, wings, tails and marks.
- Pixel Pup 300 ◆ (20/h) up to Beat Seraph 6,500,000 ◆ (about 464,000/h). Each pays back its price in 13 to 16
  hours at level 1. Each pet upgrades to level 10 (income x5.5, each upgrade costs more). Earnings are stored for up to 6 hours until you press Collect.
- Collection bonus: +1% income per pet owned and +10% for every rarity you own completely (up to +260%).
- Filter by rarity, Owned only, and a search box. Animation runs for visible pets only; Graphics: Low slows it.
- Earnings use your device clock; moving the clock back gives nothing extra.

PET ARENA (battle mode) AND PET UPGRADES
- Pets now upgrade to level 10. A pet's level raises its income and its battle stats (+18% HP and attack per level).
- Pet Arena (Play group, and the banner): pick up to 3 pets and fight a ladder of enemy teams in auto-battles.
  Faster pets act first. Every third turn a pet uses a special move: Power Strike (double damage), Heal (35% to the
  weakest ally), Guard (shield for the team) or Burst (70% damage to all enemies). 10% critical hits.
- Each win pays 30 + 12 per stage in shards and moves you to the next stage; a loss pays nothing and you stay on the stage.
  Enemies get stronger with every stage and rarer as you climb. Stages 1 to 3 are easier.
- Speed x1/x2/x4 and Skip buttons. Demon Mode: enemies are 50% stronger and rewards are doubled.
- Fights are decided by a seeded simulation first and then played back, so Skip gives the same result.

REPLAYS FOR ALL LEVELS
- Every cleared level is recorded automatically in every mode: the 39 main levels, your own levels, Story,
  Adventure, Endless Surge, Speedruns, Remix, Daily and more. Demon runs keep their speed.
- Replays screen (Play group, and the banner): Watch, Copy code, Pin, Delete, search by level name,
  and Import a code a friend sent. The newest 60 are kept (pinned ones are never removed).
- The clear screen also has a Watch replay button. While watching you get a Speed x1/x2/x4 button and Leave.
  Ghost replays of other players get the speed button too.
- Replays store only your button presses and play back through the same game physics. Runs that used assist
  hitboxes, practice mode, Easy mode, or the monster levels that adapt to you are not recorded, because they
  could not play back the same way. Replays are saved on this device (IndexedDB), not on the server.

PULSE BEAT REBUILD + QUALITY PASS
- Pulse Beat now has 4 songs (Neon Warmup, Pulse Drive, Overclock, Endless Pulse) with fixed charts, and difficulties Practice (cannot fail), Easy, Normal, Hard.
- Custom keys: Keys button on the Pulse Beat menu, tap a lane, press a key. Duplicates swap. Arrow keys always work. Touch taps work too.
- Pause with Esc or P, beat sound toggle, grades S to D, best per song and difficulty, shards and first-clear bonus. Demon still applies (faster, tighter, double shards).
- New visuals: beat-pulsing background, gem notes, hit ripples, particles, combo flashes, early/late feedback, progress bar.
- Phone layout: header grid, floating game buttons hidden while menus are open, Depths menu room.

PULSE BEAT: ADD YOUR OWN SONGS
- On the Pulse Beat menu, press "Add your song" and pick an audio file you own (MP3, M4A, WAV, OGG; under 30 MB and 10 minutes, up to 12 songs).
- The game finds the beats in the file on your device, builds a chart for each difficulty and plays your file with it. Nothing is uploaded.
- Songs are saved in the browser, so they work offline. Use "Remove this song" to delete one.
- Spotify and YouTube are not supported: they do not give web pages access to their audio.

ARCADE: SEARCH YOUR SAVED PAGES
- The Arcade page has a "Search your saved pages" box. It searches the text of every page saved on this device (sites saved with Save offline, and files you added), with no wifi needed.
- Results show a snippet and an Open button. Pages that are not saved offline are not searched, and the box says how many were skipped.
- It cannot search the live web. Sites like google.com block being copied, and their search is made on their servers.

LOOK PASS
- Styled text boxes and drop-downs everywhere (Pets search, Arcade, Records), with a glowing focus ring.
- Cards lift on hover, buttons press down, progress bars have a gradient flow, thin themed scrollbars, gradient page titles, frosted toasts.
- Records, Speedruns and Time Trials content now lines up with the page title.
- Motion is turned off when the device asks for reduced motion.

SPIDER MODE
- New green Spider portal. As a spider you run along the floor or the ceiling. Tap to jump to the other side instantly, as in Geometry Dash.
- New ceiling spikes (red, pointing down). Floor spikes force you up, ceiling spikes force you down.
- Two new levels: Spider Nest (Hard) and Web of Lies (Insane). Both are checked by the level solver, also at Demon speed (1.2 and 1.1).
- The level maker has Spider portal and Ceiling spike tools. Random and adventure level generators can include spider sections.
- New achievement: Eight legs. The spider is drawn with legs in the 2D and 3D views and uses your skin colors.

POWER-UP AND PET BALANCE
- Galaxy Attack power-ups are weaker: 5% drop chance, shield lasts 3 seconds, weapon pickups stop at level 3, only 1 bomb can be held, and extra lives stop at 3.
- Pets cost about 40% less, earn about 50% less per hour, and leveling up costs about 33% less (cheaper steps and a gentler rise). Pets you already own keep their levels.

MORE 3D LOOK
- In the 3D view your cube is now a real 3D box with six lit faces that spins as you jump (other shapes and vehicles keep the flat picture).
- In the flat 2D view your runner has a thick extruded side for depth.
- Buttons are raised with a visible edge and press down when clicked. Cards sit on layered shadows and tilt a little when you hover over them. Reduced-motion and touch devices skip the tilt.

CUSTOM MENU COLORS
- Open Custom (the skin screen) and scroll to "Menu colors". Pick a preset (Neon, Ocean, Sunset, Forest, Candy, Crimson, Mono) or set the three accent colors and the background yourself. Reset colors restores the original look.
- The colors change buttons, titles, glows, borders and the page background, and are saved on your device.

TROLL LEVELS AND PET DUELS
- New level pieces (also in the level maker): Fake spike (harmless), Trap spike (hidden until close, then pops up and hurts), Ghost block (looks solid, you pass through), Decoy portal (does nothing), and Troll sign (taunting text). Two new levels: Troll Tower (Normal) and Absolute Troll (Insane). All checked by the solver, also at Demon speed.
- Pet Arena now has a Duels tab: 12 named rivals with their own fighting styles and team sizes, best-of-3 duels, a rating that goes up and down, win streak bonus, a first-win bonus, and a Rated match button that picks a rival near your rating. The Ladder is unchanged.

TOWERS AND MORE TROLL LEVELS
- Adventure is now "the Towers": 8 towers with a picker. Main tower (40 floors, floors 1-24 unchanged, 25-40 mix every mode and 5 WASD floors),
  Cube, Ship, UFO, Wave, Spider and Troll towers (12 floors each) and a WASD tower (15 floors, the Cube Quest levels).
- Every runner floor uses a seed checked by the built-in solver. Boss and monster floors every 4th floor. Progress is saved per tower.
- 4 new troll levels (L44-L47): 47 main levels now.

BUG CHECK AND TOWER POLISH
- Easy mode box on the Adventure screen is now one compact line (tap for details).
- Tower tabs have a colour stripe per tower; the screen scrolls to your current floor.
- "Best 0%" is hidden until you have a real best.

THE GAUNTLET
- New screen (Home tile and chip). 8 stages back to back: the hardest floor of the Cube, Ship, UFO, Wave, Spider and Troll towers, the last Cube Quest
  WASD platformer, then floor 40 of the main tower. 5 hearts for the whole run; every death costs one and restarts the stage.
- Pays 150 x stage on first clears, 2500 for the first full clear and 300 for repeats. Tracks best stage, full clears and fewest deaths.
- Easy mode on = no records and no clear bonus.

NEW SKINS AND A BETTER ADVENT CALENDAR
- Skins: new shapes (Octagon, Shield, Gem), faces (Nerd, Sleepy, Silly, Devil), trails (Heart Trail, Pixels) and patterns (Zigzag, Stars, Waves, Plaid).
- 3 outfit slots (save and load your whole look) and a "Surprise me" button that only uses what you own.
- Advent Calendar: doors 4, 7, 10, 13, 16, 19 and 22 unlock Christmas skins (Snowfall and Candy Cane trails, Santa, Elf and Snowman faces,
  Snowflake shape, Winter Night background). Those items cannot be bought. A duplicate pays 100 shards.
- Also: on-time streak bonus, milestones at 5/10/15/20 doors, countdown, "Today" marker, progress bar, "Open all ready doors" button.

MORE LEVELS
- 12 new main levels (L48-L59): two each for Cube, Ship, UFO, Wave, Spider, and two mixed finales. 59 main levels now. All solver-checked at their Demon speeds.
- Cube, Ship, UFO, Wave, Spider and Troll towers grow from 12 to 18 floors (new names, solver-checked seeds). Their tower-clear bonus now comes at floor 18.
- The Gauntlet now uses floor 18 of each tower.

CHATGPT FOR THE AI LEVEL MAKER
- Level Maker > AI level maker > "Use ChatGPT": paste your own OpenAI API key, tick Use ChatGPT, (optionally change the model, default gpt-4o-mini) and press Test.
- ChatGPT only plans the level (difficulty, length, modes and their order, pacing curve, style). The built-in builder and test bot still build the level and
  check it can be beaten. If OpenAI errors, is slow (20 s) or the key is wrong, it falls back to the built-in designer automatically.
- The key is stored only in this browser (its own storage entry), never in your save, cloud backup or exports, and is sent only to api.openai.com.
  Anyone using this browser can see it, so use a key with a spending limit and press "Forget key" on shared devices.

FREE AI MODELS FOR THE AI LEVEL MAKER
- "Use an AI model" now has a provider list: ChatGPT (OpenAI, paid), Google Gemini (free tier), Groq (free tier), Pollinations (free key),
  Ollama on this computer (free, no key) and Other (any OpenAI-compatible server). Free tiers need a free key made on the provider's site.
- Models and limits of free tiers change; the model name box can be edited. Providers that do not support JSON mode are retried without it.
- Ollama needs OLLAMA_ORIGINS set to allow this page (for example OLLAMA_ORIGINS=* ollama serve).

FREE AI FOR EVERYONE (one-time setup by you, the site owner)
- The AI level maker now defaults to "Free AI (built in)" for every player on the hosted game. Players paste nothing. If it is not set up, the game
  quietly uses the built-in designer instead, so nothing breaks.
- To switch it on: Cloudflare dashboard > your Pages project > Settings > Variables and secrets > add a SECRET named AI_KEY holding a key from
  aistudio.google.com/apikey (free tier), then redeploy. Your key stays on Cloudflare and is never sent to players' browsers.
- Optional variables: AI_MODEL (default gemini-2.5-flash), AI_BASE (any OpenAI-compatible base URL, default Google's), AI_PER_HOUR (plans per player per hour, default 12),
  AI_DAILY (total plans per day across everyone, default 1500; free tiers have their own limits, so keep this at or below them).
- Needs the existing PR_KV namespace (used for the per-player and daily limits). When a limit is hit, players are told and the built-in designer still builds the level.

TOWER II, PHONE PLAY, GRAPHICS, WEAKER HELPERS, POLISH
- Tower II (Adventure): 30 harder floors mixing every mode, WASD floors at 8, 15, 22 and 30. Unlocks after floor 24 of The Tower. Every runner floor is solver-checked.
- Ship sections in towers are easier: tunnels are widened on every tower floor that has a ship section (twice as much in the Ship Tower).
- Weaker: Galaxy power-up drops (5% to 3.5%), shield pickup 3s to 2s, all buddies slower and weaker (Overlord especially), buddy upgrades cost more,
  pets earn less (income /24 instead of /16, smaller collection bonus), and pet level growth in the Pet Arena is smaller.
- Phone: HUD moves below the game on narrow screens, Fullscreen button (locks landscape where the browser allows it), rotate tip in portrait,
  vibration on jump and death (Settings, Android), 44px touch targets, safe-area padding.
- Graphics (Customize > Settings): Auto, Low (smoothest on phones) or High (sharpest).
- Look: glass panels, depth shadows, glossy buttons and smoother screen transitions.

COPYRIGHT NOTICE
- A footer on every screen says "(c) <year> Pulse Runner. All rights reserved." with an "About and legal" section (originality, no affiliation with other games, font license, user content).
- COPYRIGHT.txt is included in the zip. To put your own name on it, replace "Pulse Runner" in the footer text of index.html and in COPYRIGHT.txt.

REALISM UPDATE
- Ships, UFOs, wave darts and spiders now use metallic hull shading (gradient, specular streak, bounce light, outline),
  animated engine flames, glass canopies, blinking UFO rim lights and jointed glowing-eye spider legs.
- Pets get studio lighting, soft depth shadows, a fur/skin grain and a rim light, plus a soft contact shadow.
- Visual only: hitboxes and gameplay are unchanged.

PETS, REALISTIC LOOK
- Pets now have realistic eyes (iris, pupil, glints, eyelid shadow), a glossy nose and mouth, fur strands and ambient shading instead of the cartoon blush and smile.

STUDY HUB, STUDY BACKGROUNDS, COOLER PETS
- New "Study Hub" on the menu: math practice (topics and 4 levels, 10-question quiz or 60-second sprint, mistake review),
  flashcard decks (add as "question | answer" lines, missed cards come back), a calculator (own parser, no eval; scientific
  functions, degrees or radians, history), a browser (iframe; only http/https; many sites such as Google and YouTube refuse to
  be shown inside other pages, so there is an Open in new tab button), a focus timer and study backgrounds.
- Study shards: +1 to +4 per right answer by level, capped at 60 a day.
- Backgrounds: Chalkboard, Notebook, Blueprint and Formulas, plus the same four as options under Custom background.
  They show in both the flat and the 3D view. Your own picture also works in 3D now.
- Pets: rarity-colored glow, glowing eyes from Epic up, an orbiting energy ring on Legendary and Mythic, rising sparks,
  embers on flame-winged pets and bubbles on fish, and a gentle breathing motion.

PET HIT TEXT AND ARENA POLISH
- Every pet has its own damage/heal text animation in the Pet Arena (17 styles: Pop, Rumble, Wave, Glitch, Slam, Ghost,
  Twirl, Pixel, Starburst, Hearts, Fire, Frost, Bubbles, Shock, Toxic, Holy, Rainbow). Flame, fish, bolt, star, gem, snake,
  halo and Mythic pets get a matching style; the rest are spread by pet. Crits and power moves are bigger.
  The attacker's style is used for hits, the healer's for heals. Fights themselves are unchanged (same seeds, same results).
- The arena idle screen previews each team pet's text. Pet cards show their text style.
- Arena look: night-sky backdrop with horizon glow and perspective floor, glowing rarity platforms under pets, rounded name
  plates with gradient health bars and shield strips, pill banners for stage and special moves.

CHAT TEXT EFFECTS AND POLISH
- Chat and DM messages can use a pet text effect (the same 17 styles as the Pet Arena). Pick it in Chat > "Message effect";
  you can choose the styles of pets you own. The effect plays once when a message arrives, and is saved with the message.
  Other players' effect names are checked against a fixed list, so nothing else can be sent through it. Calm mode and the
  system "reduce motion" setting turn the animation off.
- Polish: named shop colors, press and hover feedback, nicer dropdowns and focus glow, smooth scrolling, tidier Study Hub rows on phones.

PET SPECIES UPDATE
- Each of the 90 animals now has its own anatomy on top of the shared body: bills (duck, parrot, penguin, raven, owls and
  birds), crab claws, tentacles, antennae, stripes, a raccoon mask, wool, manes and a lion ruff, humps, scales, a cobra hood,
  shark fin and teeth, whale spout, cracked glowing stone for golems and titans, a peacock fan, crowns, tusks, whiskers and more.
- A pet draw now costs about 2 ms (the Pets screen redraws about 20 times a second, only for cards on screen).

MINI-GAME PACK
- New "Mini-Games" screen with 15 quick games: Snake, Pong, Brick Smash, Flap, 2048, Memory Match, Whack-a-Mole, Dodge,
  Minesweeper, Tic-Tac-Toe, Simon Says, Stack, Type Sprint, Reflex and Lane Dash. Keyboard, mouse and touch all work.
- Each run can earn up to 15 shards; the pack pays at most 120 shards a day. Best scores are saved with the game.

HOME SCREEN AND MINI-GAME POLISH
- New home screen: a live attract-mode hero (your cube, trail and background auto-run over spikes), a shimmering title,
  a progress strip (shards, wins, coins, pets, jumps), six big featured tiles (the Pets tile shows your rarest pet animated),
  and the old quick-link chips folded into "All modes". Calm mode and Low graphics slow the animation right down.
- Mini-games: live preview thumbnails on every card, a 3-2-1 countdown, pause (P, Esc, the button, or switching tabs), score
  pops, particle bursts, shake and confetti on a new best. Fixed Snake skipping its countdown.

SPECTATE MODE
- New "Spectate" screen (menu, or press / and search). Pick any of the built-in levels or your own, and an autopilot plays it
  while you watch. It uses your skin, trail, pet, music and 2D/3D view. Start a marathon through every level, shuffle, or
  continue after the last level you watched. Filter by difficulty, search by name, speed 1x to 8x, auto-play next.
- How it works: the same test-player that checks bot levels now records the clicks it chooses, and the replay engine plays
  them back. Routes are remembered in the browser, so a level only has to be solved once (about 0.3 to 1.4 seconds). If a
  remembered route ever stops working it is thrown away and solved again once automatically. All 59 levels were solved and
  cleared in testing.
- While watching: a controls bar under the game (previous, pause, restart, next, speed, auto-next, leave) and keys: Space pause,
  N or Right next, P or Left previous, R restart, [ and ] speed, A auto-next, V view. A "level cleared" card shows clicks, run
  time and what is next, with a 3 second countdown when auto-play is on. The card and the bar fit phones, portrait and landscape.
- Watching never counts: stats, daily challenges, coins, shards, secret finds, deaths and best percentages stay as they were.
  This also fixes the old Replays screen, which used to add jumps, coins and clicks while it played back.
- Fixed: pausing a replay while a click was held released the click on resume, which made the playback fail. Pausing during
  a replay or spectate also no longer counts toward the "Cold feet" secret.
- Fixed: Replays used a floating bar that covered the top-right buttons. It now sits under the game with the same controls.

LANE DASH (MINI-GAME) REBUILT
- Lane Dash, the last game in the Mini-Game Pack, is now a full neon highway runner instead of a bare three-lane dodge. You
  race a hover-craft in your skin colours down a 3D synthwave road: tap or press left and right to change lane, up or Space to
  jump, down to slide. Down in mid-air drops you fast and slides the moment you land.
- Three kinds of obstacle: barriers (change lane, you cannot hop them), low hurdles (jump) and low laser gates (slide).
  Coins form lines, and arcs in the air that you collect by jumping. Pick-ups: Shield (absorbs one crash), Magnet (9 seconds),
  Boost (3 seconds of speed, smashes everything in the way). Close calls, a combo multiplier up to x5 and a bonus for every
  new zone add to the score.
- Four zones of 650 m with their own sky, sun, skyline and road colours: Neon City, Sunset Strip, Frost Tunnel, Void Run, then
  the cycle repeats. The game speeds up from about 86 km/h to about 220 km/h and new obstacle patterns unlock the further you go.
- Fair by construction: every row of obstacles is generated so that a lane you can reach in time always exists, and rows that
  need a jump or a slide always get a breather before and after. A perfect autopilot played 300 different tracks for 4 minutes
  each (about 12,900 m) without crashing, and so did autopilots with a 0.1 to 0.3 second reaction delay and a limited view.
- Controls: keyboard (arrows or WASD, Space), mouse and touch (tap the left or right half to change lane, swipe up to jump,
  swipe down to slide, swipe sideways to change lane). A held key only counts once, so the keyboard repeat cannot throw you
  across the road. A jump pressed just before landing is remembered for a moment.
- Result card now shows distance, coins and close calls. Scoring changed (distance points plus bonuses), and a run now pays one
  shard per 60 points instead of per 12, still at most 15 shards a run and 120 a day. Your saved best score is kept as it was.
- Calm mode switches off screen shake, glow and speed lines; Low graphics switches off the glow. It draws in about 2 ms a frame.
- The mini-game result card no longer says "no shards left today" when you simply scored too low; it now says how many
  points a shard needs, or that the daily limit is reached.
- Phones held sideways: while a mini-game is open the header and title are hidden so the whole game fits the screen, and the
  result card sits on top of the game with the Play again button in reach. Opening a game scrolls the page to the top.

LANE DASH MOVED INTO LANE RUSH
- Lane Rush now opens with two modes: Lane Dash (the rebuilt arcade runner with slide, boost, shield, magnet and zones) and Lane Rush 3D (the existing first/third person 3D mode, garage and weekly board).
- Lane Dash is no longer in the Mini-Games list (now 14 games). Its Back and result buttons return to Lane Rush. Its best score and shard rewards are unchanged.
- No server changes: _worker.js is untouched.

LANE DASH TRUE 3D VIEW
- Lane Dash now has a real 3D renderer: a perspective camera behind the ship, shaded 3D models (ship, blocks, hurdles, laser gates, spinning coins, power-up crystals), 3D buildings and lamps, fog, banking and a wider view when boosting. The game itself (physics, scoring, patterns) is unchanged, so scores are identical in both views.
- 3D is the default. Switch with the V key, the small 3D/Classic chip in the top-right of the game, or the "Lane Dash view" buttons on the Lane Rush card. The choice is saved.
- Classic (the earlier pseudo-3D picture) is still available.

POLISH PASS (menus, mini-games, Lane Rush)
- Mini-games: all 14 older games have new art with the rules unchanged. Snake is a smooth body with eyes and an apple, Pong and Brick Smash have glowing paddles and ball trails, Flap has parallax skylines and an animated bird, 2048 has lit tiles, Memory has patterned card backs, Whack-a-Mole has a wooden board with a proper mole and bomb, Dodge has a ship with a thruster, Minesweeper has real flag and mine icons, Tic-Tac-Toe has glowing marks and a win line, Simon has glowing pads, Stack shows cut-off pieces falling plus a PERFECT flash, Type Sprint colours each letter, and Reflex has a pulsing target and round dots.
- Lane Rush now opens with a two-card mode picker (Lane Dash with a live preview and the 3D/Classic switch, and Lane Rush 3D). On phones the cards sit below the canvas.
- Every checkbox in the game is now a toggle switch, and its text sits next to it (this fixes the Accessibility screen).
- Challenges cards are wider so goals no longer wrap into narrow columns, with a gradient progress bar.
- Mini-game top bar and result card restyled; landscape phones still fit without scrolling.


PULSE ORBIT (new game mode)
---------------------------
Menu > Pulse Orbit. You fly a ship around a glowing core on four concentric rings.
 - Up/W/Right moves outward one ring, Down/S/Left moves inward. On touch, tap the
   right half of the screen to go out and the left half to go in.
 - Space/Shift or the PHASE button makes you untouchable for half a second (7 s cooldown).
 - Dodge drifting asteroids, slip through the gap in each expanding shockwave, and
   step out of the way of lasers that lock onto where you are heading.
 - Gold orbs build a combo (up to x8). Shield absorbs one hit; Slow Time slows hazards.
 - The sector changes every 30 s (four palettes, hazards ramp up). P / Esc / switching tabs pauses.
 - Rewards: 1 shard per 250 points (max 40, doubled in Demon Mode) and XP. Best score,
   runs, orbs and time are kept in the save (S.orbit). Nothing is sent to a server;
   there is no online board for this mode, and _worker.js is unchanged.
 - Behind the start card an autopilot plays a demo run.
Testing: headless Chromium only (26 checks in t466 plus the earlier regression suites).
Fairness was checked with a look-ahead autopilot, which survives well over a minute at
perfect reaction and about 1 minute with a 0.35 s delay, so waves always have a reachable gap.


PULSE ORBIT POLISH
------------------
 - Richer backdrop: drifting nebula, spokes, parallax stars, vignette, beat-pulsing rings
   and core, a faint arrow-arc showing which way you are travelling.
 - Particle effects for orbs, phase, shield break/pickup, slow time, close calls, ring hops,
   engine sparks and a death shockwave. Popups are colour-coded.
 - New HUD: rounded score and best panels, sector progress bar, shield/slow pills, phase
   button with key hint and cooldown timer, opening ring-hop hints, animated sector banner.
 - New start card (how to play and lifetime stats) and result card with a rank
   (Drifter, Pilot, Ace, Commander, Legend), stats grid and what hit you.
 - Phones: portrait puts the card under the canvas; landscape sizes the canvas to the screen.


CUSTOMIZE OVERHAUL
------------------
 - The one long page is now tabs: Look (colours, shape, face, outfits, skin studio),
   Vehicles, Trail & scene (trail, background, custom background), Sound (music, music maker,
   sound effects), Settings (menu colours, screen shake, 3D view, graphics, phone, hitboxes),
   and Show all (the old single page). The tab you last used is remembered while the page is open.
 - Bigger live preview (340 px) that stays in view while you scroll. Preview as Cube, Ship,
   UFO or Wave to see the hull and trail you picked.
 - Summary chips under the preview (shape, face, trail, scene, pattern, music), Surprise me
   and a Shop shortcut. Locked items show a lock and say what they cost or how to get them.
 - Phones: tabs scroll sideways and the preview sits above the options.
 - Screen shake moved from Sound to Settings.


SPIDER AND PER-VEHICLE CUSTOMIZING
----------------------------------
 - Spider now has its own styles (Classic, Tarantula, Widow, Crystal, Mech, Neon) and its own
   main/accent colours, like Ship, UFO and Wave. The cube is still the spider's body.
 - Every vehicle card has a Trail picker ("Same as cube" or any trail you own) and a Reset button.
   The chosen trail is used in levels and in the live preview.
 - The preview can show the Spider too. Customize menu tile text updated.

PETS DASHBOARD: FPS FIX AND POLISH
----------------------------------
 - Fixed the slowdown. Every time the Pets screen re-rendered (filter, search, sort, buy, collect)
   it started another animation loop and never stopped the old ones, so after a few clicks dozens
   of loops were redrawing pets, including ones no longer on screen. Now one loop runs at a time,
   it pauses when the tab is hidden, and it stops when you leave the screen.
 - New dashboard: collection progress, income per hour, bonus, and a stored-shards bar with Collect.
 - Sticky toolbar with rarity filters that show progress, Owned only, Sort (rarity, income, price,
   owned first) and search. Level pips and rarity glow on cards; a green outline shows what you can afford.
 - The help text now matches the real bonus rules (+0.5% per pet, +5% per complete rarity).


POWER-UP SWITCHES
-----------------
 - Each mode that has power-ups can have them turned off: Neon Depths, Galaxy Attack, Lane Dash
   and Pulse Orbit. Flip the "Power-ups: On/Off" button inside the mode (Neon Depths and Galaxy
   Attack next to Auto-fire, Lane Dash on the Lane Rush screen, Pulse Orbit on its start/result
   card), or use Customize > Settings > Power-ups, which also has All on / All off.
 - Neon Depths off: no upgrade cards (a cleared room heals one heart instead) and the Forge perks
   are ignored. Galaxy Attack off: enemies and bosses drop no power-ups. Lane Dash off: no shield,
   magnet or boost pickups spawn. Pulse Orbit off: no shield or slow-time pickups.
 - The choice is saved. It changes nothing about rewards, and Lane Rush (the first-person mode with
   the weekly board) has no power-ups, so the online board is unaffected.


APEX PETS, AND MORE POWER-UP SWITCHES
-------------------------------------
 - The top three Mythic pets are now clearly the strongest fighters: Pulse God, Beat Seraph and
   Cosmos Colossus (Apex 1, 2, 3; they are also the three highest earners). They get a battle
   bonus (x1.5, x1.4, x1.3 HP and attack) so at every level 1-10 each of them beats every other
   pet. Other pets' stats are unchanged. Apex badges show on the Pets dashboard and in the Arena
   picker, the Pets sort has a new "Battle power" option, and Arena enemies from stage 30 can
   include them too.
 - The power-up switch for Galaxy Attack (space shooter) and Neon Depths is now also on their
   menu, pause and game-over cards, not just the small button under the screen.


=== Krillion Trivia (new mode) ===
Menu tile and "All modes" chip: Krillion Trivia.
- 11 categories: Mixed, Science, Space, Geography, History, Nature, Games & tech, Arts & music, plus generated Math, Capitals and Elements.
- 421+ ready-made questions (153 hand-written; capitals and elements are asked in several forms), plus endless generated math, sequences, Roman numerals, binary and equations. Not literally a trillion: the generators give thousands of distinct variants, not billions.
- Modes: Endless run (3 lives, harder over time, shrinking timer), Quick 10, Daily 10 (same ten for everyone each day, reward once per day).
- Scoring: (100 x difficulty + speed bonus up to 50) x streak multiplier (up to x2.5).
- Lifelines, one each per run: 50/50, Skip (no penalty), +8 s. Keys: 1-4 or A-D, Enter for next.
- Rewards: Endless 1 shard per 400 points (max 40); Quick 10 = 1 per correct answer; Daily 8 + 3 per correct, first full run of the day. Doubled in Demon Mode. Also season XP.
- Stats saved in the normal save (S.trivia): best score, streak, accuracy, per-category mastery.
- Skip and 50/50 use a separate random stream so the Daily 10 stays identical for everyone.

=== Auto-deploy from GitHub ===
Not part of the zip. See deploy.yml (delivered separately): put it at .github/workflows/deploy.yml in your repo, with the contents of this zip at the repo root.

=== Krillion Trivia: Pulse Runner edition ===
New category "Pulse Runner" (second chip) with questions about this game: modes, pets (rarity, income, price, Apex pets), Orbit ranks, Demon Mode, Clicker, Story, Adventure and more. Most are built from the live game data (menu descriptions and the pet list), so they stay correct when the game changes. Mixed rounds now include about a quarter Pulse Runner questions. Daily 10 stays identical for everyone.

=== Customize preview, better backgrounds, Matrix, Circuit Board ===
- Customize preview: new "Showcase" view (default). The character is larger and centered, floats gently instead of jumping, with a spotlight, floor shadow and vignette. "Run" keeps the old scrolling run view.
- Every built-in background has more depth: Night Sky (nebula glow, shooting stars, mountains), Sunset (glowing sun, clouds, ridges, haze), City Lights (far skyline, neon glow, flying cars, haze), Synthwave (moving sun stripes, wireframe mountains, scrolling grid), Winter Night (pine forests, extra snow), Aurora (mountain silhouettes), Candy Sky (clouds, hills, sparkles), Deep Ocean (fish, seaweed, seabed), The Void (ringed planet).
- Matrix rebuilt: three depths of falling code, mirrored katakana and digits snapped to a grid, bright white heads with a glow, long fading trails with gaps, mutating glyphs, scanlines and a vignette. Glyphs are pre-drawn in a sprite sheet so it stays fast.
- New background "Circuit Board" (450 shards): glowing orange and teal traces in perspective with data pulses.
- Low graphics mode skips glows, clouds and the extra Matrix layers.

=== Pulse Browser and moving backgrounds ===
- New "Browser" mode (menu tile and All-modes chip): a Chrome-style window inside Pulse Runner with up to 8 tabs, back, forward, reload, home, an address bar with suggestions (bookmarks and history), a bookmarks bar, a history panel, a new-tab page with Pulse Runner shortcuts, and "open in a new browser tab". Keys: Alt+Left, Alt+Right, Ctrl+L.
- Limits, by design: pages are shown in a sandboxed frame, so sites that forbid being framed (Google, YouTube and many others) stay blank; use the open-in-new-tab button for those. Back and forward cover pages you open from the address bar, bookmarks or history, not links clicked inside a page. Only http and https addresses work; javascript:, file:, data: and the game's own address are refused. Words in the address bar search Wikipedia; the suggestion list also offers a DuckDuckGo search in a new tab.
- Bookmarks and history are stored on this device only, under their own key. They are not part of the Pulse Runner save, cloud backup or exports. Leaving the Browser screen closes the pages (stops any sound).
- Moving backgrounds: every built-in background now drifts with time even when the camera is still. The page behind all menus follows your chosen background (Circuit Board, Matrix, etc.) and moves. Night Sky got drifting clouds, The Void got dust and comets.
- Settings > "moving backgrounds": turn the menu-backdrop-follows-background switch off, or keep backgrounds moving even if your device asks for reduced motion (otherwise reduce-motion freezes the menu backdrop).

=== Home polish: easier-to-find game tiles ===
- "Your shortcuts" strip at the top of Home: pinned modes first (gold outline), then your most recent modes. Hidden until you pin or open something.
- Every tile has a star in its corner. Click or press Enter on it to pin or unpin (up to 8). Pins and recents are saved in the normal save.
- The section chips (Play, Mini-Games, Study, ...) stay at the top while you scroll and now highlight the section you are in; jumping to a section no longer hides its heading under the bar.
- Tiles line up: icons and text sit at the same height whatever the description length. Study Hub, Mini-Game Pack, Spectate, The Gauntlet and Demon Mode have their own icons instead of the generic play triangle.
- Pulse Orbit, Krillion Trivia and Browser show a "New" tag until you open them once.

=== Sell back (Neon Depths, Galaxy Attack) + Matrix speed-up ===
- Neon Depths > Forge has a new "Sell" tab. Every perk, weapon, pilot and the Rainbow colour you bought with shards can be sold back for 75% of everything you spent on it (upgrade levels included), one item at a time or with "Sell everything". Selling your equipped weapon puts you back on the Blaster; selling your flying pilot leaves you with no pilot. The free Blaster cannot be sold.
- Galaxy Attack has a new "Sell back" card under Buddies. Ships from the prize wheel sell for a set price by rarity (common 40, rare 90, epic 200, legendary 450 shards); buddies sell for 75% of what you spent, upgrades included. Selling the ship or buddy you are using switches you to the Scout or to no buddy. The free Scout cannot be sold. Selling is blocked while a Galaxy run is going.
- Every sale asks for a confirm first. Sold items can be bought again (or won again from the wheel). The 75% rate is the single constant SELL_RATE in the code.
- Matrix background lag: the falling-letter layers are now painted into cached strips about 16 times a second (10 in Low graphics) and slid sideways in between, instead of about 1,300 letter draws every frame. The scanlines, vignette, haze and base colour are painted once and reused. The menu backdrop redraws Matrix and Circuit Board at about 16 fps, and while either is the menu backdrop the cards stop using live blur behind them (a solid glass instead), because blur over a constantly changing picture is expensive. Graphics: Low still removes the extras.

=== Upgrade: backgrounds adapt to slow devices ===
- Graphics: Auto now also simplifies the animated backgrounds when your device cannot keep up: if the menu backdrop averages under about 30 frames per second, or the in-game quality governor has to drop the picture quality, backgrounds switch to the same simplified look as Low graphics (Matrix and Circuit Board lose their extra layers and glow, clouds and glows are skipped) and a notice says so.
- Graphics: High is never touched; Graphics: Low always uses the simple look. Picking any option in Settings > Graphics resets the automatic switch, so you can try full detail again.

=== New game mode: Pulse Defense (tower defense) ===
- Home > Pulse Defense (next to Pulse Beat). Enemies march along a neon path to your core; build turrets on the open tiles, upgrade the good ones and survive the waves.
- 3 maps (Zigzag, Spiral, Serpent), 3 difficulties (Easy, Normal, Hard), and two modes: 25 waves, or Endless where enemies keep scaling.
- 5 turrets: Pulse (fast single shots), Frost (ring that slows everything in range), Arc (chain lightning), Rail (long range, pierces a line of enemies), Mortar (splash shells). Each upgrades twice (level 3 max). Selling returns 70% of everything spent. Each turret can target First, Last, Strongest or Closest.
- 5 enemy types (Walker, Runner, Swarm, Tank, Boss every 10th wave). Calling a wave early pays +8 in-run cash; clearing a wave pays a bonus. Boss leaks cost 5 lives.
- Controls: 1-5 pick a turret, click to build, click a turret to select it, U upgrade, X sell, Space next wave, F speed (1x/2x/3x), A auto waves, P or Esc pause. Works with taps on a touch screen. Leaving the screen pauses the run and Pulse Defense offers to resume.
- Rewards: shards for waves survived (plus a win bonus and a one-time first-clear bonus per map/difficulty/mode); Demon Mode makes enemies tougher, cuts lives and cash, and doubles the payout. Bests are saved in the game save (S.td) and show on the map cards.
- Balance was checked with a scripted player over every map and difficulty (it wins Easy and Normal comfortably, Hard is close, Endless ends around wave 30), but it has not been checked by human players.

=== Update: Pulse Defense expansion ===
- 2 new turrets: Beam (a laser that locks on and does up to 4x damage the longer it stays on one target; switching target resets it) and Amp (does not shoot; speeds up the fire rate of turrets within range by +20/30/40%, the strongest nearby Amp applies, they do not stack). Keys 6 and 7.
- 2 new enemies: Armored (takes 35% less damage, except from Rail and Mortar, which ignore armor) from wave 7, and Healer (heals nearby enemies 6% of their health every second) from wave 8. Armored enemies have a white outline, healers a green cross.
- 2 new maps: Hourglass (a long route that pinches in the middle) and Bunker (a compact path looping through the middle of the map). 5 maps in total.
- Balance re-checked with the scripted player: Easy and Normal are still winnable, Hard is close, and spamming only cheap Pulse turrets no longer wins Normal.

=== New game mode: Pulse Wires (pipe puzzle) ===
- Home > Pulse Wires (next to Pulse Defense). A grid of wire tiles with one glowing source. Tap a tile to turn it clockwise (right-click or Shift+Space turns it the other way) until every tile is connected to the source. Locked tiles (padlock) cannot be turned.
- 100 levels growing from 3x3 to 9x9, with locked tiles from level 15 and extra loops from level 40, plus a daily 6x6 puzzle that is the same for everyone on a given date (20 shards once per day).
- Puzzles are generated from a seed, built from a connected tree and then scrambled, so every puzzle is solvable by construction (checked over 400 generated puzzles). Levels are the same for everyone.
- Stars: 3 stars if you finish within par plus about 20%, 2 stars within about 60% over par, otherwise 1. Using Hint caps you at 2 stars. Undo (Z), Reset (R), Hint (H), arrow keys move the cursor and Space turns a tile; on a touch screen just tap.
- Rewards: first clear of a level pays 3 + grid size shards plus 2 per extra star; improving your stars later pays 2 per extra star; replays pay nothing. Demon Mode doubles payouts. Progress is saved in the game save (S.wires). A level opens when the one before it is cleared.

=== MEGA UPDATE ===

New mode: Pulse Survivors (Home > Pulse Survivors)
- Swarm survival. Weapons fire on their own; you move (WASD, arrows, or drag like a joystick), grab gems and pick 1 of 3 upgrades at every level (keys 1-3, 2 rerolls per run).
- 5 weapons (Bolt, Orbit blades, Nova, Missiles, Lightning), 6 passives, and 5 evolutions: take a weapon to level 5 and its partner passive to level 3.
- Bosses at 2, 4 and 6 minutes, final boss at 8 minutes; beating it wins. Boss chests give a free upgrade.
- 3 heroes: Runner; Warden (unlocks after surviving 2:30); Spark (after 5:00). P or Esc pauses; leaving the screen pauses too.
- Shards for time, kills and bosses, +80 for winning; Demon Mode is tougher and pays double. Saved in S.sv.

New mode: Pulse Golf (Home > Pulse Golf)
- 18 holes of mini golf with walls, sand, water, bumpers, moving blocks, boost pads and portals. Drag back and let go to shoot, or arrows to aim / power and Space.
- Front nine, back nine, full round, or practice any single hole (practice pays nothing). 10-stroke limit per hole; water costs a stroke.
- Shards for finishing a round, more for going under par, holes in one and your first round; Demon Mode has a smaller cup, faster obstacles and double shards.
- A scripted solver finished all 18 holes in normal and Demon.

Trophies (Home > Trophies)
- 40 long-term goals across the whole game with shard rewards, claimed one at a time or all at once. They read your existing save, so earlier progress counts.

Also
- 5 new daily goals for Trivia, Pulse Defense, Pulse Wires, Survivors and Golf.
- A "Mega update" card on Home, shown until you dismiss it or open one of its links.
- Balance for the new modes was tuned with scripted players, not by human playtesting.

=== MEGA UPDATE 2 ===
- Pulse Fishing (new): hold and let go to cast (farther = deeper), press on the "!" to
  hook, then hold to reel and let go when the fish pulls. 4 waters, 40 fish, a journal
  and 4 rods. Space works too.
- Pulse Cards (new): a deck-building climb. 3 acts, 3 bosses, 30+ cards, 10 relics,
  shops and rest sites. Keys 1-9 play cards, E ends the turn. Runs are saved.
- Pulse Golf: new 9-hole course, Aurora Drift (27 holes in total).
- Pulse Survivors: two new weapons (Boomerang, Flame trail) and an easier Demon Mode.
- 7 new trophies, 2 new daily goals.

=== POLISH UPDATE ===
- Every screen has the same header: back button, the mode's icon and its name.
- Menus inside games (Golf, Defense, Survivors, Beat, Galaxy) now grow to fit instead of
  being cut off on phones.
- Tidier Home: three smaller game groups, a slim news banner and a compact phone top bar.
- Pulse Cards has a new start screen. Trophy "claim" buttons show only when claimable.
- Fixed: the Time Trials screen was blank (it clashed with Krillion Trivia).
- Fixed: the Easy mode switch in Adventure did nothing.
- Fixed: the Pause card could hide under the score bar on phones.
- Tested in a headless browser only, not on a real phone.

=== CHRISTMAS MEGA UPDATE ===
- Sleigh Run (new): hold to fly (Space or left side), drop presents down glowing
  chimneys (X or right side). 6 nights with stars, plus Endless. Towers, clouds,
  drones, gusts, present bags, hearts and a star magnet.
- Pulse Racers (new): top-down drift racing. Arrows / A D steer, hold Space while
  turning to drift and let go to boost, down brakes, P pauses. 5 tracks, 5 cars,
  a 5-race Neon Cup, best times.
- Pulse Brawl (new): knock rivals off the stage. Move A D / arrows, W or Space jumps
  (twice), J hits, hold K to smash, L dashes. 10-fight ladder and free play.
- Christmas presents on Home: one from Dec 24 and one from Dec 25, open until Dec 31
  (by the device's date). Snow on Home in December (off in low graphics or reduced motion).
- On phones the three new games use a taller, closer view with touch buttons.
- 7 new trophies and 3 new daily goals.
- Tested in a headless browser with scripted players, not on a real phone or by a person.

=== NEW GAMES MEGA UPDATE ===
- 11 new games: Core Merge, Neon Slicer, Grapple Swing, Bubble Burst, Block Fit,
  Sky Climber, Deep Drill, Blast Grid, Light Cycles, Air Hockey, Neon Hoops.
- Game Hall: four medals per game (they pay shards once), best scores, and one
  daily challenge with a streak bonus. The day follows the device's date.
- 7 new trophies and 2 new daily goals.
- Tested in a headless browser with scripted players, not on a real phone or by a person.

=== NEW YEAR UPDATE ===
- Fireworks Show (12th arcade game): burst rockets at the top of their climb and
  chain their neighbours. Black rockets are duds.
- Two players on one device: Air Hockey and Light Cycles live (P1 WASD, P2 arrows,
  touch too), plus a score duel with the same layout in every arcade game.
  Two player runs pay no shards and do not change best scores.
- New Year card on Home (26 Dec to 14 Jan, by the device's date): countdown, then a
  500 shard gift from 1 January.
- Pulse Rewind: your save's totals as a picture you can download.
- 3 new trophies and 1 new daily goal.
- Tested in a headless browser with scripted players, not on a real phone or by people.

=== PULSE WORLD UPDATE ===
- Pulse World: an open world you walk around in, with your cube and your best pet.
  Pulse Plaza plus five districts (Neon City, Frost Peaks, Ember Forge, Crystal Caves,
  Sky Gardens) joined by gates that open as you beat bosses.
- 6 boss fights, 5 quests, 45 hidden stars, 17 chests, a daily treasure, glitches to
  zap, an upgrade stall, a map with fast travel, and 25 doors into your other modes.
- Controls: WASD or arrows, Space to dash, E to use, M for the map, Esc for the menu.
  Zapping is automatic, or hold the mouse to aim. On a phone, drag to walk.
- Bosses only start when you use their stone. Demon Mode makes them tougher.
- 7 new trophies and 2 new daily goals. Progress is stored in your normal save.
- Tested in a headless browser with scripted players, not on a real phone or by a person.

=== STORY, BOSS LOOKS AND A SIMPLER START ===
- Pulse World has a story: each boss speaks before and after its fight, "Story" in the
  menu replays it, and each of the five characters has a second quest.
- Each boss drops something only it gives: 2 faces from the first two, a trail from the
  third, 2 shapes from the next two, and a face plus a trail from the last one.
  Bosses you already beat hand them over automatically.
- New players start on a short page with three steps (play a level, customize, visit
  the world), then everything opens. Existing saves never see it.
- Admins skip it: use the folded "Admin" line on that page. Admins can preview it from
  Profile with "See the new player page".
- 1 new trophy (72 in all).
- Tested in a headless browser with scripted players, not on a real phone or by a person.

=== CHALLENGE LINKS ===
"Challenge a friend" (win screen and pause menu) and "Challenge link" (Play > My levels) make a link with the level
and your score inside it. Opening it shows the challenge and starts that level. Needs the online site.
Nothing is stored on the server. Scores in a link are not verified, so someone could edit one.

=== FACE ID / TOUCH ID SIGN-IN ===
Profile > Account: log in with your password once, then the "Turn on" button. Next time use the "Log in with" button.
The buttons are named after your device
(Face ID on an iPhone, Touch ID on a Mac, Windows Hello on a PC).
Works with Face ID, fingerprint readers and Windows Hello, on the online (https) site only. Your fingerprint or face
never leaves your device; the server keeps a public key (KV keys pk:* and pkl:*). Each web address is separate, so
it must be turned on again if you move the site to a new domain. The device password lock can open with it too.
On a computer: Macs and most PCs have no face reader. "Use my phone's Face ID" shows a QR code; scan it with the
phone where Face ID is already on for this site. Both need Bluetooth on. A Windows PC with a Windows Hello camera can
use its own face sign-in: set up face recognition in Windows settings, then turn it on in the game.

=== CHAT IN PULSE WORLD ===
The Chat button (or T) opens your direct messages without leaving the world; new messages appear at the top.
It is the same public relay as the Chat screen, so names are not verified and messages are not private.

=== PULSE WORLD IN 3D ===
Pulse World now opens in a 3D view with the camera behind you. W/S (or up/down) walk, A/D (or left/right) turn,
dragging the mouse also turns. On a phone, drag up to walk and sideways to turn. The "2D view" button or V
switches back to the flat map view; your choice is remembered.

=== FIRST VISIT ===
A first-time player on the online site must create an account (or log in) before playing. People who have played on
that device before are not asked. If the account server is down or says "too many tries", a "Play for now" link
appears so nobody is locked out; they are asked again next time. The admin logs in here with the name mac and the
admin password. To see it yourself, open the site in a private window.

=== MOVIES ===
The opening, the seven endings and the five chapter movies star the player's own character, with a moving camera,
mirrored floors, word-by-word captions and a score made in the browser. With "calm" turned on, the camera stays
still and there is no shaking or flashing.

=== GAME HUB ===
Home -> Game Hub lists every game, including each mini-game on its own, with search, categories,
favorites (the same stars as on Home), recently played and a Surprise me button.

=== PASSWORDS ===
Players change their password on the account screen. If one is forgotten: sign in as admin, open Admin,
and under "Forgotten password" type the player's name. Tell them the temporary password it shows.
The admin password is only changed in Cloudflare (the ADMIN_PASSWORD secret).

=== PHOTO MODE ===
Home -> Photo Mode (or "Take a photo" in Customize): pick a shape, scene, form and pet, drag them into place,
add a frame and caption, then save the picture.

=== TAP A BEAT ===
Home -> Tap a Beat: tap any rhythm (screen or Space). It becomes a level where your taps are the jumps or flips.
It is saved with your own levels under Play, and its level code can be sent to a friend.
