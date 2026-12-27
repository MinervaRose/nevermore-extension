/**
 * Connects the waiting indicator to SillyTavern's public generation events.
 * @param {HTMLElement} indicator Indicator element.
 * @param {{ on: Function, removeListener: Function }} eventSource Event source.
 * @param {Record<string, string>} eventTypes SillyTavern event names.
 * @returns {() => void} Removes the listeners and hides the indicator.
 */
export function connectIndicator(indicator, eventSource, eventTypes) {
    const show = (type, _options, dryRun) => {
        if (dryRun || type === 'quiet') return;
        indicator.hidden = false;
    };
    const hide = () => {
        indicator.hidden = true;
    };
    const listeners = [
        [eventTypes.GENERATION_AFTER_COMMANDS, show],
        [eventTypes.GENERATION_STOPPED, hide],
        [eventTypes.GENERATION_ENDED, hide],
        [eventTypes.CHAT_CHANGED, hide],
    ];

    hide();
    for (const [event, listener] of listeners) eventSource.on(event, listener);

    return () => {
        for (const [event, listener] of listeners) eventSource.removeListener(event, listener);
        hide();
    };
}
