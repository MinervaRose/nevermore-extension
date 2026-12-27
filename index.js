import { connectIndicator } from './lifecycle.js';

let disconnect = null;

/** Installs the indicator once when SillyTavern activates the extension. */
export async function onActivate() {
    if (disconnect) return;

    const { eventSource, eventTypes, renderExtensionTemplateAsync } = SillyTavern.getContext();
    const markup = await renderExtensionTemplateAsync('third-party/Nevermore', 'indicator');
    const container = document.createElement('div');
    container.innerHTML = markup;
    const indicator = container.firstElementChild;
    if (!indicator) throw new Error('Nevermore indicator template is empty');

    document.body.append(indicator);
    disconnect = connectIndicator(indicator, eventSource, eventTypes);
}

/** Removes the indicator and listeners when the extension is disabled. */
export function onDisable() {
    disconnect?.();
    disconnect = null;
    document.getElementById('nevermore-waiting')?.remove();
}
