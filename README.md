# Six Down

Dominoes for four, played from the double six down to the double zero. Play solo against three computer players (Nana, Sipho and Dex), or with friends on the same Wi-Fi.

**Play it:** https://commonfarrier.github.io/six-down/

It runs in any modern browser and is built phone-first. On a phone you can install it to your home screen and play full-screen, even offline:

- **Android (Chrome):** tap **Install app** on the start screen, or use the browser menu and choose *Add to Home screen*.
- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

## The app

The game opens on a home screen with five tabs along the bottom:

- **Home**: play against the bots, continue a game you left, or go to Play with friends.
- **Story**: a six-chapter run from Gogo's Sunday table to the Double Six Invitational. Early heats are three rounds, the cup rounds five, and the last two the full seven. Opponents get sharper as you climb, and each chapter unlocks when you meet the one before it. Two more views sit beside the chapters: **Standings**, a circuit table where you climb past the story's fifteen characters on your best finish at each table (later tables weigh more), and **Achievements**, ten story feats such as finishing ahead of Dex, a penalty-free win, or first place at all six tables.
- **Tables**: every open table, hosting your own, and joining with a code. Your table lives here while you play.
- **Profile**: your name, the double you play under, your record, recent games and badges.
- **Settings**: music, volume, sound effects, vibration, light or dark theme, and how to play.

The home button at the top of the table takes you back without ending the game. Your name, stats and settings stay on your device.

## Play with friends online

Open https://commonfarrier.github.io/six-down/ on each phone and open the **Tables** tab. It works from anywhere, not just the same Wi-Fi, and needs no setup.

1. One person types a name and taps **Host a table**. They get a four-letter code, a QR code and a **Share link** button.
2. Friends scan the QR code, tap the shared link, pick the table from **Open tables**, or type the code.
3. The host taps **Start**. Bots play any seats nobody took, and anyone can take over a bot's seat mid-game from the Open tables list.

The host's phone runs the game. The messages between phones pass through HiveMQ's free public MQTT broker (`broker.hivemq.com`), so there's no server of our own to run. The broker is public and unencrypted inside its WebSocket connection: someone who knows how could watch a table's messages, including hands. That's fine for a friendly game, but don't use it for anything private, and expect the odd hiccup from a free service.

### At a table with friends

- **Scores are private while you play.** Each player sees only their own points, plus who won each round. When the game ends, everyone sees the full scoreboard, round by round, and the winner gets a trophy screen first.
- **Nobody holds the game up.** If a player closes the app or loses signal for 10 seconds, a bot plays their tiles until they're back. If the host goes, another player's phone takes over running the game, and a bot plays the host's seat. When the host comes back, they sit down in their own seat as a player.

## Play with friends on your Wi-Fi (no internet needed)

Up to four people can play together, each on their own phone or laptop, as long as everyone is on the same Wi-Fi. Bots take any empty seats, so two people get two bots.

