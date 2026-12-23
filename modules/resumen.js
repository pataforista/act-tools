/**
 * ACT In-Session - Resumen y Hoja del consultante
 */

import { state } from '../core/state.js';
import { exportSessionToFile } from '../core/sessionio.js';
import { showToast } from '../ui/utils.js';
import { FEAR_LABELS, DARE_LABELS, MATRIX_QUADRANTS } from '../data/config.js';
import { weightLabel } from './estres.js';
import { escapeHTML as esc } from '../core/security.js';

const GROUNDING_TOOLS = [
    { key: 'visualizador', label: 'Visualizador de Pensamientos' },
    { key: 'hojas', label: 'Hojas en el Arroyo' },
    { key: 'radio', label: 'Radio de la mente' },
    { key: 'lucha', label: 'Interruptor de la Lucha' },
    { key: 'cielo', label: 'Cielo y Clima' }
];

const PASO_LABELS = { area: 'Parte de su vida', accion: 'Paso mínimo', disposicion: 'Lo que puede incomodar', cuando: 'Cuándo' };
// Legacy labels kept so archived sessions still render.
const SMART_LABELS = { S: 'Específica', M: 'Medible', A: 'Alcanzable', R: 'Relevante', T: 'Tiempo' };
const DOTS_LABELS = { D: 'Distracción', O: 'Otros', T: 'Pensamiento', S: 'Sustancias' };
const MATRIX_LABELS = Object.fromEntries(Object.entries(MATRIX_QUADRANTS).map(([id, q]) => [id, q.label]));
const GROUNDING_FIELD_LABELS = { contexto: 'Cuándo aparece', aprendizaje: 'Qué notó', accion: 'Qué elige hacer' };

function groundingFilledCount(entry) {
    if (!entry) return 0;
    return ['contexto', 'aprendizaje', 'accion'].filter(k => (entry[k] || '').trim()).length;
}

const filledText = (v) => typeof v === 'string' && v.trim() !== '';
const anyFilled = (obj) => !!obj && Object.values(obj).some(filledText);

/** An area counts once it is marked, wherever the mark is — the centre too. */
export const markedAreas = (p) => (p.diana || []).filter(d => d.marked);

/**
 * Which processes came up in the session: yes or no, nothing in between.
 * It replaced a radar with a 0–1 score per axis. That score grew with the
 * number of items typed, so it read as intensity or progress (Matriz de
 * riesgo §4 rules scores out) and showed "valores" even in an empty session.
 */
export function computeTouchedProcesses(p) {
    const g = p.grounding || {};
    const used = p.practicado || {};
    const landed = (key) => groundingFilledCount(g[key]) > 0;
    const has = (arr) => Array.isArray(arr) && arr.length > 0;
    const matrix = p.matrix || {};

    return {
        presente: !!(used.stop || used.sentidos),
        valores: markedAreas(p).length > 0 || filledText(p.dare?.E) || filledText(p.paso?.area) || has(matrix.top_right),
        accion: filledText(p.paso?.accion) || filledText(p.smart?.S) || filledText(p.dare?.R)
            || GROUNDING_TOOLS.some(t => filledText(g[t.key]?.accion)),
        yo: has(p.weather) || landed('cielo'),
        defusion: has(p.thoughts) || !!used.hojas || filledText(p.dare?.D) || filledText(g.radio?.broadcast)
            || ['visualizador', 'hojas', 'radio'].some(landed),
        aceptacion: !!used.lucha || landed('lucha') || filledText(p.paso?.disposicion) || filledText(p.dare?.A),
        analisis: Object.values(matrix).some(has) || has(p.evitacion) || anyFilled(p.fear) || anyFilled(p.dots)
            || has(p.estres?.load) || has(p.estres?.responses)
    };
}

const PROCESS_LABELS = [
    ['presente', 'Momento presente'],
    ['valores', 'Valores'],
    ['accion', 'Acción comprometida'],
    ['yo', 'Yo como contexto'],
    ['defusion', 'Defusión'],
    ['aceptacion', 'Aceptación'],
    ['analisis', 'Análisis funcional']
];

function thoughtText(t) {
    return (t && typeof t === 'object') ? (t.text || '') : (t || '');
}

function listSection(title, items) {
    if (!items.length) return '';
    return `
        <section class="panel">
            <h3 class="panel-title">${title}</h3>
            <ul class="plain-list">
                ${items.map(i => `<li>${i}</li>`).join('')}
            </ul>
        </section>
    `;
}

