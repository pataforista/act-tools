/**
 * ACT In-Session - UI Utilities & Components
 */

import { state, saveState } from '../core/state.js';
import { openLayer } from '../core/back.js';
import { escapeHTML as esc } from '../core/security.js';

let toastHideTimer = null;

/**
 * Shows a toast. Pass { actionLabel, onAction } to offer an inline undo —
 * used wherever a single click removes something a person might want back
 * (a load chip, a saved thought, a matrix item) without a confirm() dialog.
 */
export function showToast(message, { actionLabel, onAction, duration } = {}) {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        toast.setAttribute('role', 'status');
    }
    // A modal covers the rest of the page, toasts included.
    const host = document.querySelector('dialog[open]') || document.body;
    if (toast.parentNode !== host) host.appendChild(toast);

    toast.innerHTML = '';
    const body = document.createElement('div');
    body.className = 'toast-body';
    const text = document.createElement('span');
    text.innerText = message;
    body.appendChild(text);

    if (actionLabel && onAction) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toast-undo';
        btn.innerText = actionLabel;
        btn.addEventListener('click', () => {
            clearTimeout(toastHideTimer);
            toast.classList.remove('show');
            onAction();
        });
        body.appendChild(btn);
    }

    toast.appendChild(body);
    toast.classList.add('show');
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => toast.classList.remove('show'), duration || (actionLabel ? 4500 : 2000));
}

/** An "undo" only makes sense on the screen where the thing was removed. */
export function dismissToast() {
    clearTimeout(toastHideTimer);
    document.querySelector('.toast')?.classList.remove('show');
}

/** Shows a <dialog> that "back" and a tap outside close too. Resolves with its returnValue. */
export function openDialog(dialog) {
    dialog.showModal();
    const layer = openLayer(() => { if (dialog.open) dialog.close(); });
    dialog.addEventListener('click', (e) => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close('');
    });
    return new Promise(resolve => {
        dialog.addEventListener('close', async () => {
            dialog.remove();
            await layer.close();
            resolve(dialog.returnValue);
        });
    });
}

/**
 * In-app replacement for confirm(). The native <dialog> gives the focus trap,
 * Escape and the return of focus. Resolves 'ok', 'safe' (the optional way that
 * loses nothing) or false. "Cancelar" has the initial focus because accepting
 * discards work.
 */
export async function confirmDialog({ title, text, accept, safe }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog';
    dialog.setAttribute('aria-labelledby', 'dialog-title');
    dialog.setAttribute('aria-describedby', 'dialog-text');
    dialog.innerHTML = `
        <form method="dialog">
            <h2 id="dialog-title">${esc(title)}</h2>
            <p id="dialog-text">${esc(text)}</p>
            <div class="${safe ? 'btn-stack' : 'btn-pair'}">
                ${safe ? `<button class="btn-primary" value="safe">${esc(safe)}</button>
                <button class="btn-ghost" value="ok">${esc(accept)}</button>
                <button class="btn-ghost" value="" autofocus>Cancelar</button>` : `
                <button class="btn-ghost" value="" autofocus>Cancelar</button>
                <button class="btn-primary" value="ok">${esc(accept)}</button>`}
            </div>
        </form>
    `;
    document.body.appendChild(dialog);
    return await openDialog(dialog) || false;
}

/**
 * Finds room in a scene for an element already in it: two thoughts on top of
 * each other cannot be read. Of several random spots, the one that covers the
 * least and, on a tie, stays farthest from the rest. Returns { x, y } in %.
 */
