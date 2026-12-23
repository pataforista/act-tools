/**
 * ACT In-Session - Hexaflex Module
 */

import { state, saveState } from '../core/state.js';
import { animateHexaflexEntrance } from '../core/animations.js';

// The six processes in their usual arrangement. Functional analysis is not one
// of them — it is how the clinician decides which one to work on — so it sits
// below the diagram as a tool of its own.
const PROCESSES = [
    { id: 'presente', title: 'Presente', plain: 'Estar aquí', icon: 'wind', color: 'var(--hex-presente)', angle: -90 },
    { id: 'importa', title: 'Valores', plain: 'Lo que importa', icon: 'target', color: 'var(--hex-valores)', angle: -30 },
    { id: 'accion', title: 'Acción', plain: 'Dar un paso', icon: 'check-circle', color: 'var(--hex-accion)', angle: 30 },
    { id: 'yo', title: 'Yo observador', plain: 'Quien observa', icon: 'eye', color: 'var(--hex-yo)', angle: 90 },
    { id: 'defusion', title: 'Defusión', plain: 'Tomar distancia', icon: 'message-circle', color: 'var(--hex-abrirse)', angle: 150 },
    { id: 'aceptacion', title: 'Aceptación', plain: 'Hacer lugar', icon: 'lock-open', color: 'var(--hex-aceptacion)', angle: 210 }
];

const PILLARS = [
    { label: 'Abrirse', color: 'var(--hex-abrirse)', points: ['aceptacion', 'defusion'], labelAt: [83, 214] },
    { label: 'Estar presente', color: 'var(--hex-presente)', points: ['presente', 'yo'], labelAt: [200, 128] },
    { label: 'Hacer lo que importa', color: 'var(--hex-valores)', points: ['importa', 'accion'], labelAt: [317, 209] }
];

const C = 200, RADIUS = 135;
const at = (angle, r = RADIUS) => ({
    x: C + r * Math.cos((angle * Math.PI) / 180),
    y: C + r * Math.sin((angle * Math.PI) / 180)
});

