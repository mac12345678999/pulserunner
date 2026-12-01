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

Admin account: the server treats the name "mac" with the password "canada" as the admin. A wrong password gets a warning,
a second wrong attempt bans that IP address from signing in or registering for 5 minutes. Nobody else can take the name "mac".
