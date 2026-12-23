/**
 * ACT In-Session - UI Utilities & Components
 */

import { state, saveState } from '../core/state.js';
import { openLayer } from '../core/back.js';
import { modules } from '../data/config.js';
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
        document.body.appendChild(toast);
    }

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

/** Shows a <dialog> that "back" can close too. Resolves with its returnValue. */
export function openDialog(dialog) {
    dialog.showModal();
    const layer = openLayer(() => { if (dialog.open) dialog.close(); });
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
 * Escape and the return of focus. Resolves true only on explicit acceptance;
 * "Cancelar" has the initial focus because accepting discards work.
 */
export async function confirmDialog({ title, text, accept }) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog';
    dialog.setAttribute('aria-labelledby', 'dialog-title');
    dialog.setAttribute('aria-describedby', 'dialog-text');
    dialog.innerHTML = `
        <form method="dialog">
            <h2 id="dialog-title">${esc(title)}</h2>
            <p id="dialog-text">${esc(text)}</p>
            <div class="btn-pair">
                <button class="btn-ghost" value="cancel" autofocus>Cancelar</button>
                <button class="btn-primary" value="ok">${esc(accept)}</button>
            </div>
        </form>
    `;
    document.body.appendChild(dialog);
    return await openDialog(dialog) === 'ok';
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
            onSelect(id);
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

/**
 * The header names the process the open tool works on. Lucha under "Defusión"
 * or Cielo y Clima under "Momento presente" mislabelled what was being done.
 */
export function processOf(tools, activeId, fallback) {
    const id = tools.find(t => t.id === activeId)?.process;
    return modules.find(m => m.id === id) || fallback;
}

/**
 * There is no "save" button on purpose: the session lives in this tab only
 * and every change is buffered as it happens. A button that said "Sesión
 * guardada" promised a permanence the app does not have.
 */
export function renderModuleHeader(module) {
    return `
        <header class="tool-header" style="--module-color: ${module.color};">
            <button type="button" class="btn-ghost btn-icon" id="btn-back" aria-label="Volver a los procesos">←</button>
            <i data-lucide="${module.icon}" class="tool-header__icon"></i>
            <h2 class="tool-title" tabindex="-1">${module.plain ? `${module.plain} <small>${module.title}</small>` : module.title}</h2>
        </header>
    `;
}

export function attachHeaderEvents(renderHome) {
    document.getElementById('btn-back')?.addEventListener('click', renderHome);
    lucide.createIcons();
}

/**
 * Renders a collapsible clinical guide badge for a tool.
 * @param {Object} config
 * @param {string} config.trigger      - When to use this tool (clinical trigger)
 * @param {string} config.intro        - What to say aloud: what it is and what to do, in words the patient knows
 * @param {string[]} config.questions  - Key questions to ask during the exercise
 * @param {string} config.abort        - Signal to stop the exercise
 * @returns {string} HTML string of the guide badge
 */
export function renderGuideBadge({ trigger, intro, questions, abort }) {
    const id = 'guide-' + Math.random().toString(36).slice(2, 7);
    return `
        <div class="guide">
            <button type="button" class="btn-guide-toggle" data-guide-id="${id}" aria-expanded="false" aria-controls="${id}">
                <i data-lucide="compass"></i> Guía para el terapeuta
            </button>
            <div id="${id}" class="guide-panel" hidden>
                <h3>Cómo explicarlo</h3>
                <p class="guide-quote">«${intro}»</p>
                <h3>Qué preguntar</h3>
                <ul>${questions.map(q => `<li>${q}</li>`).join('')}</ul>
                <h3>Cuándo usarla</h3>
                <p>${trigger}</p>
                <h3 class="guide-abort">Cuándo interrumpir</h3>
                <p>${abort}</p>
            </div>
        </div>
    `;
}

/**
 * Attaches toggle behavior for all .btn-guide-toggle elements.
 * Call this after rendering guide badges.
 */
export function attachGuideBadgeEvents(root = document) {
    if (window.lucide) lucide.createIcons();
    root.querySelectorAll('.btn-guide-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const panel = document.getElementById(btn.dataset.guideId);
            if (!panel) return;
            panel.hidden = !panel.hidden;
            btn.setAttribute('aria-expanded', String(!panel.hidden));
        });
    });
}
