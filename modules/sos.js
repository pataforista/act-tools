/**
 * ACT In-Session - SOS Module (anchoring under high activation)
 *
 * What this screen is not: it does not assess risk, give a crisis protocol or
 * promise calm (Marco Canónico §6 y §9). The rhythm is something to rest
 * attention on while the emotion stays.
 */

import { render5SentidosTool } from './presente.js';
import { renderToolTabs, attachToolTabs, renderGuideBadge, attachGuideBadgeEvents, prefersReducedMotion } from '../ui/utils.js';

const PHASES = ['Inhala', 'Sostén', 'Exhala', 'Sostén'];
const PATTERNS = {
    box: { label: 'Cuadrada', detail: '4 · 4 · 4 · 4', times: [4, 4, 4, 4] },
    calm: { label: '4-7-8', detail: 'inhala 4 · sostén 7 · exhala 8', times: [4, 7, 8, 0] },
    relax: { label: 'Sin pausas', detail: 'inhala 4 · exhala 6', times: [4, 0, 6, 0] }
};

/** Renders the screen and returns a cleanup function that stops its timers. */
export function renderSOSModule(container, { navigateToHome }) {
    const tools = [
        { id: 'breathing', title: 'Respiración', icon: 'wind' },
        { id: '54321', title: '5-4-3-2-1', icon: 'hand' }
    ];
    let activeTool = 'breathing';
    let phaseTimer = null;
    const stopBreathing = () => { clearTimeout(phaseTimer); phaseTimer = null; };

    const render = () => {
        stopBreathing();
        container.innerHTML = `
            <div class="module-view animate-scale-in">
                <header class="tool-header" style="--module-color: var(--color-danger);">
                    <button type="button" class="btn-ghost btn-icon" id="btn-close-sos" aria-label="Cerrar SOS y volver">←</button>
                    <i data-lucide="anchor" class="tool-header__icon"></i>
                    <h2 class="tool-title">SOS · Anclaje</h2>
                </header>
                <p class="hint sos-note">Para seguir aquí cuando algo se siente demasiado fuerte. No evalúa riesgo ni sustituye el protocolo de crisis del clínico.</p>
                ${renderToolTabs(tools, activeTool)}
                <div id="sos-tool-container"></div>
            </div>
        `;
        container.querySelector('#btn-close-sos').addEventListener('click', navigateToHome);
        attachToolTabs(container, (id) => { activeTool = id; render(); });

        const target = container.querySelector('#sos-tool-container');
        if (activeTool === 'breathing') renderBreathing(target);
        else render5SentidosTool(target);
        if (window.lucide) lucide.createIcons();
    };

    function renderBreathing(target) {
        let pattern = 'relax';
        target.innerHTML = `
            <div class="tool-content">
                ${renderGuideBadge({
                    trigger: 'Activación muy alta que impide seguir la conversación.',
                    intro: 'Lo que sientes puede quedarse. Mientras está aquí, vamos a poner la atención en el aire: cuando el círculo crece, inhalas; cuando se hace pequeño, exhalas. Si te incomoda, lo soltamos.',
                    questions: [
                        '¿Qué emoción está aquí mientras respiras?',
                        '¿Dónde notas el aire?',
                        '¿Qué más hay en la sala, además de esto?'
                    ],
                    abort: 'Mareo, hormigueo o más angustia al seguir el ritmo; o el paciente respira para que la emoción se vaya. Soltar el conteo y pasar a 5-4-3-2-1 o a la conversación.'
                })}
                <p class="tool-intro">Sigue el círculo con tu respiración. Lo que sientes puede seguir aquí.</p>
                <div class="breath-stage">
                    <div class="breath-guide" id="sos-breathing-circle"></div>
                    <div class="breath-phase" id="phase-text"></div>
                </div>
                <p class="hint hint--center" id="breathing-text"></p>
                <div class="btn-trio" role="group" aria-label="Ritmo">
                    ${Object.entries(PATTERNS).map(([id, p]) => `<button type="button" class="btn-toggle" data-pattern="${id}">${p.label}</button>`).join('')}
                </div>
                <p class="hint hint--center">Si te mareas, suelta el ritmo y respira como te salga.</p>
            </div>
        `;
        attachGuideBadgeEvents(target);
        const circle = target.querySelector('#sos-breathing-circle');
        const phaseText = target.querySelector('#phase-text');
        const still = prefersReducedMotion();

        // One clock drives both the word and the circle, so they cannot drift.
        const runPhase = (step) => {
            const { times } = PATTERNS[pattern];
            while (times[step] === 0) step = (step + 1) % times.length;
            phaseText.textContent = PHASES[step];
            if (!still) {
                circle.style.transitionDuration = `${times[step]}s`;
                circle.style.transform = `scale(${step < 2 ? 1 : 0.45})`;
            }
            phaseTimer = setTimeout(() => runPhase((step + 1) % times.length), times[step] * 1000);
        };

        const start = () => {
            stopBreathing();
            target.querySelector('#breathing-text').textContent = PATTERNS[pattern].detail;
            target.querySelectorAll('[data-pattern]').forEach(b => {
                b.classList.toggle('active', b.dataset.pattern === pattern);
                b.setAttribute('aria-pressed', String(b.dataset.pattern === pattern));
            });
            circle.style.transitionDuration = '0s';
            circle.style.transform = `scale(${still ? 0.8 : 0.45})`;
            void circle.offsetWidth; // commit the starting size before the first inhale
            runPhase(0);
        };

        target.querySelectorAll('[data-pattern]').forEach(btn => {
            btn.addEventListener('click', () => { pattern = btn.dataset.pattern; start(); });
        });
        start();
    }

    render();
    container.querySelector('#btn-close-sos')?.focus({ preventScroll: true });
    return stopBreathing;
}
