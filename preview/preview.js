import { connectIndicator } from '../lifecycle.js';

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
