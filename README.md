# Neighbourly (shared server version)

Before, every browser had its own private copy of the database, so nobody else could see your community.
Now there is **one server and one database** that everyone connects to.

## Run it on your PC (Windows)

1. Install **Node.js 22.13 or newer** (LTS) from https://nodejs.org
2. Double-click **`start.bat`** (first run installs what it needs; needs internet once).
   Open http://localhost:3000 and sign up. The first account is a normal user.
3. Optional, make yourself admin: `npm run make-admin -- you@example.com`

## Share it with friends (temporary public link)

1. Keep the `start.bat` window open.
2. One-time: `winget install --id Cloudflare.cloudflared`
3. Double-click **`share.bat`**. It prints a link like `https://random-words.trycloudflare.com`.
4. **Open that link yourself**, sign in, open your community → `...` menu → **Invite neighbours**, and send the link or the code.
   (Invite links use the address you are browsing on. If you copy one while on `localhost`, it only works on your PC; the app warns you.)
5. Friends open the link → sign up / sign in → **Join**. Or they can use **Communities → Join with code**, or search the community name.

The link changes every time you run `share.bat`, and only works while your PC and both windows are on.
Your data lives in the `data` and `uploads` folders next to `start.bat`; back them up by copying them.
For a permanent link, host this folder on any Node host (Render, Railway, a VPS) and set `PORT`; keep `data/` on a persistent disk.

## What was added

* Real shared backend (Express + SQLite + Socket.IO) so communities, posts, chat and notifications are shared.
* **Invite links and join codes** per community (reset anytime by a moderator). Private communities can be joined by invite without approval.
* Logged-out visitors who open an invite link see "You're invited to join …", sign in, and land on the join page.
* No demo accounts are created on a real server (they had a known password). `npm run seed` adds demo data on an empty database if you want it.
* A random secret key is generated once and stored in `data/.jwt-secret`; sign-in/sign-up are rate limited.

## Tests

`npm install` then start the server on another port and run `PORT=3111 npm test`.
