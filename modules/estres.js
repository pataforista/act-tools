/**
 * ACT In-Session - Vaso de Estrés Module
 *
 * The cup is NOT something to empty: naming the load is *contact*, not
 * avoidance. Responses are sorted by workability — acercan / alejan — and
 * NEITHER empties the cup. More willingness is a bigger cup holding the same
 * liquid: the relationship changes, not the load.
 *
 * No percentages: the app used to assign a number to each stressor ("Ruptura
 * 25%"). How much something weighs is the person's to say, in words.
 */

import { state, saveState } from '../core/state.js';
import { renderModuleHeader, attachHeaderEvents, renderGuideBadge, attachGuideBadgeEvents, showToast, dismissToast, confirmDialog } from '../ui/utils.js';
import { escapeHTML as esc } from '../core/security.js';

const CAPACITY = { small: 1.3, medium: 1.0, large: 0.75 };

// `pct` stays as the stored field so exported sessions keep loading.
const WEIGHTS = [
    { pct: 8, label: 'pesa poco' },
    { pct: 15, label: 'pesa' },
    { pct: 25, label: 'pesa mucho' }
];
const weightIndex = (pct) => (pct <= 10 ? 0 : pct <= 15 ? 1 : 2);
export const weightLabel = (pct) => WEIGHTS[weightIndex(Number(pct) || 0)].label;

const STRESSORS = [
    {
        category: 'Trabajo / Estudio',
        icon: 'briefcase',
        items: [
            'Mucho trabajo',
            'Plazo de entrega',
            'Examen',
            'Reunión difícil',
            'Error cometido',
            'Presentación',
        ]
    },
    {
        category: 'Relaciones',
        icon: 'users',
        items: [
            'Discusión',
            'Soledad',
            'Conflicto familiar',
            'Ruptura',
            'Malentendido',
        ]
    },
    {
        category: 'Economía',
        icon: 'wallet',
        items: [
            'Deudas',
            'Trabajo inestable',
            'Gasto inesperado',
        ]
    },
    {
        category: 'Salud',
        icon: 'activity',
        items: [
            'Dolor crónico',
            'Insomnio',
            'Enfermedad',
            'Cansancio',
        ]
    },
    {
        category: 'Vida diaria',
        icon: 'clock',
        items: [
            'Poco tiempo',
            'Tráfico / transporte',
            'Ruido / molestias',
            'Noticias',
            'Demasiadas decisiones',
        ]
    }
];

// The drawing scales with 1/√factor so the liquid keeps the same area whatever
// the capacity: a wider cup visibly holds the same amount with more room.
// One neutral hue: green="safe" / red="danger" would bring the control agenda back.
function buildCupSVG(rawLoad, size) {
    const scale = 1 / Math.sqrt(CAPACITY[size]);
    const percent = Math.min(100, Math.max(0, rawLoad * CAPACITY[size]));
    const TOP = 14, BOTTOM = 206, H = BOTTOM - TOP;
    const y = TOP + H * (1 - percent / 100);
    return `
        <svg class="cup" viewBox="0 0 180 220" style="width: ${Math.round(118 * scale)}px;" role="img" aria-label="Vaso con carga">
            <defs><clipPath id="cup-clip"><path d="M14,${TOP} L166,${TOP} L146,${BOTTOM} L34,${BOTTOM} Z"/></clipPath></defs>
            <g clip-path="url(#cup-clip)">
                <rect x="0" y="${TOP}" width="180" height="${H}" class="cup-glass"/>
                <rect x="0" y="${y}" width="180" height="${BOTTOM - y}" class="cup-liquid"/>
                ${percent > 2 ? `<rect x="0" y="${y}" width="180" height="4" class="cup-surface"/>` : ''}
            </g>
            <path d="M14,${TOP} L34,${BOTTOM} L146,${BOTTOM} L166,${TOP}" class="cup-outline"/>
        </svg>
    `;
}

