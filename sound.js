export const DEFAULT_SOUND_PREFERENCES = Object.freeze({
    ambienceEnabled: false,
    arrivalEnabled: false,
    ambienceVolume: 20,
    arrivalVolume: 35,
    muted: false,
});

export function normalizeSoundPreferences(value = {}) {
    if (!value || typeof value !== 'object') value = {};
    const volume = (number, fallback) => Number.isFinite(Number(number))
        ? Math.max(0, Math.min(100, Number(number))) : fallback;
    return {
        ambienceEnabled: value.ambienceEnabled === true,
        arrivalEnabled: value.arrivalEnabled === true,
        ambienceVolume: volume(value.ambienceVolume, DEFAULT_SOUND_PREFERENCES.ambienceVolume),
        arrivalVolume: volume(value.arrivalVolume, DEFAULT_SOUND_PREFERENCES.arrivalVolume),
        muted: value.muted === true,
    };
}

export function createSoundElements() {
    const ambience = new Audio();
    ambience.preload = 'none';
    ambience.src = new URL('./assets/nevermore-ambience.mp3', import.meta.url).href;
    ambience.loop = true;
    const arrival = new Audio();
    arrival.preload = 'none';
    arrival.src = new URL('./assets/nevermore-arrival.mp3', import.meta.url).href;
    return { ambience, arrival };
}

/** Local audio only. A successful reply must be explicitly confirmed by a reliable caller. */
export function createSoundController({ eventSource, eventTypes, ambience, arrival, preferences, onStatus = () => {},
    schedule = setInterval, cancel = clearInterval }) {
    let prefs = normalizeSoundPreferences(preferences);
    let gestureAllowed = false;
    let disposed = false;
    let activeReply = false;
    let confirmedSuccess = false;
    let fadeId = null;
    let fadeStep = 0;
    let fadeStart = 0;
    let fadeTarget = 0;
    let pauseAfterFade = false;

    ambience.loop = true;
    ambience.volume = 0;
    arrival.volume = prefs.arrivalVolume / 100;

    function clearFade() {
        if (fadeId !== null) cancel(fadeId);
        fadeId = null;
    }

    function stopArrival() {
        arrival.pause();
        arrival.currentTime = 0;
    }

    function fadeTo(target, thenPause) {
        clearFade();
        fadeStep = 0;
        fadeStart = ambience.volume;
        fadeTarget = target;
        pauseAfterFade = thenPause;
        if (fadeStart === target) {
            if (thenPause) ambience.pause();
            return;
        }
        fadeId = schedule(() => {
            fadeStep++;
            ambience.volume = fadeStart + (fadeTarget - fadeStart) * Math.min(fadeStep / 10, 1);
            if (fadeStep >= 10) {
                clearFade();
                if (pauseAfterFade) ambience.pause();
            }
        }, 60);
    }

    function wantsAmbience() {
        return !disposed && gestureAllowed && prefs.ambienceEnabled && !prefs.muted;
    }

    function syncAmbience() {
        if (!wantsAmbience()) {
            if (!ambience.paused) fadeTo(0, true);
            return;
        }
        const target = prefs.ambienceVolume / 100;
        if (!ambience.paused) {
            clearFade();
            ambience.volume = target;
            return;
        }
        ambience.volume = 0;
        try {
            Promise.resolve(ambience.play()).then(() => {
                if (wantsAmbience()) fadeTo(target, false);
                else ambience.pause();
            }).catch(() => {
                ambience.pause();
                if (!disposed) onStatus('Ambience could not play. Use a sound control to try again.');
            });
        } catch {
            ambience.pause();
            onStatus('Ambience could not play. Use a sound control to try again.');
        }
    }

    function playArrival(forcePreview = false) {
        if (disposed || prefs.muted || (!forcePreview && !prefs.arrivalEnabled)) return false;
        stopArrival();
        arrival.volume = prefs.arrivalVolume / 100;
        try {
            Promise.resolve(arrival.play()).catch(() => {
                stopArrival();
                if (!disposed) onStatus('Arrival sound could not play. Use Preview arrival sound to try again.');
            });
            return true;
        } catch {
            stopArrival();
            onStatus('Arrival sound could not play. Use Preview arrival sound to try again.');
            return false;
        }
    }

    const start = (type, _options, dryRun) => {
        activeReply = !dryRun && type !== 'quiet' && type !== 'impersonate';
        confirmedSuccess = false;
    };
    const stop = () => {
        activeReply = false;
        confirmedSuccess = false;
        stopArrival();
    };
    const end = () => {
        if (activeReply && confirmedSuccess) playArrival();
        activeReply = false;
        confirmedSuccess = false;
    };
    const listeners = [
        [eventTypes.GENERATION_AFTER_COMMANDS, start],
        [eventTypes.GENERATION_STOPPED, stop],
        [eventTypes.GENERATION_ENDED, end],
        [eventTypes.CHAT_CHANGED, stop],
    ];
    for (const [event, listener] of listeners) eventSource.on(event, listener);

    return {
        get preferences() { return { ...prefs }; },
        updatePreferences(next, userInteraction = false) {
            if (disposed) return;
            prefs = normalizeSoundPreferences(next);
            if (userInteraction) gestureAllowed = true;
            arrival.volume = prefs.arrivalVolume / 100;
            if (prefs.muted || !prefs.arrivalEnabled) stopArrival();
            syncAmbience();
        },
        previewArrival() { return playArrival(true); },
        confirmSuccessfulReply() { if (activeReply) confirmedSuccess = true; },
        stopForPageHide() {
            clearFade();
            ambience.pause();
            ambience.currentTime = 0;
            ambience.volume = 0;
            stopArrival();
            gestureAllowed = false;
            activeReply = false;
            confirmedSuccess = false;
        },
        dispose() {
            if (disposed) return;
            disposed = true;
            for (const [event, listener] of listeners) eventSource.removeListener(event, listener);
            this.stopForPageHide();
        },
    };
}

