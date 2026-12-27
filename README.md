# Nevermore — WO-001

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
| `style.css` | Static, low overhead visual styling |
| `lifecycle.js` | Shared event handling for SillyTavern and the preview |
| `preview/` | Local browser preview and dependency-free server |
| `tests/` | Node built-in test runner checks |

The extension uses `SillyTavern.getContext()` and the supported event source. `GENERATION_AFTER_COMMANDS` shows the notice after slash commands are processed. Dry runs and `quiet` background generations are ignored. `GENERATION_STOPPED`, `GENERATION_ENDED`, and `CHAT_CHANGED` hide it. The disable hook removes the UI and listeners. No settings or user data are retained.

## Open the standalone preview

1. On the Windows development laptop, open PowerShell in this `Nevermore` folder.
2. Run `node preview/server.cjs` (Node.js 20 or newer).
3. Open **http://127.0.0.1:8765/** in a browser.
4. Click **Start**, then **Complete**, **Cancel**, or **Error**. Each ending event hides the notice. **Switch chat**, **Dry run**, and **Quiet generation** exercise the other event handling.
5. Press Ctrl+C in PowerShell to stop the server.

The preview uses simulated events and requires neither SillyTavern nor Ollama. It binds to the local computer only and serves only four named files.

## Tests

Run `node --test tests/*.test.js` in this folder. The tests cover starting, completion/error-end, stop, chat switch, dry run, quiet generation, and listener cleanup. No dependencies need to be installed.

## Known limit in SillyTavern 1.20.1

`GENERATION_ENDED` is emitted when SillyTavern hides its Stop button. An error that occurs before the Stop button appears, such as a server preflight failure, may not emit that event. If `GENERATION_AFTER_COMMANDS` has already fired, the notice can remain visible until a later stop, end, or chat change. Distinguishing an error from a successful completion is also not possible from the `GENERATION_ENDED` payload. Closing these gaps requires a lifecycle event from SillyTavern core; this extension does not patch core or infer state by watching the page.

## Sources

- [Official extension setup guide](https://docs.sillytavern.app/for-contributors/agents/extensions/)
- [Official UI extension event reference](https://docs.sillytavern.app/for-contributors/writing-extensions/#listening-to-events)
- Local target source: `public/script.js` and `public/scripts/events.js` at the commit above.

License: MIT. See `LICENSE`.