export function renderEstresModule(container, config, { renderHome }) {
    const est = state.persistence.estres;
    let activeTab = 'carga';
    let responseDraft = '';
    let loadDraft = '';

    const guide = renderGuideBadge({
        trigger: 'El paciente describe acumulación de estrés o intenta «vaciar» su malestar. Útil para separar la carga (lo que está) de la respuesta (lo que hace con ella).',
        intro: 'Este vaso es el espacio que tienes hoy, y el agua es lo que llevas encima. No vamos a vaciarlo a la fuerza. Vamos a ponerle nombre a lo que llevas y a mirar qué haces con ello: si te acerca o te aleja de lo que te importa.',
        questions: [
            '¿Qué estás llevando ahora mismo?',
            'Cuando aparece la presión, ¿qué haces? ¿Te acerca o te aleja?',
            'Con el vaso así, ¿qué movimiento pequeño es posible?'
        ],
        abort: 'El paciente busca cómo bajar el nivel, o elige «amplio» para que el vaso se vea menos lleno. Nombrar la agenda de control y volver a la disposición. Si la carga se puede resolver (una deuda, un conflicto), eso también es acción: hablarlo.'
    });

    container.innerHTML = `
        <div class="module-view animate-slide-up">
            ${renderModuleHeader(config)}
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">El agua es lo que llevas encima. El vaso es el espacio que tienes para llevarlo.</p>
                <div id="estres-body"></div>
            </div>
        </div>
    `;
    attachHeaderEvents(renderHome);
    attachGuideBadgeEvents(container);
    const body = container.querySelector('#estres-body');

    const statusText = () => {
        const pct = est.load.reduce((a, s) => a + (s.pct || 0), 0) * CAPACITY[est.cupSize];
        if (!est.load.length) return '¿Qué estás llevando ahora?';
        if (pct >= 100) return 'El vaso rebosa. Aun así, puedes elegir hacia dónde te mueves.';
        return 'Esto es lo que llevas. Nota cómo es llevarlo.';
    };

    const renderInner = (focusSel) => {
        const scroll = body.querySelector('#estres-scroll-area')?.scrollTop || 0;
        const toward = est.responses.filter(r => r.dir === 'toward');
        const away = est.responses.filter(r => r.dir === 'away');

        body.innerHTML = `
            <div class="cup-stage">
                ${buildCupSVG(est.load.reduce((a, s) => a + (s.pct || 0), 0), est.cupSize)}
                <div class="cup-side">
                    <p class="cup-status" aria-live="polite">${statusText()}</p>
                    <span class="field-label" id="cap-label">Espacio que sientes para llevarlo</span>
                    <div class="btn-trio" role="group" aria-labelledby="cap-label">
                        ${[['small', 'Poco'], ['medium', 'Medio'], ['large', 'Amplio']].map(([size, label]) => `
                            <button type="button" class="btn-toggle ${est.cupSize === size ? 'active' : ''}" data-size="${size}" aria-pressed="${est.cupSize === size}">${label}</button>
                        `).join('')}
                    </div>
                    ${est.load.length ? '<p class="hint">El agua es la misma. Cambia el vaso.</p>' : ''}
                </div>
            </div>

            <div class="tool-selector" style="--tabs: 2;" role="group" aria-label="Carga y respuestas">
                <button type="button" class="btn-tool ${activeTab === 'carga' ? 'active' : ''}" data-tab="carga" aria-pressed="${activeTab === 'carga'}"><span>Lo que llevo</span></button>
                <button type="button" class="btn-tool ${activeTab === 'respuestas' ? 'active' : ''}" data-tab="respuestas" aria-pressed="${activeTab === 'respuestas'}"><span>Lo que hago con ello</span></button>
            </div>
            <section class="panel">
                ${activeTab === 'carga' ? cargaTab() : respuestasTab(toward, away)}
            </section>
            <button type="button" id="btn-estres-reset" class="btn-ghost btn-small btn-block" ${est.load.length || est.responses.length ? '' : 'disabled'}>Reiniciar ejercicio</button>
        `;
        const area = body.querySelector('#estres-scroll-area');
        if (area) area.scrollTop = scroll;
        if (window.lucide) lucide.createIcons();
        attachEvents();
        if (focusSel) body.querySelector(focusSel)?.focus({ preventScroll: true });
    };

    const cargaTab = () => `
        <p class="hint">Ponerle nombre no lo hace más pesado: ya lo llevabas.</p>
        ${est.load.length ? `
            <p class="field-label">En el vaso. Toca el peso para cambiarlo.</p>
            <div class="chip-list">
                ${est.load.map((s, i) => `
                    <span class="chip">${esc(s.label)}
                        <button type="button" class="chip-weight" data-weight="${i}" aria-label="${esc(s.label)}: ${weightLabel(s.pct)}. Cambiar peso">${weightLabel(s.pct)}</button>
                        <button type="button" class="item-remove-btn" data-remove-load="${i}" aria-label="Quitar ${esc(s.label)}">×</button>
                    </span>
                `).join('')}
            </div>
        ` : ''}
        <div class="input-row">
            <label for="estres-custom-desc" class="sr-only">Otra cosa que llevas</label>
            <input id="estres-custom-desc" type="text" class="input-field" placeholder="Con tus palabras…" value="${esc(loadDraft)}" autocomplete="off">
            <button type="button" id="btn-custom-load" class="btn-primary">Añadir</button>
        </div>
        <div id="estres-scroll-area" class="stressor-list">
            ${STRESSORS.map(g => `
                <p class="field-label"><i data-lucide="${g.icon}"></i>${g.category}</p>
                <div class="chip-list">
                    ${g.items.map(label => `<button type="button" class="chip" data-load="${esc(label)}">${label}</button>`).join('')}
                </div>
            `).join('')}
        </div>
    `;

    const respuestasTab = (toward, away) => {
        const group = (title, arr, dir) => `
            <div class="response-group response-group--${dir}">
                <h3>${title}</h3>
                ${arr.length ? `<ul class="row-list">${arr.map(r => `
                    <li class="row-item"><span>${esc(r.text)}</span>
                        <button type="button" class="item-remove-btn" data-remove-resp="${est.responses.indexOf(r)}" aria-label="Quitar ${esc(r.text)}">×</button>
                    </li>`).join('')}</ul>` : '<p class="hint">Nada por ahora.</p>'}
            </div>
        `;
        return `
            <div class="property-group">
                <label for="estres-resp-input">Cuando aparece la presión, ¿qué haces?</label>
                <input id="estres-resp-input" type="text" class="input-field" value="${esc(responseDraft)}" autocomplete="off">
            </div>
            <div class="btn-pair">
                <button type="button" class="btn-dir btn-dir--away" data-dir="away">← Me aleja</button>
                <button type="button" class="btn-dir btn-dir--toward" data-dir="toward">Me acerca →</button>
            </div>
            <p class="hint">¿De lo que importa, o hacia lo que importa? Ninguna de las dos vacía el vaso.</p>
            ${group('Me aleja', away, 'away')}
            ${group('Me acerca', toward, 'toward')}
            ${toward.length && est.load.length ? '<p class="tool-intro">El vaso sigue igual de lleno, y aun así te mueves hacia lo que te importa.</p>' : ''}
        `;
    };

    // Remove one entry with undo, the same way for loads and responses.
    const removeWithUndo = (arr, idx, message) => {
        const [removed] = arr.splice(idx, 1);
        saveState();
        renderInner();
        showToast(message, {
            actionLabel: 'Deshacer',
            onAction: () => {
                arr.splice(idx, 0, removed);
                saveState();
                if (body.isConnected) renderInner();
            }
        });
    };

    function attachEvents() {
        const on = (sel, fn) => body.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));
        const addLoad = (label) => {
            est.load.push({ label, pct: WEIGHTS[1].pct });
            saveState();
        };

        on('[data-size]', el => { est.cupSize = el.dataset.size; saveState(); renderInner(`[data-size="${est.cupSize}"]`); });
        on('[data-tab]', el => { activeTab = el.dataset.tab; renderInner(`[data-tab="${activeTab}"]`); });
        on('[data-load]', el => { addLoad(el.dataset.load); renderInner(`[data-load="${el.dataset.load}"]`); });
        on('[data-weight]', el => {
            const i = Number(el.dataset.weight);
            est.load[i].pct = WEIGHTS[(weightIndex(est.load[i].pct) + 1) % WEIGHTS.length].pct;
            saveState();
            renderInner(`[data-weight="${i}"]`);
        });
        on('[data-remove-load]', el => removeWithUndo(est.load, Number(el.dataset.removeLoad), 'Quitado del vaso'));
        on('[data-remove-resp]', el => removeWithUndo(est.responses, Number(el.dataset.removeResp), 'Respuesta quitada'));

        const desc = body.querySelector('#estres-custom-desc');
        const addCustom = () => {
            const text = desc.value.trim();
            if (!text) { desc.focus(); return; }
            loadDraft = '';
            addLoad(text);
            renderInner('#estres-custom-desc');
        };
        desc?.addEventListener('input', () => { loadDraft = desc.value; });
        desc?.addEventListener('keydown', e => { if (e.key === 'Enter') addCustom(); });
        on('#btn-custom-load', addCustom);

        const resp = body.querySelector('#estres-resp-input');
        resp?.addEventListener('input', () => { responseDraft = resp.value; });
        on('[data-dir]', el => {
            const text = resp.value.trim();
            if (!text) { resp.focus(); return; }
            est.responses.push({ text, dir: el.dataset.dir });
            responseDraft = '';
            saveState();
            renderInner('#estres-resp-input');
        });

        on('#btn-estres-reset', async () => {
            const ok = await confirmDialog({ title: '¿Reiniciar el ejercicio?', text: 'Se borran la carga y las respuestas del vaso.', accept: 'Reiniciar' });
            if (!ok) return;
            dismissToast();
            est.load.length = 0;
            est.responses.length = 0;
            responseDraft = loadDraft = '';
            activeTab = 'carga';
            saveState();
            renderInner();
        });
    }

    renderInner();
}
