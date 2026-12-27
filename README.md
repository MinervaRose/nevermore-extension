# Nevermore — WO-003 review build

A small SillyTavern UI extension for literary correspondence. It does not read or store chat content, call a provider, or use a cloud service. There are no extension runtime dependencies, JavaScript timers, or polling loops.

## Compatibility and placement

Developed against SillyTavern 1.20.1, commit `591f1ebe607ef8939317be695b4c6235b98ae4fc`. This folder is an independent Git repository at `public/scripts/extensions/third-party/Nevermore/` in a clean SillyTavern checkout. SillyTavern core is unchanged. To remove the extension, disable it in Manage Extensions, then remove this folder.

For Linux installation, copy the `Nevermore` folder into `SillyTavern/public/scripts/extensions/third-party/` and restart or reload SillyTavern. No `npm install` is needed for the extension.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension metadata and lifecycle hooks |
| `index.js` | Loads the template and attaches the event listeners |
| `indicator.html` | Waiting notice markup |
| `settings.html` | Appearance opt-in control |
| `style.css` | Scoped appearance and indicator styling |
| `assets/` | Original AI-generated artwork and optimized WebP derivatives |
| `lifecycle.js` | Shared event handling for SillyTavern and the preview |
| `preview/` | Study background, local browser preview, and dependency-free server |
| `tests/` | Node built-in test runner checks |

The extension uses `SillyTavern.getContext()` and the supported event source. `GENERATION_AFTER_COMMANDS` shows the notice after slash commands are processed. Dry runs and `quiet` background generations are ignored. The first `STREAM_TOKEN_RECEIVED`, `GENERATION_STOPPED`, `GENERATION_ENDED`, or `CHAT_CHANGED` hides it. Dismiss hides a stuck notice without cancelling generation. The four phrases rotate by CSS opacity over a repeating cycle; they indicate atmosphere, not measured progress. Reduced-motion mode shows a single static phrase.

## Appearance and removal

In SillyTavern's Extensions settings, enable **Nevermore appearance** to apply the study background, serif typography, and translucent correspondence panels. On desktop, the chat uses about 40% of the viewport width; narrower windows use the available width. The chat backdrop has a 15% charcoal background opacity, while each message has a darker translucent background to keep ivory text readable. The style uses borders and typography rather than blur. It is off by default. The opt-in is saved only as `extensionSettings.nevermore.appearanceEnabled`; no SillyTavern background, chat width, or theme setting is changed. Turning the opt-in off immediately removes the appearance class and restores the current SillyTavern theme and width. Disabling the extension removes its class, indicator, settings control, and event listeners. Clean extension data removes the saved opt-in. The extension does not edit conversations.

## Visual assets

`assets/nevermore-study.png` and `assets/nevermore-raven.png` are original AI-generated visuals supplied for Project Nevermore. They are retained as source assets. Local WebP derivatives reduce the study from 1,966,741 to 132,572 bytes and the displayed raven emblem from 2,565,929 to 13,662 bytes. The emblem is scaled to 192 × 192 pixels for its small display size. The study derivative retains its original 1672 × 941 dimensions.

The study is used by the opt-in appearance and the standalone preview. Both use `background-size: contain` on midnight charcoal, preserving the full study without distortion at different aspect ratios. The indicator uses the raven emblem with burgundy, antique gold, warm ivory, and a translucent charcoal panel. Styling uses local serif fonts, no blur, and no external assets.

## Open the standalone preview

1. On the Windows development laptop, open PowerShell in this `Nevermore` folder.
2. Run `node preview/server.cjs` (Node.js 20 or newer).
3. Open **http://127.0.0.1:8765/** in a browser. Use **http://127.0.0.1:8765/?show** to start with the indicator visible.
4. Inspect the fictional conversation and input. Expand **Simulated generation controls** to use **Start**, **Stream token**, **Complete**, **Cancel**, **Error**, **Switch chat**, **Dry run**, and **Quiet generation**. **Send** also simulates a start event; the × button dismisses the notice. The **Appearance** checkbox previews the opt-in.
5. Press Ctrl+C in PowerShell to stop the server.

The preview uses simulated events and requires neither SillyTavern nor Ollama. Send only simulates the start event; it does not transmit or store input text. The server binds to the local computer only and serves a fixed list of preview files and optimized images.

WO-003 review screenshots at 375 × 812, 1024 × 768, 1366 × 768, and 1920 × 1080 are in `review/wo-003/`. The latest captures end in `-refined.png`. They are local review artifacts and are excluded from Git.

## Work-order records

`docs/work-orders/` records the original requirements, later revisions, decisions, validation, and commit references for WO-001 through WO-003. Starting with WO-004, create its record before implementation and add the outcome after validation. WO-003 remains under visual review and is uncommitted.

## Tests

Run `node --test tests/*.test.js` in this folder. The tests cover appearance opt-in and cleanup, generation events, first streamed token, manual dismiss, dry run, quiet generation, and listener cleanup. No dependencies need to be installed.

## Known limit in SillyTavern 1.20.1

`GENERATION_ENDED` is emitted when SillyTavern hides its Stop button. An error that occurs before the Stop button appears, such as a server preflight failure, may not emit that event. If `GENERATION_AFTER_COMMANDS` has already fired, the notice can remain visible until a later stream token, stop, end, chat change, or manual dismissal. Distinguishing an error from a successful completion is also not possible from the `GENERATION_ENDED` payload. Closing these gaps automatically requires a lifecycle event from SillyTavern core; this extension does not patch core or infer state by watching the page.

## Sources

- [Official extension setup guide](https://docs.sillytavern.app/for-contributors/agents/extensions/)
- [Official UI extension event reference](https://docs.sillytavern.app/for-contributors/writing-extensions/#listening-to-events)
- Local target source: `public/script.js` and `public/scripts/events.js` at the commit above.

License: MIT. See `LICENSE`.
