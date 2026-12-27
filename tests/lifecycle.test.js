import assert from 'node:assert/strict';
import test from 'node:test';
import { connectIndicator } from '../lifecycle.js';

const eventTypes = {
    GENERATION_AFTER_COMMANDS: 'start',
    GENERATION_STOPPED: 'stop',
    GENERATION_ENDED: 'end',
    CHAT_CHANGED: 'chat',
};

function setup() {
    const handlers = new Map();
    const eventSource = {
        on(event, handler) { handlers.set(event, handler); },
        removeListener(event, handler) {
            if (handlers.get(event) === handler) handlers.delete(event);
        },
        emit(event, ...args) { handlers.get(event)?.(...args); },
    };
    const indicator = { hidden: false };
    const disconnect = connectIndicator(indicator, eventSource, eventTypes);
    return { indicator, eventSource, handlers, disconnect };
}

test('ordinary completion and error end events hide the waiting indicator', () => {
    const { indicator, eventSource } = setup();
    assert.equal(indicator.hidden, true);
    eventSource.emit('start', 'normal', {}, false);
    assert.equal(indicator.hidden, false);
    eventSource.emit('end');
    assert.equal(indicator.hidden, true);
    eventSource.emit('start', 'normal', {}, false);
    eventSource.emit('end');
    assert.equal(indicator.hidden, true);
});

test('stop and chat switch hide the indicator', () => {
    const { indicator, eventSource } = setup();
    eventSource.emit('start', 'swipe', {}, false);
    eventSource.emit('stop');
    assert.equal(indicator.hidden, true);
    eventSource.emit('start', 'normal', {}, false);
    eventSource.emit('chat');
    assert.equal(indicator.hidden, true);
});

test('dry runs and quiet generations do not show the indicator', () => {
    const { indicator, eventSource } = setup();
    eventSource.emit('start', 'normal', {}, true);
    assert.equal(indicator.hidden, true);
    eventSource.emit('start', 'quiet', {}, false);
    assert.equal(indicator.hidden, true);
});

test('disconnect removes listeners and hides the indicator', () => {
    const { indicator, eventSource, handlers, disconnect } = setup();
    eventSource.emit('start', 'normal', {}, false);
    disconnect();
    assert.equal(indicator.hidden, true);
    assert.equal(handlers.size, 0);
    eventSource.emit('start', 'normal', {}, false);
    assert.equal(indicator.hidden, true);
});