function renderGroundingSection(p) {
    const g = p.grounding || {};
    const blocks = GROUNDING_TOOLS
        .filter(t => groundingFilledCount(g[t.key]) > 0)
        .map(t => {
            const entry = g[t.key];
            const rows = ['contexto', 'aprendizaje', 'accion']
                .filter(k => (entry[k] || '').trim())
                .map(k => `<p><strong>${GROUNDING_FIELD_LABELS[k]}:</strong> ${esc(entry[k])}</p>`)
                .join('');
            return `
                <div class="summary-block">
                    <h4>${t.label}</h4>
                    ${rows}
                </div>
            `;
        });

    if (!blocks.length) return '';
    return `
        <section class="panel">
            <h3 class="panel-title">Cierre de los ejercicios</h3>
            ${blocks.join('')}
        </section>
    `;
}

/** What was written on the Radio, for both the screen and the copied text. */
function radioLines(p) {
    const r = p.grounding?.radio || {};
    return [
        ...(filledText(r.broadcast) ? [['Lo que dice la voz', r.broadcast]] : []),
        ...(filledText(r.defusedText) ? [['Cómo suena ahora', r.defusedText]] : []),
        ...(Array.isArray(r.snippets) ? r.snippets : []).filter(filledText).map(s => ['Frase guardada', s])
    ];
}

