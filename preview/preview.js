import { connectIndicator } from '../lifecycle.js';
import { bindSoundControls, createSoundController, createSoundElements } from '../sound.js';

const eventTypes = {
    GENERATION_AFTER_COMMANDS: 'generation-after-commands',
    STREAM_TOKEN_RECEIVED: 'stream-token-received',
    GENERATION_STOPPED: 'generation-stopped',
    GENERATION_ENDED: 'generation-ended',
    CHAT_CHANGED: 'chat-changed',
};
const listeners = new Map();
const eventSource = {
    on(event, listener) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event).add(listener);
    },
    removeListener(event, listener) {
        listeners.get(event)?.delete(listener);
    },
    emit(event, ...args) {
        for (const listener of listeners.get(event) ?? []) listener(...args);
    },
};

const indicator = document.getElementById('nevermore-waiting');
const state = document.getElementById('preview-state');
connectIndicator(indicator, eventSource, eventTypes);

const SOUND_STORAGE_KEY = 'nevermore-preview-sound';
let savedSound = {};
try { savedSound = JSON.parse(localStorage.getItem(SOUND_STORAGE_KEY) || '{}'); } catch { /* Local storage may be unavailable. */ }
const { ambience, arrival } = createSoundElements();
let soundUi;
const soundController = createSoundController({
    eventSource, eventTypes, ambience, arrival, preferences: savedSound,
    onStatus: message => soundUi?.showStatus(message),
});
soundUi = bindSoundControls(document.getElementById('preview-sound-controls'), soundController, preferences => {
    try { localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(preferences)); } catch { /* Preview remains usable. */ }
});
window.addEventListener('pagehide', () => soundController.stopForPageHide());

document.getElementById('preview-appearance').addEventListener('change', (event) => {
    document.body.classList.toggle('nevermore-appearance', event.currentTarget.checked);
});

document.getElementById('preview-send').addEventListener('click', () => {
    eventSource.emit(eventTypes.GENERATION_AFTER_COMMANDS, 'normal', {}, false);
    state.textContent = 'Generation started';
});

if (new URLSearchParams(location.search).has('show')) {
    eventSource.emit(eventTypes.GENERATION_AFTER_COMMANDS, 'normal', {}, false);
    state.textContent = 'Start: indicator visible';
}

document.querySelector('.controls').addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.event;
    if (!action) return;

    switch (action) {
        case 'start':
            eventSource.emit(eventTypes.GENERATION_AFTER_COMMANDS, 'normal', {}, false);
            break;
        case 'stream':
            eventSource.emit(eventTypes.STREAM_TOKEN_RECEIVED);
            break;
        case 'complete':
            soundController.confirmSuccessfulReply();
            eventSource.emit(eventTypes.GENERATION_ENDED);
            break;
        case 'error':
            eventSource.emit(eventTypes.GENERATION_ENDED);
            break;
        case 'cancel':
            eventSource.emit(eventTypes.GENERATION_STOPPED);
            break;
        case 'chat':
            eventSource.emit(eventTypes.CHAT_CHANGED);
            break;
        case 'dry':
            eventSource.emit(eventTypes.GENERATION_AFTER_COMMANDS, 'normal', {}, true);
            break;
        case 'quiet':
            eventSource.emit(eventTypes.GENERATION_AFTER_COMMANDS, 'quiet', {}, false);
            break;
    }

    state.textContent = `${event.target.textContent}: ${indicator.hidden ? 'indicator hidden' : 'indicator visible'}`;
});
