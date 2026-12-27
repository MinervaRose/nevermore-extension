import assert from 'node:assert/strict';
import test from 'node:test';
import { onActivate, onDisable, onClean } from '../index.js';

test('appearance opt-in applies and removes its class without changing other settings', async () => {
    const classes = new Set();
    const extensionSettings = { nevermore: { appearanceEnabled: true }, another: { enabled: true } };
    let saves = 0;
    let changeListener;
    let indicatorRemoved = false;
    let settingsRemoved = false;
    const indicator = { hidden: true, querySelector: () => null, remove: () => { indicatorRemoved = true; } };
    const toggle = {
        checked: false,
        addEventListener(_type, listener) { changeListener = listener; },
        removeEventListener() { changeListener = undefined; },
    };
    const chat = { after(element) { assert.equal(element, indicator); } };
    const settings = { insertAdjacentHTML(_position, markup) { assert.equal(markup, '<settings>'); } };
    const source = { on() {}, removeListener() {} };
    globalThis.document = {
        body: { classList: { toggle(name, enabled) {
            if (enabled) classes.add(name); else classes.delete(name);
        } } },
        createElement: () => ({ set innerHTML(_markup) {}, firstElementChild: indicator }),
        getElementById(id) {
            return {
                chat,
                extensions_settings2: settings,
                'nevermore-appearance-toggle': toggle,
                'nevermore-waiting': indicator,
                'nevermore-settings': { remove() { settingsRemoved = true; } },
            }[id];
        },
    };
    globalThis.SillyTavern = {
        getContext: () => ({
            eventSource: source,
            eventTypes: { GENERATION_AFTER_COMMANDS: 'start', STREAM_TOKEN_RECEIVED: 'stream', GENERATION_STOPPED: 'stop', GENERATION_ENDED: 'end', CHAT_CHANGED: 'chat' },
            extensionSettings,
            renderExtensionTemplateAsync: async (_name, template) => template === 'indicator' ? '<indicator>' : '<settings>',
            saveSettingsDebounced: () => saves++,
        }),
    };
    try {
        await onActivate();
        assert.equal(toggle.checked, true);
        assert.equal(classes.has('nevermore-appearance'), true);
        toggle.checked = false;
        changeListener({ currentTarget: toggle });
        assert.equal(classes.has('nevermore-appearance'), false);
        assert.deepEqual(extensionSettings, { nevermore: { appearanceEnabled: false }, another: { enabled: true } });
        assert.equal(saves, 1);
        onDisable();
        assert.equal(indicatorRemoved, true);
        assert.equal(settingsRemoved, true);
        assert.equal(changeListener, undefined);
    } finally {
        onDisable();
        delete globalThis.document;
        delete globalThis.SillyTavern;
    }
});

test('disable removes the appearance class and extension UI', () => {
    const changes = [];
    globalThis.document = {
        body: { classList: { toggle: (...args) => changes.push(args) } },
        getElementById: () => null,
    };
    try {
        onDisable();
        assert.deepEqual(changes, [['nevermore-appearance', false]]);
    } finally {
        delete globalThis.document;
    }
});

test('clean removes only Nevermore settings', () => {
    const extensionSettings = { nevermore: { appearanceEnabled: true }, another: { enabled: true } };
    let saves = 0;
    globalThis.document = {
        body: { classList: { toggle: () => {} } },
    };
    globalThis.SillyTavern = {
        getContext: () => ({ extensionSettings, saveSettingsDebounced: () => saves++ }),
    };
    try {
        onClean();
        assert.deepEqual(extensionSettings, { another: { enabled: true } });
        assert.equal(saves, 1);
    } finally {
        delete globalThis.document;
        delete globalThis.SillyTavern;
    }
});
