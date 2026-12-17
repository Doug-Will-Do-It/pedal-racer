# Pedal Racer

Pedal Racer is a side-scrolling motocross racing game for little kids, in the spirit of Nintendo's Excitebike, made for the Fisher-Price Think & Learn Smart Cycle bike. A kid pedals to go faster, steers between lanes, jumps ramps and presses the green button for a boost.

- **Players:** a 2-year-old and a 4-year-old, so the game uses pictures, sounds and big buttons, with no reading needed.
- **Main screen:** an iPad in landscape, mounted in the bike's tablet holder, with the game opened in the free [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser. Bluefy supports Web Bluetooth, which Safari and other iPad browsers don't.
- **Backup screen:** Chrome on a 2020 MacBook Pro, which is also where the game is developed and tested. The arrow keys and spacebar work without the bike.
- **Hosting:** GitHub Pages, a static site with no server.

## Play

Once merged to `main`, the game is live at https://doug-will-do-it.github.io/pedal-racer/

Tap **Connect bike** and pick `FPDRP30` to ride with the Bike, or tap **Keyboard** to play without it.

Keyboard controls (for testing on the Mac):

- **Up arrow**: pedal (hold it down)
- **Left / right arrow**: steer one Lane left (toward the back) or right (toward the front)
- **Spacebar**: Boost (on the Bike, the green button)

## Run it on your Mac

The game is plain HTML, CSS and JavaScript, with no build step and nothing to install except Node.js (for the tests) and Python 3 (for a small local web server, already on most Macs). The browser only loads JavaScript modules from a web server, so opening `index.html` directly by double-clicking won't work.

1. Start a small local web server in this folder:

   ```sh
   python3 -m http.server 8000
   ```

2. Open http://localhost:8000/ in Chrome. Press Ctrl+C in the terminal to stop the server.

## Run the tests

```sh
node --test
```

The tests cover the race rules (speed, top speed, slowing down and stopping), which live in `src/race.js` and contain no browser code.

## How the code is laid out

- `index.html`, `style.css`: the page, which holds one canvas that fills the screen.
- `src/main.js`: the game loop. It reads the keyboard, steps the race rules and draws each frame.
- `src/race.js`: the race rules. Pure logic, tested.
- `src/keyboard.js`: keeps track of which keys are held down.
- `src/draw.js`: draws the track and rider in original retro pixel art.
- `tests/`: tests run by `node --test`.
- `.github/workflows/tests.yml`: runs the tests on every pull request.
- `.github/workflows/pages.yml`: publishes the site to GitHub Pages when `main` changes.

## Docs

- `GLOSSARY.md`: the words the project uses.
- `docs/adr/`: why key decisions were made.
- `docs/bluetooth-protocol.md`: how the bike talks over Bluetooth.

## License

MIT. See `LICENSE`.
