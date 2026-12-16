# anthro-fieldkit

An open-source, browser-based fieldwork tool for anthropology students. It is built around a case study of [Cloudflare Project Galileo](https://www.cloudflare.com/galileo/), a free security program for at-risk public-interest organizations.

## Features (MVP)

- **Fieldnotes:** capture dated notes, tag them, and search them.
- **Ethnographic map:** record actors (pseudonymized by default) and the relationships between them, shown as a simple network diagram.
- **Consent-aware records:** an actor's real name is stored only when you record explicit consent from that actor. Exports strip real names for actors without consent.
- **Local-first storage:** all data stays in your browser (localStorage). Nothing is sent to a server.
- **Export / import:** JSON backup of your project.

## Identifier check

Before saving a note, press **Check identifiers**. The tool flags likely identifiers (emails, phone numbers, websites, organization names, possible personal names and stored real names). Each one is shown with a suggested replacement. Nothing changes until you tick the ones to apply. Saving a note that still contains identifiers asks you to confirm.

The check runs entirely in the browser. It can miss identifiers and can flag ordinary text, so always read the note yourself.

## Privacy principles

1. Data stays in the browser by default.
2. Pseudonyms are generated automatically and used everywhere in the UI.
3. Real names are kept only where consent is recorded.
4. The tool never publishes or infers participant lists.

Planned: optional end-to-end encrypted sync to the user's own Google Drive (opt-in).

## Low bandwidth and offline use

- The whole app is about 18 KB, with no external scripts, fonts or images.
- A service worker caches the app shell on the first visit, so it opens offline afterwards.
- The identifier check and all note storage run in the browser and need no network.
- Not tested on real slow networks yet.

## Run locally

No build step. Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8080
```

## Deploy

The app is static, so it can be deployed to Cloudflare Pages: connect the repository, leave the build command empty, and set the output directory to `/`.

## License

MIT. See [LICENSE](LICENSE).
