import assert from 'node:assert/strict';
import test from 'node:test';
import { createSoundController, normalizeSoundPreferences } from '../sound.js';

const eventTypes = {
    GENERATION_AFTER_COMMANDS: 'start',
    STREAM_TOKEN_RECEIVED: 'stream',
    GENERATION_STOPPED: 'stop',
    GENERATION_ENDED: 'end',
    CHAT_CHANGED: 'chat',
};

function setup(preferences = {}) {
    const listeners = new Map();
    const eventSource = {
        on(event, listener) { listeners.set(event, listener); },
        removeListener(event, listener) { if (listeners.get(event) === listener) listeners.delete(event); },
        emit(event, ...args) { listeners.get(event)?.(...args); },
    };
    function media() {
        return {
            paused: true, volume: 1, currentTime: 0, loop: false, plays: 0, pauses: 0,
            play() { this.plays++; this.paused = false; return Promise.resolve(); },
            pause() { this.pauses++; this.paused = true; },
        };
    }
    const ambience = media();
    const arrival = media();
    const timers = new Map();
    let timerId = 0;
    const statuses = [];
    const controller = createSoundController({
        eventSource, eventTypes, ambience, arrival, preferences,
        onStatus: message => statuses.push(message),
        schedule(callback) { const id = ++timerId; timers.set(id, callback); return id; },
        cancel(id) { timers.delete(id); },
    });
    const tickFade = () => { for (let i = 0; i < 10; i++) for (const callback of [...timers.values()]) callback(); };
    return { controller, eventSource, ambience, arrival, listeners, timers, tickFade, statuses };
}

test('preferences default off, normalize volume, and saved ambience waits for a sound-control gesture', async () => {
    assert.deepEqual(normalizeSoundPreferences(), {
        ambienceEnabled: false, arrivalEnabled: false, ambienceVolume: 20, arrivalVolume: 35, muted: false,
    });
    assert.equal(normalizeSoundPreferences({ ambienceVolume: 150, arrivalVolume: -5 }).ambienceVolume, 100);
    assert.equal(normalizeSoundPreferences({ ambienceVolume: 150, arrivalVolume: -5 }).arrivalVolume, 0);
    assert.equal(normalizeSoundPreferences(null).ambienceEnabled, false);
    const s = setup({ ambienceEnabled: true, ambienceVolume: 25 });
    assert.equal(s.ambience.plays, 0);
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    assert.equal(s.ambience.loop, true);
    assert.equal(s.ambience.plays, 1);
    s.tickFade();
    assert.equal(s.ambience.volume, 0.25);
    s.controller.updatePreferences({ ...s.controller.preferences, ambienceVolume: 40 }, true);
    assert.equal(s.ambience.volume, 0.4);
    s.controller.updatePreferences({ ...s.controller.preferences, ambienceEnabled: false }, true);
    s.tickFade();
    assert.equal(s.ambience.paused, true);
    assert.equal(s.ambience.volume, 0);
    s.controller.dispose();
});

test('master mute fades ambience out and unmute restarts it without changing independent preferences', async () => {
    const s = setup({ ambienceEnabled: true, arrivalEnabled: true, ambienceVolume: 20, arrivalVolume: 30 });
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    s.tickFade();
    s.controller.updatePreferences({ ...s.controller.preferences, muted: true }, true);
    s.tickFade();
    assert.equal(s.ambience.paused, true);
    assert.equal(s.controller.preferences.arrivalEnabled, true);
    assert.equal(s.controller.previewArrival(), false);
    s.controller.updatePreferences({ ...s.controller.preferences, muted: false }, true);
    await Promise.resolve();
    assert.equal(s.ambience.plays, 2);
    s.controller.dispose();
});

test('arrival plays once only after explicit success and generation end, never on a stream token or duplicate end', () => {
    const s = setup({ arrivalEnabled: true, arrivalVolume: 42 });
    s.eventSource.emit('start', 'normal', {}, false);
    s.eventSource.emit('stream', 'partial reply');
    assert.equal(s.arrival.plays, 0);
    s.controller.confirmSuccessfulReply();
    assert.equal(s.arrival.plays, 0);
    s.eventSource.emit('end');
    s.eventSource.emit('end');
    assert.equal(s.arrival.plays, 1);
    assert.equal(s.arrival.volume, 0.42);
    s.controller.dispose();
});

test('unconfirmed completion, cancellation, errors, dry runs, quiet generation, impersonation and chat switch stay silent', () => {
    const s = setup({ arrivalEnabled: true });
    s.eventSource.emit('start', 'normal', {}, false);
    s.eventSource.emit('end'); // Real SillyTavern exposes no reliable success result.
    s.eventSource.emit('start', 'normal', {}, false);
    s.controller.confirmSuccessfulReply();
    s.eventSource.emit('stop');
    s.eventSource.emit('end');
    s.eventSource.emit('start', 'normal', {}, false);
    s.eventSource.emit('end'); // Simulated error.
    s.eventSource.emit('start', 'normal', {}, false);
    s.controller.confirmSuccessfulReply();
    s.eventSource.emit('chat');
    s.eventSource.emit('end');
    for (const [type, dryRun] of [['normal', true], ['quiet', false], ['impersonate', false]]) {
        s.eventSource.emit('start', type, {}, dryRun);
        s.controller.confirmSuccessfulReply();
        s.eventSource.emit('end');
    }
    assert.equal(s.arrival.plays, 0);
    s.controller.dispose();
});

test('explicit preview respects mute, playback failure is reported, and cleanup stops audio and listeners', async () => {
    const s = setup({ ambienceEnabled: true });
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    s.tickFade();
    assert.equal(s.controller.previewArrival(), true);
    assert.equal(s.arrival.plays, 1);
    s.arrival.play = () => Promise.reject(new Error('autoplay blocked'));
    s.controller.previewArrival();
    await Promise.resolve();
    await Promise.resolve();
    assert.match(s.statuses.at(-1), /could not play/);
    s.controller.dispose();
    assert.equal(s.ambience.paused, true);
    assert.equal(s.arrival.paused, true);
    assert.equal(s.listeners.size, 0);
    assert.equal(s.timers.size, 0);
    s.eventSource.emit('start', 'normal', {}, false);
    s.controller.confirmSuccessfulReply();
    s.eventSource.emit('end');
    assert.equal(s.arrival.plays, 1);
});

test('ambience playback failure is nonfatal and pagehide stops playback without losing saved choices', async () => {
    const s = setup({ ambienceEnabled: true, arrivalEnabled: true });
    s.ambience.play = () => Promise.reject(new Error('autoplay blocked'));
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    await Promise.resolve();
    assert.match(s.statuses.at(-1), /could not play/);
    s.ambience.play = () => { s.ambience.plays++; s.ambience.paused = false; return Promise.resolve(); };
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    s.tickFade();
    s.controller.stopForPageHide();
    assert.equal(s.ambience.paused, true);
    assert.equal(s.arrival.paused, true);
    assert.equal(s.controller.preferences.ambienceEnabled, true);
    s.controller.updatePreferences(s.controller.preferences, false);
    assert.equal(s.ambience.plays, 1);
    s.controller.updatePreferences(s.controller.preferences, true);
    await Promise.resolve();
    assert.equal(s.ambience.plays, 2);
    s.controller.dispose();
});
