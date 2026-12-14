# Six Down

Dominoes for four, played from the double six down to the double zero. Play solo against three computer players (Nana, Sipho and Dex), or with friends on the same Wi-Fi.

**Play it:** https://commonfarrier.github.io/six-down/

It runs in any modern browser and is built phone-first. On a phone you can install it to your home screen and play full-screen, even offline:

- **Android (Chrome):** tap **Install app** on the start screen, or use the browser menu and choose *Add to Home screen*.
- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

## Play with friends on your Wi-Fi

Up to four people can play together, each on their own phone or laptop, as long as everyone is on the same Wi-Fi. Bots take any empty seats, so two people get two bots.

1. On one computer, install [Node.js](https://nodejs.org) (version 18 or newer), download this repository, and in its folder run:

   ```
   node server.js
   ```

   It prints an address like `http://192.168.1.20:8080/`; use the one that starts with `192.168.` or `10.`, which is your Wi-Fi. On Windows, if a firewall prompt appears, allow Node.js on **private networks**, or phones can't connect. If it says the port is reserved or in use, pick another one, for example `node server.js 8090`.
2. The host opens that address, taps **Play with friends**, types a name and taps **Host a table**. The table gets a four-letter code and a QR code.
3. Everyone else joins on the same Wi-Fi, whichever way is easiest:
   - **Scan** the QR code on the host's screen with the phone camera.
   - **Tap the link** the host sends with **Share link** (WhatsApp, Messages, email, or copy it).
   - **Pick it from Open tables**: open the address, tap **Play with friends**, and every table on the Wi-Fi is listed, live.
   - **Type the code** under *or join with a code*.
4. The host taps **Start with 2 bots** (or however many seats are still empty).

Tables that have already started stay in the Open tables list while a bot still holds a seat. Tapping **Take a seat** hands you that bot's tiles and score, and you play on from there. If you leave mid-game, the bot takes the seat back.

The host's device runs the game and sends each player only their own tiles. On plain-http addresses like these, phones don't offer their built-in share sheet, so **Share link** shows its own WhatsApp, Messages, Email and Copy buttons instead. If someone's phone drops off, a bot plays their seat until they reconnect; reloading the page puts them back in their seat. If the host leaves, the table closes.

The online version at github.io doesn't have a server, so multiplayer only shows up when the game is opened from `node server.js`.

## How to play

1. **Seven rounds, counting down.** Round one opens on the 6-6, round two on the 5-5, all the way to the 0-0.
2. **Close the circle.** Whoever holds the round's double sets it in the centre. The first four plays fill its four sides, each with a tile carrying that number.
3. **Doubles unlock numbers.** Every number is locked until its double is on the table. Play the 3-3 on an end showing 3 and threes are open for everyone, on any end, for the rest of the round.
4. **If you can play, you must.** There are no hints. Drag a tile onto an end, or tap it and then the end. Put a tile on an end that can't take it, or knock while holding a tile that fits, and you get **+12 penalty points**. Your turn isn't skipped: after a mistake, the tiles that fit glow gold until you play one.
5. **Knock when nothing fits.** Knocking passes your turn for free. If everyone knocks in a row, the round is blocked and the fewest pips left wins it.
6. **Full Circle.** Play your last tile so that all four ends show the same number, with that number's double already down, and everyone else's leftover pips count double that round.
7. **Two Pair.** Go out with the four ends showing two matching pairs, like 6, 6, 2, 2, with both of those doubles already down, and everyone else's pips count double too.
8. **Lowest score wins.** The pips left in your hand are added to your score. After the 0-0 round, the lowest total is the overall winner.

## What's in here

| File | What it does |
| --- | --- |
| `index.html` | The whole game: layout, rules, computer players, sound and theme music |
| `manifest.webmanifest` | Lets phones install it as an app |
| `sw.js` | Caches the game so it works offline |
| `icons/` | Home-screen and browser icons |
| `server.js` | The local-network server for multiplayer: serves the game and passes moves between players. No dependencies |

No build step and no dependencies. To play solo locally, serve the folder with any static server, for example `python -m http.server`, then open http://localhost:8000. For multiplayer, use `node server.js` instead.
