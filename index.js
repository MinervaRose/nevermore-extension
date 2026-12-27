import { connectIndicator } from './lifecycle.js';
import { bindSoundControls, createSoundController, createSoundElements, DEFAULT_SOUND_PREFERENCES } from './sound.js';

let disconnect = null;
let toggle = null;
let soundController = null;
let soundUi = null;
const SETTINGS_KEY = 'nevermore';

function setAppearance(enabled) {
    document.body.classList.toggle('nevermore-appearance', enabled);
}

/** Installs the indicator once when SillyTavern activates the extension. */
export async function onActivate() {
    if (disconnect) return;

    const { eventSource, eventTypes, extensionSettings, renderExtensionTemplateAsync } = SillyTavern.getContext();
    const [markup, settingsMarkup] = await Promise.all([
        renderExtensionTemplateAsync('third-party/Nevermore', 'indicator'),
        renderExtensionTemplateAsync('third-party/Nevermore', 'settings'),
    ]);
    const container = document.createElement('div');
    container.innerHTML = markup;
    const indicator = container.firstElementChild;
    if (!indicator) throw new Error('Nevermore indicator template is empty');

    const chat = document.getElementById('chat');
    if (!chat) throw new Error('Nevermore could not find the chat');
    chat.after(indicator);
    disconnect = connectIndicator(indicator, eventSource, eventTypes);

    document.getElementById('extensions_settings2')?.insertAdjacentHTML('beforeend', settingsMarkup);
    toggle = document.getElementById('nevermore-appearance-toggle');
    if (toggle) {
        toggle.checked = extensionSettings[SETTINGS_KEY]?.appearanceEnabled === true;
        setAppearance(toggle.checked);
        toggle.addEventListener('change', onAppearanceChange);
    }
    const soundRoot = document.getElementById('nevermore-sound-controls');
    if (soundRoot) {
        const { ambience, arrival } = createSoundElements();
        soundController = createSoundController({
            eventSource, eventTypes, ambience, arrival,
            preferences: extensionSettings[SETTINGS_KEY]?.sound,
            onStatus: message => soundUi?.showStatus(message),
        });
        soundUi = bindSoundControls(soundRoot, soundController, saveSoundPreferences);
        globalThis.window?.addEventListener('pagehide', onPageHide);
    }
}

function saveSoundPreferences(sound) {
    const { extensionSettings, saveSettingsDebounced } = SillyTavern.getContext();
    extensionSettings[SETTINGS_KEY] = { ...extensionSettings[SETTINGS_KEY], sound };
    saveSettingsDebounced();
}

function onPageHide() {
    soundController?.stopForPageHide();
}

function onAppearanceChange(event) {
    const { extensionSettings, saveSettingsDebounced } = SillyTavern.getContext();
    const enabled = event.currentTarget.checked;
    extensionSettings[SETTINGS_KEY] = { ...extensionSettings[SETTINGS_KEY], appearanceEnabled: enabled };
    setAppearance(enabled);
    saveSettingsDebounced();
}

/** Removes the indicator and listeners when the extension is disabled. */
export function onDisable() {
    disconnect?.();
    disconnect = null;
    toggle?.removeEventListener('change', onAppearanceChange);
    toggle = null;
    globalThis.window?.removeEventListener('pagehide', onPageHide);
    soundUi?.dispose();
    soundUi = null;
    soundController?.dispose();
    soundController = null;
    setAppearance(false);
    document.getElementById('nevermore-waiting')?.remove();
    document.getElementById('nevermore-settings')?.remove();
}

/** Removes the extension's saved appearance choice. */
export function onClean() {
    const { extensionSettings, saveSettingsDebounced } = SillyTavern.getContext();
    delete extensionSettings[SETTINGS_KEY];
    setAppearance(false);
    if (toggle) toggle.checked = false;
    soundController?.updatePreferences(DEFAULT_SOUND_PREFERENCES);
    soundUi?.render();
    saveSettingsDebounced();
}
