# Nevermore

A small SillyTavern UI extension for literary correspondence. It does not read or store chat content, call a provider, or use a cloud service. There are no extension runtime dependencies or polling loops. Short-lived timers run only while fading optional ambience in or out.

## Compatibility and installation

Nevermore was developed against SillyTavern 1.20.1,
commit `591f1ebe607ef8939317be695b4c6235b98ae4fc`,
and successfully tested on Linux Mint XFCE with Ollama.

Compatibility with other SillyTavern versions has not
been formally verified.

### Manual installation

1. Download the Nevermore repository as a ZIP archive.
2. Extract it and rename the extracted extension folder
   to `Nevermore`, if necessary.
3. Place the folder in
   `SillyTavern/public/scripts/extensions/third-party/`.
4. Ensure that `manifest.json` is directly inside the
   Nevermore folder.
5. Restart or reload SillyTavern.
6. Open Extensions and enable the desired Nevermore options.

No additional dependencies or `npm install` are required
for the extension.

Nevermore does not modify SillyTavern core or existing
conversations. It provides the interface, not the underlying
language model or inference service.

To uninstall, disable Nevermore in Manage Extensions,
then remove its folder.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension metadata and lifecycle hooks |
| `index.js` | Loads the template and attaches the event listeners |
| `indicator.html` | Waiting notice markup |
| `settings.html` | Appearance and optional sound controls |
| `style.css` | Scoped appearance and indicator styling |
| `assets/` | Supplied AI-generated artwork and MP3s, plus optimized WebP derivatives |
| `lifecycle.js` | Shared event handling for SillyTavern and the preview |
| `sound.js` | Local playback, volume fades, and sound control bindings |
| `preview/` | Study background, local browser preview, and dependency-free server |
| `tests/` | Node built-in test runner checks |

The extension uses `SillyTavern.getContext()` and the supported event source. `GENERATION_AFTER_COMMANDS` shows the notice after slash commands are processed. Dry runs and `quiet` background generations are ignored. The first `STREAM_TOKEN_RECEIVED`, `GENERATION_STOPPED`, `GENERATION_ENDED`, or `CHAT_CHANGED` hides it. Dismiss hides a stuck notice without cancelling generation. The four phrases rotate by CSS opacity over a repeating cycle; they indicate atmosphere, not measured progress. Reduced-motion mode shows a single static phrase.

## Appearance and removal

In SillyTavern's Extensions settings, enable **Nevermore appearance** to apply the study background, serif typography, and translucent correspondence panels. On desktop, the chat uses about 40% of the viewport width; narrower windows use the available width. The chat backdrop has a 15% charcoal background opacity, while each message has a darker translucent background to keep ivory text readable. The style uses borders and typography rather than blur. It is off by default. The opt-in is saved only as `extensionSettings.nevermore.appearanceEnabled`; no SillyTavern background, chat width, or theme setting is changed. Turning the opt-in off immediately removes the appearance class and restores the current SillyTavern theme and width. Disabling the extension removes its class, indicator, settings control, and event listeners. Clean extension data removes the saved opt-in. The extension does not edit conversations.

## Visual assets

`assets/nevermore-study.png` and `assets/nevermore-raven.png` are original AI-generated visuals supplied for Project Nevermore. They are retained as source assets. Local WebP derivatives reduce the study from 1,966,741 to 132,572 bytes and the displayed raven emblem from 2,565,929 to 13,662 bytes. The emblem is scaled to 192 × 192 pixels for its small display size. The study derivative retains its original 1672 × 941 dimensions.

The study is used by the opt-in appearance and the standalone preview. Both use `background-size: contain` on midnight charcoal, preserving the full study without distortion at different aspect ratios. The indicator uses the raven emblem with burgundy, antique gold, warm ivory, and a translucent charcoal panel. Styling uses local serif fonts, no blur, and no external assets.

## Optional sound

`assets/nevermore-ambience.mp3` (348,812 bytes) and `assets/nevermore-arrival.mp3` (19,916 bytes) are AI-generated audio supplied by the user for WO-004. They are served locally as MP3 files; no audio is fetched from another source. Both sound options are off by default. In Extensions settings, **Study ambience** and **Letter arrival sound** have independent volume sliders. **Mute all sounds** overrides both without changing their saved choices. **Preview arrival sound** plays the short cue on an explicit click, even when automatic arrival is off, unless muted.

