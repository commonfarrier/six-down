# Six Down

Dominoes for four, played from the double six down to the double zero. You play against three computer players: Nana, Sipho and Dex.

**Play it:** https://commonfarrier.github.io/six-down/

It runs in any modern browser and is built phone-first. On a phone you can install it to your home screen and play full-screen, even offline:

- **Android (Chrome):** tap **Install app** on the start screen, or use the browser menu and choose *Add to Home screen*.
- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.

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

No build step and no dependencies. To run it locally, serve the folder with any static server, for example `python -m http.server`, then open http://localhost:8000.