1. On one computer, install [Node.js](https://nodejs.org) (version 18 or newer), download this repository, and in its folder run:

   ```
   node server.js
   ```

   It prints an address like `http://192.168.1.20:8080/`; use the one that starts with `192.168.` or `10.`, which is your Wi-Fi. On Windows, if a firewall prompt appears, allow Node.js on **private networks**, or phones can't connect. If it says the port is reserved or in use, pick another one, for example `node server.js 8090`.
2. The host opens that address, opens the **Tables** tab, types a name and taps **Host a table**. The table gets a four-letter code and a QR code.
3. Everyone else joins on the same Wi-Fi, whichever way is easiest:
   - **Scan** the QR code on the host's screen with the phone camera.
   - **Tap the link** the host sends with **Share link** (WhatsApp, Messages, email, or copy it).
   - **Pick it from Open tables**: open the address and the **Tables** tab, and every table on the Wi-Fi is listed, live.
   - **Type the code** under *or join with a code*.
4. The host taps **Start with 2 bots** (or however many seats are still empty).

Tables that have already started stay in the Open tables list while a bot still holds a seat. Tapping **Take a seat** hands you that bot's tiles and score, and you play on from there. If you leave mid-game, the bot takes the seat back.

The host's device runs the game and sends each player only their own tiles. On plain-http addresses like these, phones don't offer their built-in share sheet, so **Share link** shows its own WhatsApp, Messages, Email and Copy buttons instead. If someone's phone drops off, a bot plays their seat until they reconnect; reloading the page puts them back in their seat. If the host leaves, the table closes.

Opened from `node server.js`, the game uses that server and stays on your Wi-Fi. Opened anywhere else, like GitHub Pages, it plays online as described above.

## How to play

1. **Seven rounds, counting down.** Round one opens on the 6-6, round two on the 5-5, all the way to the 0-0.
2. **Close the circle.** Whoever holds the round's double sets it in the centre. The first four plays fill its four sides, each with a tile carrying that number.
3. **Doubles unlock numbers.** Every number is locked until its double is on the table. Play the 3-3 on an end showing 3 and threes are open for everyone, on any end, for the rest of the round.
4. **If you can play, you must.** There are no hints. Drag a tile onto an end, or tap it and then the end. Put a tile on an end that can't take it, or knock while holding a tile that fits, and you get **+12 penalty points**. Your turn isn't skipped: after a mistake, the tiles that fit glow gold until you play one.
5. **Knock when nothing fits.** Knocking passes your turn for free. If everyone knocks in a row, the round is blocked: the fewest pips left wins it, and everyone else's pips count double.
6. **22 seconds a turn, plus 2 more for every 3 tiles on the table.** If your time runs out, the game plays for you. That's free three times a round; after that, each turn that runs out also costs **+12**. Every penalty is public: everyone sees the +12, and a sad face sits on that player's score for the rest of the round.
7. **Full Circle.** Play your last tile so that all four ends show the same number, with that number's double already down, and everyone else's leftover pips count double that round.
8. **Two Pair.** Go out with the four ends showing two matching pairs, like 6, 6, 2, 2, with both of those doubles already down, and everyone else's pips count double too.
9. **Lowest score wins.** The pips left in your hand are added to your score. After the 0-0 round, the lowest total is the overall winner.

## What's in here

| File | What it does |
| --- | --- |
| `index.html` | The whole game: layout, rules, computer players, sound and theme music |
| `manifest.webmanifest` | Lets phones install it as an app |
| `sw.js` | Caches the game so it works offline |
| `icons/` | Home-screen and browser icons |
| `server.js` | Optional local-network server: serves the game and passes moves between players on one Wi-Fi, with no internet. No dependencies |

No build step and no dependencies. To play solo locally, serve the folder with any static server, for example `python -m http.server`, then open http://localhost:8000. For multiplayer, use `node server.js` instead.

## Friends

Everyone has a 6-character friend code under **Tables → Friends**. Add a friend by their code, or share yours as a link that adds you in one tap. While Six Down is open, it watches the open tables, and when a friend is at a table with a seat free, an alert slides in at the top with a **Join** button, on any screen and even during a game against the bots. The friends list shows where each friend is, too. Turn on background alerts to get a system notification while the game is in another tab or app. Alerts need Six Down to be open; nothing reaches a phone with the game closed.

## Tournaments

Run a league for any number of players under **Tables → Start a tournament**. Give it a name, choose how many games each player plays (or no limit), and whether it ends when you end it or at a set date and time. Friends join with the 5-character code or the invite link, and go into the pool.

As organiser you set up the games: **Draw random tables** shuffles everyone who is free into tables of up to four, and **Schedule a game** puts chosen players together, with an optional date and time. Each player sees their next game; the first to tap **Play now** hosts the table and the others join it, with bots filling empty seats.

Every finished game scores 3 points for 1st, 2 for 2nd and 1 for 3rd. The standings rank players by points, then wins, then lower average score, with trophies for the top three and a champion once it ends. With a game limit, only each player's first games up to that limit count.

On Wi-Fi the tournament is saved by `server.js` in `.tournaments.json`, so it survives a restart. Online it's kept on the public relay, so it carries on while the organiser is away.

## Joining a game in progress

The Tables tab lists every live table: the host's name, how many people are seated, which round it's on
(for example "Round 2 of 7, the 5-5"), and whether it can still be joined. A table takes newcomers until
the 4-4 round; from the 3-3 round on it shows as closed and the host turns joins away, on Wi-Fi and online.

Someone who joins after the start takes over a bot's seat and its tiles for the rest of that round, starting
on 0 points. In any game where that happened, everyone's final total is their best five round scores
(penalties included), so a player who missed the 6-6 and 5-5 rounds can still win.

## Learning to play

First-time players see **Learn to play** on Home: a five-step practice round on the real table, with the
opponents' moves scripted so each step sets up what it teaches. It covers closing the circle, doubles
unlocking numbers, playing on open numbers, knocking, and going out. Mistakes cost nothing there; the
coach card explains why the move was wrong and the fitting tiles glow. Skip leaves at any point.
Finishing it (or playing any game) switches Home back to Play. It can be replayed from Settings > Help >
Practice round, or from the How to play sheet. It is offline only and earns no badges.

## Readable board

Board tiles never shrink below a readable size: 28 px for a tile's short side, or 40 px with **Settings > Larger tiles**. When a long round won't fit at that size, the oldest tiles of an arm fold into a face-down stack marked **+N** next to the centre, since only the open ends matter for play. The game folds whichever arm gains the most room, and every arm keeps its open end. Tap a stack to see the whole board, then tap **Back to the open ends**.

## Publishing on CrazyGames

The game has the CrazyGames SDK built in, switched off everywhere except the CrazyGames upload, so GitHub Pages and the Wi-Fi server never load it.

Build the upload with:

```powershell
powershell -ExecutionPolicy Bypass -File .\pack-crazygames.ps1
```

That writes `dist\six-down-crazygames.zip` (index.html and icons) to upload in the CrazyGames Developer Portal. In that build:

- **Ads** are midgame ads at breaks only: starting a match, starting a story chapter, and between rounds. Solo games only, since an ad on a host's screen would stall a table of friends. CrazyGames spaces them at least three minutes apart. There are no rewarded ads: the game's rule is no hints, so there is nothing fair to reward.
- **Gameplay events**: `gameplayStart` when a round is being played, `gameplayStop` on every break, and `happytime` when you win a match or a story chapter.
- **Sound** pauses during ads and follows CrazyGames' mute setting.
- **Progress** (stats, badges, story) is saved through CrazyGames' data module, so it follows a player who logs in.
- **Online tables** share CrazyGames invite links instead of the GitHub Pages address, open from an invite straight into the join screen, and report the room to CrazyGames.
- The offline service worker and the install prompt are off.

To try it locally with CrazyGames' demo ads, open `http://localhost:8090/?cg` while `server.js` is running.
