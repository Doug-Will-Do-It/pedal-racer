# Host on GitHub Pages from a public repo

Web Bluetooth only works on pages served over HTTPS (or from localhost), so **Pedal Racer** needs a secure web address. We decided to host it on GitHub Pages from this public repo, which is free and serves HTTPS. Doug agreed that the code being public is fine, since nothing private is in it.

## Considered Options

- **The home Synology NAS.** Already runs StudyNest, but would need a deploy by Hermes and HTTPS set up for this site. More moving parts than a static game needs. Rejected.
- **GitHub Pages from a private repo.** Needs a paid GitHub plan. Rejected.

## Consequences

- Anyone can see the code.
- The game must be a plain static site with no server.
