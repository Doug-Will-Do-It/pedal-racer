# Pedal Racer

Pedal Racer is a first-person motocross racing game for little kids, in the spirit of classic arcade racers, made for the Fisher-Price Think & Learn Smart Cycle bike. A kid pedals to go faster, steers between lanes, jumps ramps and presses the green button for a boost.

- **Players:** a 2-year-old and a 4-year-old, so the game uses pictures, sounds and big buttons, with no reading needed.
- **Main screen:** an iPad in landscape, mounted in the bike's tablet holder, with the game opened in the free [Bluefy](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser. Bluefy supports Web Bluetooth, which Safari and other iPad browsers don't.
- **Backup screen:** Chrome on a 2020 MacBook Pro, which is also where the game is developed and tested. The arrow keys and spacebar work without the bike.
- **Hosting:** GitHub Pages, a static site with no server.

## Play

The game is live at https://doug-will-do-it.github.io/pedal-racer/

Tap **Connect bike** and pick `FPDRP30` to ride with the Bike, or tap **Keyboard** to play without it. The game is seen through the Rider's eyes: the dirt road stretches to the horizon, the handlebars at the bottom turn when you steer, and Ramps bounce the view into the air. Then pick a mode:

- **Little Rider** (yellow): the rider rolls along on its own, and pedaling makes it faster. There are ramps and no obstacles.
- **Big Rider** (red): pedal to move, steer around puddles and hay bales (bumping one causes a gentle wobble, never a crash), and race a friendly Computer racer.

Every race ends with a big **Finish celebration**, win or lose: waves of confetti, fireworks, a big bouncing trophy with twinkling stars, a party horn, a victory fanfare, a cheering crowd and firework pops. Beating the Computer racer in Big Rider adds an extra-sparkly gold trophy, bonus star bursts and a gold shimmer chime. Then **Ride again?** The small home button (top-right) goes back to the mode choice.

On the Bike: pedal to go, turn the handlebars to change lane, and press the green button to Boost. On an iPad without the Bike, big touch buttons appear: ◀ and ▶ steer, the lightning bolt Boosts, and you hold the pedal button to pedal.

For the first ride on the real bike, follow [docs/TESTING-ON-THE-BIKE.md](docs/TESTING-ON-THE-BIKE.md).

Keyboard controls (for testing on the Mac):

- **Up arrow**: pedal (hold it down)
- **Left / right arrow**: steer one Lane left or right
- **Spacebar**: Boost (on the Bike, the green button)

## Run it on your Mac

The game is plain HTML, CSS and JavaScript, with no build step and nothing to install except Node.js (for the tests) and Python 3 (for a small local web server, already on most Macs). The browser only loads JavaScript modules from a web server, so opening `index.html` directly by double-clicking won't work.

1. Start a small local web server in this folder:

   ```sh
   python3 -m http.server 8000
   ```

2. Open http://localhost:8000/ in Chrome. Press Ctrl+C in the terminal to stop the server.

Add `?track=short` to the address (for example http://localhost:8000/?track=short) for a 10-second track, handy for checking the finish.

## Run the tests

```sh
node --test
```

The tests cover everything that doesn't need a browser:
- the race rules
- the modes, Boost, Wobble and the Computer racer
- finishing and screen flow
- decoding the Bike's packets
- pedal speed smoothing and steering
- the engine-sound curve
- the touch buttons
- the Bike light commands

## How the code is laid out

- `index.html`, `style.css`: the page, which holds one canvas that fills the screen.
- `src/main.js`: the game loop and screens. It reads the inputs, steps the race rules, and draws each frame.
- Game rules (pure logic, tested):
  - `src/race.js`: the race rules, covering speed, Lanes, jumps, Boost, Wobble and the Computer racer.
  - `src/tracks.js`: where the Ramps and Obstacles go in each mode.
  - `src/game-flow.js`: which screen shows, and how you move between them.
- Inputs:
  - `src/keyboard.js`: keeps track of which keys are held down.
  - `src/touch-controls.js`: the on-screen touch buttons, which feed the keyboard tracker.
- The Bike:
  - `src/bike-link.js`: Web Bluetooth connecting, notifications, and FFF2 writes. It never touches FFF6.
  - `src/bike-protocol.js` and `src/aes.js`: decrypting and decoding the Bike's packets.
  - `src/speed-smoother.js`, `src/steering.js` and `src/bike-buttons.js`: turning raw Bike readings into pedal effort, lane changes and Boost presses.
  - `src/bike-lights.js`: encrypted light commands (best-effort).
- Drawing and sound:
  - `src/draw-first-person.js`: draws the Race through the Rider's eyes in original retro pixel art (pseudo-3D on a 2D canvas, no 3D library), plus the mode pictures.
  - `src/projection.js`, `src/camera.js`, `src/sprites.js`, `src/scenery.js` and `src/handlebars.js`: the first-person maths, all pure and tested. They cover where things land on screen, the camera's jump bounce and Wobble shake, what to draw and in what order, trees, and how far the handlebars turn.
  - `src/draw.js`: the shared pixel grid (painted small, then scaled up crisply), rectangles, and the speed bar.
  - `src/confetti.js`: the finish confetti.
  - `src/celebration.js`: the Finish celebration show (confetti waves, fireworks, trophy, stars, gold sparkle), pure and tested.
  - `src/draw-celebration.js`: draws the fireworks, trophy and stars.
  - `src/celebration-sounds.js`: the timed list of Finish celebration sounds, pure and tested.
  - `src/sounds.js` and `src/engine-sound.js`: the Finish celebration sounds and the engine sound, made live with Web Audio. There are no sound files.
- `tests/`: tests run by `node --test`.
- `.github/workflows/tests.yml`: runs the tests on every pull request.
- `.github/workflows/pages.yml`: publishes the site to GitHub Pages when `main` changes.

## Docs

- `GLOSSARY.md`: the words the project uses.
- `docs/adr/`: why key decisions were made.
- `docs/bluetooth-protocol.md`: how the bike talks over Bluetooth.
- `docs/TESTING-ON-THE-BIKE.md`: the checklist for the first real ride.

## License

MIT. See `LICENSE`.
