# Testing on the bike: first real ride

Everything in Pedal Racer was tested with a pretend bike in a desktop browser. This checklist is for the first ride with the real Smart Cycle and the iPad. It takes about 15 minutes. Tick each box, and for anything that's off, note what you saw (see "What to tell me" at the end).

## Before you start

- [ ] The bike has fresh batteries and is switched on. The green button's light is on.
- [ ] The iPad is in landscape, in the bike's tablet holder, with **Bluefy** open (not Safari).
- [ ] The iPad's Bluetooth is on. In Settings → Bluefy, Bluetooth is allowed.
- [ ] The official Smart Cycle app is closed, so it isn't holding the bike's connection.
- [ ] Open https://doug-will-do-it.github.io/pedal-racer/ in Bluefy. If you've opened it before, pull down to reload so you get the latest version.

## 1. Connecting

- [ ] Tap **Connect bike**. A list appears with `FPDRP30` in it.
  - If the list is empty, or the bike shows under another name, tell me what names you see.
- [ ] Pick `FPDRP30`. The two big mode pictures appear (yellow Little Rider, red Big Rider).
- [ ] No touch buttons show during a race while the bike is connected. They're meant to show only without the bike.

## 2. Little Rider mode (tap the yellow picture)

- [ ] Without pedaling, the rider rolls along on its own at a medium pace.
- [ ] Pedaling makes the rider go faster, and the yellow speed bar (top-left) fills up.
- [ ] Easy pedaling feels like a nice speed, not too slow and not crazy fast. Note how fast your kid pedals at "full speed" if the bar never fills or fills too easily.
- [ ] When pedaling stops, the rider slows back down within about a second, not instantly and not after a long delay.
- [ ] Pedaling backwards does nothing.
- [ ] Turning the handlebars one way moves the rider up a lane, and the other way moves it down. Straightening up and turning again moves another lane.
  - Is left "up the screen" and right "down the screen"? If it feels backwards, tell me.
- [ ] The rider jumps over each ramp.
- [ ] The **green button** gives a short Boost: orange speed bar and speed streaks.
- [ ] The engine sound plays and revs higher and louder as the rider speeds up. (It starts after the first tap.)
- [ ] At the end: a checked finish line, confetti, "You did it!", and a cheer sound.
- [ ] **Bike lights**: do the bike's lights flash during the celebration? Write down **yes or no**. This has never been tried from a browser, so either answer is useful.
- [ ] Tap **Ride again?** A new Little Rider race starts, and the lights stop flashing.

## 3. Big Rider mode (home button top-right, then the red picture)

- [ ] The rider doesn't move until the bike is pedaled.
- [ ] A purple-and-cyan Computer racer rides along. It never knocks the rider over, and it waits on screen if the rider stops.
- [ ] Puddles and hay bales cause a short wobble with dizzy stars and a slow-down. There's no crash and no game over.
- [ ] Jumping a ramp over an obstacle avoids the wobble.
- [ ] Finish the race: you see the celebration whether you win ("You won!") or the Computer racer wins ("Great race!").
- [ ] The green button on the finish screen (after a second or two) also means Ride again.

## 4. Losing and getting back the connection

- [ ] Mid-race, switch the bike off. The race pauses and a big **Reconnect** button appears.
- [ ] Switch the bike back on and tap **Reconnect**. If a list appears, pick `FPDRP30` again. The race carries on from where it was.
- [ ] Do the controls still respond normally after reconnecting? Watch for the rider changing two lanes per turn, or Boosts firing twice. That would mean double listeners.

## 5. Without the bike (touch buttons)

- [ ] Reload, tap **Keyboard**, then pick a mode. Big round touch buttons appear: ▲ and ▼ on the left, lightning and pedal on the right.
- [ ] Holding the pedal button goes faster, ▲ and ▼ change lane, and lightning Boosts.
- [ ] The buttons don't hide the rider in an annoying way.

## 6. Optional: the Mac

- [ ] In Chrome on the MacBook, Connect bike works the same way, and the lights test (yes or no) gives the same result.

## What to tell me if something is off

For each problem, send:

1. **Which step** (for example "2, the handlebar steering").
2. **What you expected and what happened** ("turning left moved the rider down").
3. **Whether it happens every time** or just once.
4. For speed or feel problems: **too fast, too slow, too jumpy or too laggy**, and roughly by how much.
5. If you can, a short **screen recording** or photo.

The most useful facts from this first ride are:

- the name the bike shows in the list
- whether steering is the right way round
- whether the pedal speed feels right
- whether the lights flash (yes or no, in Bluefy and in Chrome)

I'll record the lights result in `docs/bluetooth-protocol.md`.