export function renderHexaflexModule(container, deps) {
    const { loadModule, togglePause, sessionMenu } = deps;
    const isTriflex = state.viewMode === 'triflex';

    const pillarLines = () => PILLARS.map(p => {
        const [a, b] = p.points.map(id => at(PROCESSES.find(x => x.id === id).angle));
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="triflex-pillar" stroke="${p.color}" />`;
    }).join('');
    const pillarLabels = () => PILLARS.map(p => {
        const words = p.label === 'Hacer lo que importa' ? ['Hacer lo', 'que importa'] : [p.label];
        return `<text class="pillar-label" text-anchor="middle">${words.map((w, i) => `<tspan x="${p.labelAt[0]}" y="${p.labelAt[1] + i * 13}">${w}</tspan>`).join('')}</text>`;
    }).join('');

    container.innerHTML = `
        <div class="module-view" aria-labelledby="main-heading">
            <div class="session-bar" role="group" aria-label="Sesión">
                <button type="button" class="btn-ghost" id="btn-pause"><i data-lucide="pause"></i>Pausar</button>
                <button type="button" class="btn-ghost" id="btn-import-session" title="Cargar una sesión desde un archivo .json"><i data-lucide="folder-open"></i>Cargar</button>
                <button type="button" class="btn-ghost" id="btn-export-session" title="Exportar la sesión a un archivo .json"><i data-lucide="download"></i>Exportar</button>
                <button type="button" class="btn-ghost" id="btn-new-session"><i data-lucide="file-plus"></i>Nueva</button>
            </div>

            <section class="panel home-card">
            <div class="home-head">
                <h2 id="main-heading" tabindex="-1">¿Por dónde empezamos?</h2>
                <div class="view-switch" role="group" aria-label="Vista del modelo">
                    <button type="button" class="btn-toggle ${isTriflex ? '' : 'active'}" id="toggle-hex" aria-pressed="${!isTriflex}">Hexaflex</button>
                    <button type="button" class="btn-toggle ${isTriflex ? 'active' : ''}" id="toggle-tri" aria-pressed="${isTriflex}">Triflex</button>
                </div>
            </div>

            <div class="hexaflex-container">
                <svg viewBox="0 0 400 400" class="hexaflex-svg" role="group" aria-label="Procesos de flexibilidad psicológica">
                    ${isTriflex ? pillarLines() : PROCESSES.map((p, i) => {
        const a = at(p.angle), b = at(PROCESSES[(i + 1) % 6].angle);
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="hex-line" />
                <line x1="${C}" y1="${C}" x2="${a.x}" y2="${a.y}" class="hex-line" />`;
    }).join('')}
                    <circle cx="${C}" cy="${C}" r="46" class="hex-core" />
                    <text x="${C}" y="${C - 3}" class="hex-core-label">Flexibilidad</text>
                    <text x="${C}" y="${C + 11}" class="hex-core-label">psicológica</text>
                    ${isTriflex ? pillarLabels() : ''}

                    ${PROCESSES.map(p => {
        const c = at(p.angle);
        const labelY = p.angle === -90 ? c.y - 47 : c.y + 43;
        return `
                        <g class="hex-vertex animate-entrance" data-target="${p.id}" role="button" aria-label="${p.plain} ${p.title}" tabindex="0" style="color: ${p.color};">
                            <rect x="${c.x - 52}" y="${Math.min(c.y - 30, labelY - 14)}" width="104" height="92" rx="14" class="hex-hit" />
                            <circle cx="${c.x}" cy="${c.y}" r="26" class="hex-node" stroke="currentColor" stroke-width="2" />
                            <foreignObject x="${c.x - 12}" y="${c.y - 12}" width="24" height="24">
                                <div class="hex-icon"><i data-lucide="${p.icon}"></i></div>
                            </foreignObject>
                            <text x="${c.x}" y="${labelY}" class="hex-label">${p.plain} <tspan x="${c.x}" dy="14" class="hex-term">${p.title}</tspan></text>
                        </g>
                    `;
    }).join('')}
                </svg>
            </div>

            </section>

            <div class="home-tools">
                <button type="button" class="home-tool" data-target="analisis" style="--module-color: var(--hex-analisis);">
                    <i data-lucide="search"></i><span><strong>Entender qué pasa</strong><small>Análisis funcional: matriz y costo de evitar</small></span>
                </button>
                <button type="button" class="home-tool" data-target="estres" id="btn-open-estres" style="--module-color: var(--hex-accion);">
                    <i data-lucide="cup-soda"></i><span><strong>Vaso de estrés</strong><small>Lo que llevo encima y qué hago con ello</small></span>
                </button>
                <button type="button" class="home-tool" data-target="resumen" id="btn-session-summary" style="--module-color: var(--color-primary);">
                    <i data-lucide="clipboard-list"></i><span><strong>Resumen de sesión</strong><small>Revisar, imprimir o exportar</small></span>
                </button>
            </div>
        </div>
    `;

    const setView = (mode) => {
        state.viewMode = mode;
        renderHexaflexModule(container, deps);
        document.getElementById(mode === 'triflex' ? 'toggle-tri' : 'toggle-hex')?.focus({ preventScroll: true });
    };
    document.getElementById('toggle-hex')?.addEventListener('click', () => setView('hexaflex'));
    document.getElementById('toggle-tri')?.addEventListener('click', () => setView('triflex'));

    document.getElementById('btn-pause')?.addEventListener('click', togglePause);
    document.getElementById('btn-import-session')?.addEventListener('click', () => sessionMenu?.onImport?.());
    document.getElementById('btn-export-session')?.addEventListener('click', () => { saveState(); sessionMenu?.onExport?.(); });
    document.getElementById('btn-new-session')?.addEventListener('click', () => sessionMenu?.onNew?.());

    lucide.createIcons();
    animateHexaflexEntrance('.animate-entrance');

    container.querySelectorAll('[data-target]').forEach(el => {
        const open = () => loadModule(el.dataset.target);
        el.addEventListener('click', open);
        if (el.tagName !== 'BUTTON') {
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
            });
        }
    });
}