export function findRoom(scene, el, others, { x: [x0, x1], y: [y0, y1] }) {
    const boxes = others.map(o => [o.offsetLeft, o.offsetTop, o.offsetWidth, o.offsetHeight]);
    const overlap = (a0, aw, b0, bw) => Math.max(0, Math.min(a0 + aw, b0 + bw) - Math.max(a0, b0));
    let best = null;
    for (let i = 0; i < 60; i++) {
        const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0);
        el.style.left = `${x}%`;
        el.style.top = `${y}%`;
        const [l, t, w, h] = [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight];
        const outside = Math.max(0, l + w - scene.clientWidth) * h + Math.max(0, t + h - scene.clientHeight) * w;
        const covered = outside + boxes.reduce((sum, b) => sum + overlap(l, w, b[0], b[2]) * overlap(t, h, b[1], b[3]), 0);
        const room = Math.min(...boxes.map(b => Math.hypot(l + w / 2 - b[0] - b[2] / 2, t + h / 2 - b[1] - b[3] / 2)));
        if (!best || covered < best.covered || (covered === best.covered && room > best.room)) best = { x, y, covered, room };
    }
    el.style.left = `${best.x}%`;
    el.style.top = `${best.y}%`;
    return { x: best.x, y: best.y };
}

const prefersReducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export { prefersReducedMotion };

/**
 * Autofocus only where a keyboard is the likely input. On touch devices a
 * focus() on render opens the on-screen keyboard and hides the exercise.
 */
export function focusInput(el) {
    if (!el) return;
    if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) el.focus({ preventScroll: true });
}

/** Stops every looping animation; call it before leaving a screen or a tool. */
export function stopAnimations() {
    if (Array.isArray(window.anime?.running)) {
        window.anime.running.slice().forEach(a => a?.pause?.());
    }
}

/** Tool tabs shared by every module: all tools visible, no hidden overflow. */
export function renderToolTabs(tools, activeId) {
    return `
        <nav class="tool-selector" aria-label="Herramientas" style="--tabs: ${tools.length};">
            ${tools.map(t => `
                <button type="button" class="btn-tool ${activeId === t.id ? 'active' : ''}" data-id="${t.id}" ${activeId === t.id ? 'aria-current="true"' : ''}>
                    <i data-lucide="${t.icon}"></i>
                    <span>${t.title}</span>
                </button>
            `).join('')}
        </nav>
    `;
}

export function attachToolTabs(container, onSelect) {
    container.querySelectorAll('.tool-selector .btn-tool').forEach(btn => {
        btn.addEventListener('click', () => {
            stopAnimations();
            dismissToast();
            const id = btn.dataset.id;
            document.documentElement.dataset.nav = 'tab';
            onSelect(id);
            // The new tool is read from its start, not from where the last one was left.
            (container.closest('dialog') || window).scrollTo(0, 0);
            container.querySelector(`.tool-selector .btn-tool[data-id="${id}"]`)?.focus({ preventScroll: true });
        });
    });
}

const GROUNDING_KEYS = ['contexto', 'aprendizaje', 'accion'];

/**
 * "Aterrizaje clínico" (on screen, "Para cerrar"): three numbered questions (contexto → aprendizaje →
 * acción). The question is a visible label, not a placeholder: placeholders
 * were cut off on phones and vanished as soon as someone typed.
 */
export function renderGrounding(toolKey, questions) {
    const saved = state.persistence.grounding?.[toolKey] || {};
    return `
        <section class="panel grounding" aria-label="Para cerrar">
            <h3 class="panel-title">Para cerrar</h3>
            <p class="hint">Tres preguntas para llevar esto a tu vida.</p>
            <ol class="grounding-fields">
                ${GROUNDING_KEYS.map((k, i) => `
                    <li class="grounding-field">
                        <label for="${toolKey}-${k}">${questions[i]}</label>
                        <input type="text" id="${toolKey}-${k}" class="input-field" value="${esc(saved[k] || '')}" autocomplete="off">
                    </li>
                `).join('')}
            </ol>
        </section>
    `;
}

export function attachGrounding(toolKey) {
    GROUNDING_KEYS.forEach(k => {
        document.getElementById(`${toolKey}-${k}`)?.addEventListener('input', (e) => {
            const entry = (state.persistence.grounding[toolKey] ??= { contexto: '', aprendizaje: '', accion: '' });
            entry[k] = e.target.value;
            saveState();
        });
    });
}
