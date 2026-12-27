# Nevermore — WO-001 and WO-002 preview

A small SillyTavern UI extension that shows a waiting notice during visible generation. It does not read or store chat content, call a provider, use a cloud service, or save settings. There are no runtime dependencies, timers, or polling loops.

## Compatibility and placement

Developed against SillyTavern 1.20.1, commit `591f1ebe607ef8939317be695b4c6235b98ae4fc`. This folder is an independent Git repository at `public/scripts/extensions/third-party/Nevermore/` in a clean SillyTavern checkout. SillyTavern core is unchanged. To remove the extension, disable it in Manage Extensions, then remove this folder.

For Linux installation, copy the `Nevermore` folder into `SillyTavern/public/scripts/extensions/third-party/` and restart or reload SillyTavern. No `npm install` is needed for the extension.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension metadata and lifecycle hooks |
| `index.js` | Loads the template and attaches the event listeners |
| `indicator.html` | Waiting notice markup |
| `style.css` | Static, low overhead indicator styling |
| `assets/` | Original AI-generated artwork and optimized WebP derivatives |
| `lifecycle.js` | Shared event handling for SillyTavern and the preview |
| `preview/` | Study background, local browser preview, and dependency-free server |
| `tests/` | Node built-in test runner checks |

The extension uses `SillyTavern.getContext()` and the supported event source. `GENERATION_AFTER_COMMANDS` shows the notice after slash commands are processed. Dry runs and `quiet` background generations are ignored. `GENERATION_STOPPED`, `GENERATION_ENDED`, and `CHAT_CHANGED` hide it. The disable hook removes the UI and listeners. No settings or user data are retained.

## Visual assets

`assets/nevermore-study.png` and `assets/nevermore-raven.png` are original AI-generated visuals supplied for Project Nevermore. They are retained as source assets. Local WebP derivatives reduce the study from 1,966,741 to 132,572 bytes and the displayed raven emblem from 2,565,929 to 13,662 bytes. The emblem is scaled to 192 × 192 pixels for its small display size. The study derivative retains its original 1672 × 941 dimensions.

The study is used in the standalone preview only. It does not change SillyTavern backgrounds or user settings. The preview uses `background-size: contain` on midnight charcoal, preserving the full study without distortion at different aspect ratios. The indicator uses the raven emblem with burgundy, antique gold, warm ivory, and a translucent charcoal panel. Styling uses local serif fonts and no blur, animation, or external assets.

## Open the standalone preview

1. On the Windows development laptop, open PowerShell in this `Nevermore` folder.
2. Run `node preview/server.cjs` (Node.js 20 or newer).
3. Open **http://127.0.0.1:8765/** in a browser. Use **http://127.0.0.1:8765/?show** to start with the indicator visible.
4. Click **Start**, then **Complete**, **Cancel**, or **Error**. Each ending event hides the notice. **Switch chat**, **Dry run**, and **Quiet generation** exercise the other event handling.
5. Press Ctrl+C in PowerShell to stop the server.

The preview uses simulated events and requires neither SillyTavern nor Ollama. It binds to the local computer only and serves a fixed list of preview files and optimized images.

Review screenshots at 1366 × 768, 1920 × 1080, 1440 × 900, and 1024 × 768 are in `review/`. They are local review artifacts and are excluded from Git.

## Tests

Run `node --test tests/*.test.js` in this folder. The tests cover starting, completion/error-end, stop, chat switch, dry run, quiet generation, and listener cleanup. No dependencies need to be installed.

## Known limit in SillyTavern 1.20.1

`GENERATION_ENDED` is emitted when SillyTavern hides its Stop button. An error that occurs before the Stop button appears, such as a server preflight failure, may not emit that event. If `GENERATION_AFTER_COMMANDS` has already fired, the notice can remain visible until a later stop, end, or chat change. Distinguishing an error from a successful completion is also not possible from the `GENERATION_ENDED` payload. Closing these gaps requires a lifecycle event from SillyTavern core; this extension does not patch core or infer state by watching the page.

## Sources

- [Official extension setup guide](https://docs.sillytavern.app/for-contributors/agents/extensions/)
- [Official UI extension event reference](https://docs.sillytavern.app/for-contributors/writing-extensions/#listening-to-events)
- Local target source: `public/script.js` and `public/scripts/events.js` at the commit above.

License: MIT. See `LICENSE`.
