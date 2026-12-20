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
- [ ] Pick `FPDRP30`. The two big mode pictures appear (yellow Little Rider, red Big Rider), each a small first-person view.
- [ ] No touch buttons show during a race while the bike is connected. They're meant to show only without the bike.

## 2. Little Rider mode (tap the yellow picture)

The game is in first person (v2): you look down a dirt road toward hills and trees, with the bike's handlebars at the bottom of the screen.

- [ ] **Smoothness**: the road and trees glide smoothly, with no stutter or jerky jumps. If it stutters, tell me which iPad model it is (Settings → General → About).
- [ ] The view feels right from the bike seat: the road isn't too zoomed in or out, and the handlebars don't hide too much.

- [ ] Without pedaling, the rider rolls along on its own at a medium pace.
- [ ] Pedaling makes the rider go faster, and the yellow speed bar (top-left) fills up.
- [ ] Easy pedaling feels like a nice speed, not too slow and not crazy fast. Note how fast your kid pedals at "full speed" if the bar never fills or fills too easily.
- [ ] When pedaling stops, the rider slows back down within about a second, not instantly and not after a long delay.
- [ ] Pedaling backwards does nothing.
- [ ] Turning the real handlebars turns the drawn handlebars the same way, at the same time.
- [ ] Turning left moves the view one lane to the left, and turning right one lane to the right. Straightening up and turning again moves another lane.
  - Is left "up the screen" and right "down the screen"? If it feels backwards, tell me.
- [ ] Wooden ramps come toward you across the road, and riding over one **bounces the view up into the air** and back down. Check this isn't dizzying for your kid.
- [ ] The **green button** gives a short Boost: orange speed bar and white speed streaks at the edges.
- [ ] The engine sound plays and revs higher and louder as the rider speeds up. (It starts after the first tap.)
- [ ] At the end: a checked banner and finish line come toward you, then the Finish celebration: waves of confetti, fireworks, a big trophy, "You did it!", a party horn, a victory fanfare, a cheering crowd and firework pops.
- [ ] **Bike lights**: do the bike's lights flash during the celebration? Write down **yes or no**. This has never been tried from a browser, so either answer is useful.
- [ ] Tap **Ride again?** A new Little Rider race starts, the celebration sounds stop, and the lights stop flashing.

## 3. Big Rider mode (home button top-right, then the red picture)

- [ ] The rider doesn't move until the bike is pedaled.
- [ ] The purple-and-cyan Computer racer is visible ahead, seen from behind. It never knocks the rider over, and it waits in view if the rider stops.
- [ ] Overtaking it **in the same lane** makes it look very big for about half a second just before you pass. Tell me if that's scary or confusing.
- [ ] Puddles and hay bales come toward you in their lane and reach the front wheel as the wobble starts: the view shakes, the handlebars wiggle, dizzy stars circle, and it slows down. There's no crash and no game over.
- [ ] Steering into a free lane avoids them, and it's easy to tell which lane each one is in.
- [ ] Jumping a ramp over an obstacle avoids the wobble.
- [ ] Finish the race: you see the celebration whether you win ("You won!") or the Computer racer wins ("Great race!"). When you win, the trophy is extra-sparkly gold, bonus star bursts appear, and a gold shimmer chime plays.
- [ ] The green button on the finish screen (after a second or two) also means Ride again.

## 4. Losing and getting back the connection

- [ ] Mid-race, switch the bike off. The race pauses and a big **Reconnect** button appears.
- [ ] Switch the bike back on and tap **Reconnect**. If a list appears, pick `FPDRP30` again. The race carries on from where it was.
- [ ] Do the controls still respond normally after reconnecting? Watch for the rider changing two lanes per turn, or Boosts firing twice. That would mean double listeners.

## 5. Without the bike (touch buttons)

- [ ] Reload, tap **Keyboard**, then pick a mode. Big round touch buttons appear: ◀ and ▶ on the left, lightning and pedal on the right.
- [ ] Holding the pedal button goes faster, ◀ and ▶ change lane (and turn the drawn handlebars), and lightning Boosts.
- [ ] The buttons don't hide the road or the handlebars in an annoying way.

## 6. Screen stays on

- [ ] Leave the game open, without touching the screen, for longer than the iPad's Auto-Lock time (Settings → Display & Brightness → Auto-Lock). The screen should stay on and not dim or lock. Try it on the mode choice, during a Race and on the finish screen. Also switch to another app and back, then wait again.

## 7. Optional: the Mac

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
- whether steering is the right way round, and whether the drawn handlebars match the real ones
- whether the first-person view is smooth on the iPad
- whether the pedal speed feels right
- whether the lights flash (yes or no, in Bluefy and in Chrome)

I'll record the lights result in `docs/bluetooth-protocol.md`.
