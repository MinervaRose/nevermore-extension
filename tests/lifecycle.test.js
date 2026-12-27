import assert from 'node:assert/strict';
import test from 'node:test';
import { connectIndicator } from '../lifecycle.js';

const eventTypes = {
    GENERATION_AFTER_COMMANDS: 'start',
    STREAM_TOKEN_RECEIVED: 'stream',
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

test('first streamed token hides the waiting indicator', () => {
    const { indicator, eventSource } = setup();
    eventSource.emit('start', 'normal', {}, false);
    assert.equal(indicator.hidden, false);
    eventSource.emit('stream');
    assert.equal(indicator.hidden, true);
});

test('manual dismiss hides a stuck indicator without changing generation events', () => {
    let dismissClick;
    const button = {
        addEventListener(_type, listener) { dismissClick = listener; },
        removeEventListener(_type, listener) {
            if (dismissClick === listener) dismissClick = undefined;
        },
    };
    const indicator = { hidden: true, querySelector: () => button };
    const handlers = new Map();
    const source = {
        on(event, listener) { handlers.set(event, listener); },
        removeListener(event) { handlers.delete(event); },
    };
    const disconnect = connectIndicator(indicator, source, eventTypes);
    handlers.get('start')('normal', {}, false);
    dismissClick();
    assert.equal(indicator.hidden, true);
    handlers.get('start')('normal', {}, false);
    assert.equal(indicator.hidden, false);
    disconnect();
    assert.equal(dismissClick, undefined);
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
