# MPVerze Music website

Website for MPVerze Music (Manoj Pittala). This repository is the new home for the site while it moves off the ChatGPT site builder.

## What this is

A plain static website. It has no server and no database. Any folder of these files can be hosted as-is.

## Files

- `index.html`: the page itself
- `style.css`, `fonts.css`: layout and fonts
- `player.js`, `release.js`, `tri-vu.js`, `tri-vu.css`: the music player and page behaviour
- `catalogue.json`, `latest.json`: the song lists the page reads
- `_headers`: security headers (used by hosts that support them; GitHub Pages ignores this file)
- `assets/`: images, fonts and data files used by the page
- `.nojekyll`: an empty file that tells GitHub Pages to publish the files exactly as they are

## Hosting

- Test copy: GitHub Pages, from the `main` branch, folder `/ (root)`
- The live domain (www.mpversemusic.com) is not changed until the test copy has been checked.

## Updating

- Songs are added by hand for now. There is no automatic YouTube sync yet.
