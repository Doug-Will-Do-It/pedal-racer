# A web game using Web Bluetooth, opened on the iPad in Bluefy, instead of a native iPad app

The goal is for **Pedal Racer** to run on an iPad in landscape, mounted in the **Bike**'s tablet holder, and read the **Bike**'s pedals, steering and buttons over Bluetooth. We decided to build it as a web game that uses the browser's Web Bluetooth feature, and to open it on the iPad in Bluefy, a free App Store browser that adds Web Bluetooth to the iPad. Safari and every other iPad browser lack Web Bluetooth. Chrome on a 2020 MacBook Pro is the backup screen and the development and testing target.

## Considered Options

- **Native iPad app.** Would install like any other app, but keeping it installed and working needs a paid Apple Developer account at $99 a year, or a free Apple ID where the app stops working after 7 days and must be reinstalled. Doug rejected the $99-a-year fee, and weekly reinstalls are a chore. Rejected.
- **Web game in iPad Safari.** Free and simple, but Safari cannot talk to Bluetooth devices. Rejected.
- **Web game in Chrome on the MacBook, mirrored or set beside the bike.** Works and is free, but doesn't put the screen on the bike's holder, which is the end goal. Kept as the backup.

## Consequences

- The iPad must have Bluefy installed, and the game must stay a top-level page, because Bluetooth is blocked inside an embedded page.
- The game must work well by touch, in landscape, on an iPad.
- Bluefy is a third-party app, so its Web Bluetooth support is something to check on the real iPad rather than assume.