Sound preferences persist in `extensionSettings.nevermore.sound`; the standalone preview uses local browser storage. A saved ambience choice does not start playback on page load. Interact with a sound control to allow it to begin. Ambience loops at a default 20% volume and uses a short, ten-step fade only when starting or stopping. Disabling ambience fades it to silence and pauses it; disabling the extension or leaving the page stops both audio elements immediately. Playback failures leave the UI responsive and show a small status message. Volume values and mute state persist; no conversation content is involved.

SillyTavern 1.20.1 does not provide a public event that reliably distinguishes a successful visible assistant reply from an error. `GENERATION_ENDED` can follow either, and streaming errors can also emit `MESSAGE_RECEIVED`. **Automatic letter-arrival playback is therefore suppressed in the real extension.** The setting is retained for a future reliable success signal, and the explicit preview button remains usable now. The standalone preview labels **Complete** as a simulated confirmed success and plays the cue once only when Letter arrival sound is enabled and unmuted. Stream token, Cancel, Error, dry run, quiet generation, chat switch, and duplicate end events do not trigger it. This preview behavior does not imply that success is detectable in SillyTavern 1.20.1.

## Open the standalone preview

1. On the Windows development laptop, open PowerShell in this `Nevermore` folder.
2. Run `node preview/server.cjs` (Node.js 20 or newer).
3. Open **http://127.0.0.1:8765/** in a browser. Use **http://127.0.0.1:8765/?show** to start with the indicator visible.
4. Inspect the fictional conversation and input. Expand **Sound of correspondence** to enable ambience, adjust both volumes, mute, and preview the arrival cue. Expand **Simulated generation controls** to use **Start**, **Stream token**, **Complete**, **Cancel**, **Error**, **Switch chat**, **Dry run**, and **Quiet generation**. With Letter arrival sound enabled, click **Start**, then **Complete** to hear one simulated successful arrival; repeat with **Error** or **Cancel** to check silence. **Send** also simulates a start event; the × button dismisses the notice. The **Appearance** checkbox previews the opt-in.
5. Press Ctrl+C in PowerShell to stop the server.

The preview uses simulated events and requires neither SillyTavern nor Ollama. Send only simulates the start event; it does not transmit or store input text. The server binds to the local computer only and serves a fixed list of preview files, optimized images, and the two supplied MP3s.

## Work-order records

Development followed an incremental, review-driven
methodology:

- WO-001 — Generation-aware correspondence indicator
- WO-002 — Gothic visual identity
- WO-003 — Immersive literary correspondence
- WO-004 — Optional atmospheric soundscape
- WO-005 — Deployment and live validation on Linux Mint

The records in [docs/work-orders/](docs/work-orders/)
preserve requirements, revisions, engineering decisions,
validation results and known limitations.

Each implementation was reviewed and approved before
progressing to the next development stage.

## Tests

Run `node --test tests/*.test.js` in this folder. The tests cover appearance opt-in and cleanup, generation events, first streamed token, manual dismiss, dry run, quiet generation, sound opt-in, volumes, fades, mute, playback failure, event gating, and listener cleanup. No dependencies need to be installed.

## Known limit in SillyTavern 1.20.1

`GENERATION_ENDED` is emitted when SillyTavern hides its Stop button. An error that occurs before the Stop button appears, such as a server preflight failure, may not emit that event. If `GENERATION_AFTER_COMMANDS` has already fired, the notice can remain visible until a later stream token, stop, end, chat change, or manual dismissal. Distinguishing an error from a successful completion is also not possible from the `GENERATION_ENDED` payload. Closing these gaps automatically requires a lifecycle event from SillyTavern core; this extension does not patch core or infer state by watching the page.

## Sources

- [Official extension setup guide](https://docs.sillytavern.app/for-contributors/agents/extensions/)
- [Official UI extension event reference](https://docs.sillytavern.app/for-contributors/writing-extensions/#listening-to-events)
- Local target source: `public/script.js` and `public/scripts/events.js` at the commit above.

## License: MIT. See `LICENSE`.

## Credits

Nevermore was conceived and developed by MinervaRose
in collaboration with ChatGPT and Codex, combining
literary design, local AI experimentation and disciplined
AI-assisted software development.

The study background, raven emblem and audio assets
were AI-generated specifically for this project.

Inspired by the literary universe of Edgar Allan Poe.