function renderSummarySections(p) {
    const sections = [];

    sections.push(renderGroundingSection(p));

    sections.push(listSection('Pensamientos Externalizados',
        (p.thoughts || []).map(thoughtText).map(esc).filter(Boolean)));

    sections.push(listSection('Radio de la mente', radioLines(p).map(([l, t]) => `<strong>${l}:</strong> ${esc(t)}`)));

    sections.push(listSection('Clima Observado',
        (p.weather || []).map(w => esc(w.text ?? w)).filter(Boolean)));

    const dianaSet = markedAreas(p).map(d => esc(d.label));
    sections.push(listSection('Valores · Áreas marcadas en la Diana', dianaSet));

    if (p.paso && Object.values(p.paso).some(v => (v || '').trim())) {
        const pasoItems = ['area', 'accion', 'disposicion', 'cuando']
            .filter(k => (p.paso[k] || '').trim())
            .map(k => `<strong>${PASO_LABELS[k]}:</strong> ${esc(p.paso[k])}`);
        sections.push(listSection('Acción · Paso mínimo', pasoItems));
    } else if (p.smart) {
        const smartItems = Object.entries(p.smart).filter(([, v]) => (v || '').trim()).map(([k, v]) => `<strong>${SMART_LABELS[k] || k}:</strong> ${esc(v)}`);
        sections.push(listSection('Acción · SMART-ACT', smartItems));
    }

    const fearItems = p.fear
        ? Object.entries(p.fear).filter(([, v]) => (v || '').trim()).map(([k, v]) => `<strong>${FEAR_LABELS[k] || k}:</strong> ${esc(v)}`)
        : [];
    const dareItems = p.dare
        ? Object.entries(p.dare).filter(([, v]) => (v || '').trim()).map(([k, v]) => `<strong>${DARE_LABELS[k] || k}:</strong> ${esc(v)}`)
        : [];
    if (fearItems.length || dareItems.length) {
        sections.push(`
            <section class="panel">
                <h3 class="panel-title">Lo que frena y hacia dónde · FEAR → DARE</h3>
                ${fearItems.length ? `<p class="dir-label dir-label--away">Barreras (FEAR)</p><ul class="plain-list">${fearItems.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
                ${dareItems.length ? `<p class="dir-label dir-label--toward">Dirección (DARE)</p><ul class="plain-list">${dareItems.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
            </section>
        `);
    }

    const matrixItems = [];
    if (p.matrix) {
        Object.entries(p.matrix).forEach(([id, arr]) => {
            (arr || []).forEach(item => matrixItems.push(`<strong>${MATRIX_LABELS[id] || id}:</strong> ${esc(item)}`));
        });
    }
    sections.push(listSection('Análisis · Matriz ACT', matrixItems));

    if (Array.isArray(p.evitacion) && p.evitacion.length) {
        const evitItems = p.evitacion.map(e => {
            const detail = [];
            if ((e.alivio || '').trim()) detail.push(`alivio: ${esc(e.alivio)}`);
            if ((e.costo || '').trim()) detail.push(`costo: ${esc(e.costo)}`);
            return `<strong>${esc((e.tipo || '').trim() || 'Evitación')}</strong>${detail.length ? ' — ' + detail.join(' · ') : ''}`;
        });
        sections.push(listSection('Análisis · Costo de evitar', evitItems));
    } else if (p.dots) {
        const dotsItems = Object.entries(p.dots).filter(([, v]) => (v || '').trim()).map(([k, v]) => `<strong>${DOTS_LABELS[k] || k}:</strong> ${esc(v)}`);
        sections.push(listSection('Análisis · DOTS (evitación)', dotsItems));
    }

    const estres = p.estres || {};
    const estresLoad = Array.isArray(estres.load) ? estres.load : [];
    const estresResponses = Array.isArray(estres.responses) ? estres.responses : [];
    if (estresLoad.length || estresResponses.length) {
        const loadItems = estresLoad.map(s => `<strong>${esc((s.label || '').trim() || 'Carga')}</strong>${s.pct ? ` (${weightLabel(s.pct)})` : ''}`);
        const toward = estresResponses.filter(r => r.dir === 'toward').map(r => esc(r.text)).filter(Boolean);
        const away = estresResponses.filter(r => r.dir === 'away').map(r => esc(r.text)).filter(Boolean);
        sections.push(`
            <section class="panel">
                <h3 class="panel-title">Vaso de Estrés</h3>
                ${loadItems.length ? `<p class="dir-label">Carga que lleva</p><ul class="plain-list">${loadItems.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
                ${toward.length ? `<p class="dir-label dir-label--toward">Respuestas que acercan</p><ul class="plain-list">${toward.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
                ${away.length ? `<p class="dir-label dir-label--away">Respuestas que alejan (evitación)</p><ul class="plain-list">${away.map(i => `<li>${i}</li>`).join('')}</ul>` : ''}
            </section>
        `);
    }

    const rendered = sections.filter(Boolean);
    if (!rendered.length) {
        return '<section class="panel"><p>Todavía no hay registros. Lo que se escriba en las herramientas aparece aquí.</p></section>';
    }
    return rendered.join('');
}

function buildSummaryText(p) {
    const lines = [];
    const dateStr = new Date(p.date).toLocaleDateString('es');
    lines.push('Resumen de sesión ACT', `Fecha: ${dateStr}`, '');

    const touched = computeTouchedProcesses(p);
    const names = PROCESS_LABELS.filter(([k]) => touched[k]).map(([, l]) => l);
    if (names.length) lines.push(`Procesos que aparecieron: ${names.join(', ')}`, '');

    const g = p.grounding || {};
    const grounded = GROUNDING_TOOLS.filter(t => groundingFilledCount(g[t.key]) > 0);
    if (grounded.length) {
        lines.push('CIERRE DE LOS EJERCICIOS');
        grounded.forEach(t => {
            lines.push(`  ${t.label}:`);
            ['contexto', 'aprendizaje', 'accion'].forEach(k => {
                if ((g[t.key][k] || '').trim()) lines.push(`    - ${GROUNDING_FIELD_LABELS[k]}: ${g[t.key][k]}`);
            });
        });
        lines.push('');
    }

    const thoughts = (p.thoughts || []).map(thoughtText).filter(Boolean);
    if (thoughts.length) { lines.push('PENSAMIENTOS EXTERNALIZADOS', ...thoughts.map(t => `  - ${t}`), ''); }

    const radio = radioLines(p);
    if (radio.length) { lines.push('RADIO DE LA MENTE', ...radio.map(([l, t]) => `  - ${l}: ${t}`), ''); }

    const weather = (p.weather || []).map(w => w.text ?? w).filter(Boolean);
    if (weather.length) { lines.push('CLIMA OBSERVADO', ...weather.map(t => `  - ${t}`), ''); }

    const dianaSet = markedAreas(p).map(d => d.label);
    if (dianaSet.length) { lines.push('VALORES · DIANA', ...dianaSet.map(t => `  - ${t}`), ''); }

    if (p.paso && Object.values(p.paso).some(v => (v || '').trim())) {
        const items = ['area', 'accion', 'disposicion', 'cuando'].filter(k => (p.paso[k] || '').trim());
        lines.push('ACCIÓN · PASO MÍNIMO', ...items.map(k => `  - ${PASO_LABELS[k]}: ${p.paso[k]}`), '');
    } else if (p.smart) {
        const items = Object.entries(p.smart).filter(([, v]) => (v || '').trim());
        if (items.length) { lines.push('ACCIÓN · SMART-ACT', ...items.map(([k, v]) => `  - ${SMART_LABELS[k] || k}: ${v}`), ''); }
    }

    if (p.fear) {
        const items = Object.entries(p.fear).filter(([, v]) => (v || '').trim());
        if (items.length) { lines.push('FEAR (barreras)', ...items.map(([k, v]) => `  - ${FEAR_LABELS[k] || k}: ${v}`), ''); }
    }
    if (p.dare) {
        const items = Object.entries(p.dare).filter(([, v]) => (v || '').trim());
        if (items.length) { lines.push('DARE (dirección)', ...items.map(([k, v]) => `  - ${DARE_LABELS[k] || k}: ${v}`), ''); }
    }

    if (p.matrix) {
        const rows = [];
        Object.entries(p.matrix).forEach(([id, arr]) => (arr || []).forEach(item => rows.push(`  - ${MATRIX_LABELS[id] || id}: ${item}`)));
        if (rows.length) { lines.push('ANÁLISIS · MATRIZ ACT', ...rows, ''); }
    }

    if (Array.isArray(p.evitacion) && p.evitacion.length) {
        lines.push('ANÁLISIS · COSTO DE EVITAR');
        p.evitacion.forEach(e => {
            lines.push(`  - ${(e.tipo || '').trim() || 'Evitación'}`);
            if ((e.alivio || '').trim()) lines.push(`      alivio en el momento: ${e.alivio}`);
            if ((e.costo || '').trim()) lines.push(`      costo con el tiempo: ${e.costo}`);
        });
        lines.push('');
    } else if (p.dots) {
        const items = Object.entries(p.dots).filter(([, v]) => (v || '').trim());
        if (items.length) { lines.push('ANÁLISIS · DOTS', ...items.map(([k, v]) => `  - ${DOTS_LABELS[k] || k}: ${v}`), ''); }
    }

    const estres = p.estres || {};
    const estresLoad = Array.isArray(estres.load) ? estres.load : [];
    const estresResponses = Array.isArray(estres.responses) ? estres.responses : [];
    if (estresLoad.length || estresResponses.length) {
        lines.push('VASO DE ESTRÉS');
        if (estresLoad.length) {
            lines.push('  Carga que lleva:');
            estresLoad.forEach(s => lines.push(`    - ${(s.label || '').trim() || 'Carga'}${s.pct ? ` (${weightLabel(s.pct)})` : ''}`));
        }
        const toward = estresResponses.filter(r => r.dir === 'toward').map(r => r.text).filter(Boolean);
        const away = estresResponses.filter(r => r.dir === 'away').map(r => r.text).filter(Boolean);
        if (toward.length) { lines.push('  Respuestas que acercan:'); toward.forEach(t => lines.push(`    - ${t}`)); }
        if (away.length) { lines.push('  Respuestas que alejan (evitación):'); away.forEach(t => lines.push(`    - ${t}`)); }
        lines.push('');
    }

    return lines.join('\n').trim();
}

async function copyToClipboard(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const copied = document.execCommand('copy');
            ta.remove();
            if (!copied) throw new Error('copy');
        }
        showToast('Resumen copiado');
    } catch {
        showToast('No se pudo copiar');
    }
}

export function renderResumenModule(container, { navigateToHome, renderHomeworkView, onNew }) {
    const p = state.persistence;
    const touched = computeTouchedProcesses(p);

    container.innerHTML = `
        <div class="module-view">
            <header class="tool-header" style="--module-color: var(--color-primary);">
                <p class="print-only-header"><strong>ACT In-Session</strong> · Resumen clínico de consulta</p>
                <button type="button" class="btn-ghost btn-icon" id="btn-back-resumen" aria-label="Volver a los procesos">←</button>
                <i data-lucide="clipboard-list" class="tool-header__icon"></i>
                <h2 class="tool-title" tabindex="-1">Resumen de sesión <small>${new Date(p.date).toLocaleDateString('es')}</small></h2>
                <button type="button" class="btn-ghost btn-icon" id="btn-print-resumen" aria-label="Imprimir o guardar como PDF" title="Imprimir o guardar como PDF"><i data-lucide="printer"></i></button>
            </header>

            <div class="tool-content">
                <section class="panel">
                    <h3 class="panel-title">Procesos que aparecieron</h3>
                    <ul class="process-list">
                        ${PROCESS_LABELS.map(([k, label]) => `
                            <li class="${touched[k] ? 'on' : ''}">${label}<span class="sr-only">${touched[k] ? ': apareció' : ': no apareció'}</span></li>
                        `).join('')}
                    </ul>
                    <p class="hint">Solo indica qué se usó. No mide avance, y no hace falta tocarlos todos.</p>
                </section>

                ${renderSummarySections(p)}

                <div class="summary-actions">
                    <button type="button" class="btn-primary" id="btn-export-json"><i data-lucide="download"></i>Exportar sesión</button>
                    <button type="button" class="btn-ghost" id="btn-copy-summary"><i data-lucide="copy"></i>Copiar texto</button>
                    <button type="button" class="btn-ghost" id="btn-homework-view"><i data-lucide="file-text"></i>Hoja del consultante</button>
                    <button type="button" class="btn-ghost" id="btn-new-session"><i data-lucide="file-plus"></i>Nueva sesión</button>
                </div>
                <p class="hint hint--center">La app no guarda sesiones: al cerrar la pestaña se borra. Exporta el archivo .json para el expediente o para retomarla después.</p>
            </div>
        </div>
    `;

    if (window.lucide) lucide.createIcons();

    document.getElementById('btn-print-resumen')?.addEventListener('click', () => window.print());
    document.getElementById('btn-back-resumen').addEventListener('click', navigateToHome);
    document.getElementById('btn-homework-view').addEventListener('click', () => renderHomeworkView(p));
    document.getElementById('btn-copy-summary').addEventListener('click', () => copyToClipboard(buildSummaryText(p)));
    document.getElementById('btn-export-json').addEventListener('click', () => {
        exportSessionToFile();
        showToast('Sesión exportada (.json)');
    });
    document.getElementById('btn-new-session').addEventListener('click', onNew);
}

export function renderHomeworkScreen(container, session, onBack) {
    const p = session || state.persistence;
    const g = p.grounding || {};

    const acciones = GROUNDING_TOOLS
        .filter(t => (g[t.key]?.accion || '').trim())
        .map(t => ({ label: t.label, text: esc(g[t.key].accion) }));

    const dianaSet = markedAreas(p).map(d => esc(d.label));
    const embrace = esc((p.dare?.E || '').trim());
    const pasoAccion = esc((p.paso?.accion || '').trim() || (p.smart?.S || '').trim());
    const pasoCuando = esc((p.paso?.cuando || '').trim());
    const pasoDisposicion = esc((p.paso?.disposicion || '').trim());
    const thoughts = (p.thoughts || []).map(thoughtText).map(esc).filter(Boolean).slice(0, 5);

    const block = (title, html) => html ? `
        <section class="panel">
            <h3 class="panel-title">${title}</h3>
            ${html}
        </section>
    ` : '';

    const bullets = (items) => `<ul class="plain-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    // The minimum step always shows: it used to vanish as soon as any other
    // tool had an action written down.
    const allActions = [
        ...(pasoAccion ? [`<strong>Paso mínimo${pasoCuando ? ` (${pasoCuando.toLowerCase()})` : ''}:</strong> ${pasoAccion}`] : []),
        ...acciones.map(a => `<strong>${a.label}:</strong> ${a.text}`)
    ];
    const direction = [
        ...(dianaSet.length ? [`Áreas que miraste: ${dianaSet.join(', ')}`] : []),
        ...(embrace ? [`Cómo quieres actuar: ${embrace}`] : [])
    ];
    const blocks = [
        block('Acciones que elegiste', allActions.length ? bullets(allActions) : ''),
        block('Lo que puede incomodarte en el camino', pasoDisposicion ? `<p>${pasoDisposicion}</p>` : ''),
        block('Lo que te importa', direction.length ? bullets(direction) : ''),
        block('Pensamientos para observar, no para resolver', thoughts.length ? bullets(thoughts) : '')
    ].join('');

    container.innerHTML = `
        <div class="module-view animate-slide-up">
            <header class="tool-header" style="--module-color: var(--color-primary);">
                <p class="print-only-header"><strong>ACT In-Session</strong> · Hoja del consultante</p>
                <button type="button" class="btn-ghost btn-icon" id="btn-back-homework" aria-label="Volver al resumen">←</button>
                <h2 class="tool-title" tabindex="-1">Hoja del consultante <small>${new Date(p.date).toLocaleDateString('es')}</small></h2>
                <button type="button" class="btn-ghost btn-icon" id="btn-print-homework" aria-label="Imprimir o guardar como PDF" title="Imprimir o guardar como PDF"><i data-lucide="printer"></i></button>
            </header>
            <div class="tool-content">
                ${blocks.trim() ? `
                    <p class="tool-intro">Lo que elegiste en la sesión. No son obligaciones ni metas: recuerdan hacia dónde quisiste moverte.</p>
                    ${blocks}
                ` : `
                    <section class="panel">
                        <p>Todavía no hay nada que llevar. Esta hoja se arma con el paso mínimo, la Diana y las acciones que se escriban en cada herramienta.</p>
                    </section>
                `}
            </div>
        </div>
    `;

    if (window.lucide) lucide.createIcons();
    document.getElementById('btn-print-homework')?.addEventListener('click', () => window.print());
    document.getElementById('btn-back-homework').addEventListener('click', onBack);
}
