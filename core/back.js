/**
 * ACT In-Session - The system "back" button
 *
 * Every screen or dialog opened over the start screen is a layer with its own
 * history entry. Back closes the top one; the arrows, Escape and "Cancelar" go
 * through the same path, so history and screen cannot drift apart.
 */

const layers = [];
let pending = null; // { promise, resolve } while a history jump is under way

function jump(delta) {
    if (!pending) {
        pending = {};
        pending.promise = new Promise(resolve => { pending.resolve = resolve; });
        history.go(delta);
    }
    // A second tap on the arrow waits for the first: two jumps would leave the app.
    return pending.promise;
}

/** Opens a layer. `onClose` undoes it, however it gets closed. */
export function openLayer(onClose) {
    const layer = { onClose };
    layers.push(layer);
    history.pushState({ depth: layers.length }, '');
    return {
        /** Resolves once this layer, and any above it, are closed. */
        close() {
            const depth = layers.indexOf(layer);
            return depth < 0 ? Promise.resolve() : jump(depth - layers.length);
        }
    };
}

/** What the arrow in the bar does: the same as the system's "back". */
export function goBack() {
    return layers.length ? jump(-1) : Promise.resolve();
}

/** Closes everything. False if there was nothing open. */
export async function closeAllLayers() {
    if (!layers.length) return false;
    await jump(-layers.length);
    return true;
}

/** Resolves when the history is back at the start screen. */
export async function initBack() {
    history.scrollRestoration = 'manual';
    window.addEventListener('popstate', (e) => {
        const depth = e.state?.depth || 0;
        const done = pending;
        pending = null;
        if (depth > layers.length) {
            // "Forward" to a layer that is already closed: stay where we are.
            jump(layers.length - depth);
        } else {
            while (layers.length > depth) layers.pop().onClose();
        }
        done?.resolve();
    });
    // After a reload the entries remain but the layers do not: go back to the first.
    if (history.state?.depth) await jump(-history.state.depth);
}