export function bindSoundControls(root, controller, savePreferences) {
    const controls = {
        ambienceEnabled: root.querySelector('[data-sound="ambienceEnabled"]'),
        ambienceVolume: root.querySelector('[data-sound="ambienceVolume"]'),
        arrivalEnabled: root.querySelector('[data-sound="arrivalEnabled"]'),
        arrivalVolume: root.querySelector('[data-sound="arrivalVolume"]'),
        muted: root.querySelector('[data-sound="muted"]'),
    };
    const status = root.querySelector('[data-sound-status]');
    const preview = root.querySelector('[data-sound-preview]');
    const output = {
        ambienceVolume: root.querySelector('[data-sound-output="ambienceVolume"]'),
        arrivalVolume: root.querySelector('[data-sound-output="arrivalVolume"]'),
    };
    function render() {
        const prefs = controller.preferences;
        for (const key of ['ambienceEnabled', 'arrivalEnabled']) controls[key].checked = prefs[key];
        for (const key of ['ambienceVolume', 'arrivalVolume']) {
            controls[key].value = String(prefs[key]);
            output[key].textContent = `${prefs[key]}%`;
        }
        controls.muted.setAttribute('aria-pressed', String(prefs.muted));
    }
    function change(event) {
        const key = event.currentTarget.dataset.sound;
        const value = key.endsWith('Volume') ? Number(event.currentTarget.value) : event.currentTarget.checked;
        controller.updatePreferences({ ...controller.preferences, [key]: value }, true);
        status.textContent = '';
        savePreferences(controller.preferences);
        render();
    }
    function toggleMute() {
        controller.updatePreferences({ ...controller.preferences, muted: !controller.preferences.muted }, true);
        status.textContent = '';
        savePreferences(controller.preferences);
        render();
    }
    function hearArrival() {
        status.textContent = '';
        controller.previewArrival();
    }
    for (const key of ['ambienceEnabled', 'arrivalEnabled']) controls[key].addEventListener('change', change);
    for (const key of ['ambienceVolume', 'arrivalVolume']) controls[key].addEventListener('input', change);
    controls.muted.addEventListener('click', toggleMute);
    preview.addEventListener('click', hearArrival);
    render();
    return {
        showStatus(message) { status.textContent = message; status.setAttribute('data-i18n', message); },
        render,
        dispose() {
            for (const key of ['ambienceEnabled', 'arrivalEnabled']) controls[key].removeEventListener('change', change);
            for (const key of ['ambienceVolume', 'arrivalVolume']) controls[key].removeEventListener('input', change);
            controls.muted.removeEventListener('click', toggleMute);
            preview.removeEventListener('click', hearArrival);
        },
    };
}
