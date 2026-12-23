/**
 * ACT In-Session - Importa Module (Values / Committed Action)
 */

import { state, saveState } from '../core/state.js';
import { FEAR_LABELS, DARE_LABELS } from '../data/config.js';
import { renderModuleHeader, processOf, attachHeaderEvents, renderGuideBadge, attachGuideBadgeEvents, renderToolTabs, attachToolTabs } from '../ui/utils.js';
import { escapeHTML as esc } from '../core/security.js';

export function renderImportaModule(container, module, { renderHome, initialTool } = {}) {
    const tools = [
        { id: 'diana', title: 'Diana', icon: 'target', process: 'importa', render: renderDianaTool },
        { id: 'paso', title: 'Paso mínimo', icon: 'footprints', process: 'accion', render: renderPasoTool },
        { id: 'dare', title: 'FEAR → DARE', icon: 'git-compare', process: 'accion', render: renderDARETool }
    ];

    let activeToolId = tools.some(t => t.id === initialTool) ? initialTool : 'diana';

    const render = () => {
        container.innerHTML = `
            <div class="module-view animate-slide-up">
                ${renderModuleHeader(processOf(tools, activeToolId, module))}
                ${renderToolTabs(tools, activeToolId)}
                <div id="tool-container"></div>
            </div>
        `;
        attachHeaderEvents(renderHome);
        attachToolTabs(container, (id) => { activeToolId = id; render(); });
        tools.find(t => t.id === activeToolId).render(document.getElementById('tool-container'));
        if (window.lucide) lucide.createIcons();
    };
    render();
}

// Marks are stored in units of a 320-unit board, whatever its size on screen.
const DIANA_BOARD = 320;
const DIANA_RADIUS = 155;
const DIANA_EDGE = DIANA_RADIUS - 5;

export function dianaProximityLabel(area) {
    if (!area.marked) return 'Todavía sin marcar';
    const dist = Math.hypot(area.x, area.y) / DIANA_RADIUS;
    if (dist <= 0.33) return 'Mis acciones están cerca de lo que me importa aquí';
    if (dist <= 0.66) return 'Unas acciones se acercan, otras no';
    return 'Mis acciones están lejos, por ahora';
}

function renderDianaTool(container) {
    let selected = 0;
    const areas = state.persistence.diana;

    const guide = renderGuideBadge({
        trigger: 'Estancamiento o sensación de ir en automático. Útil para mirar la distancia entre lo que importa y lo que se ha hecho en las últimas semanas.',
        intro: 'El centro es vivir como quieres vivir en esta área. ¿Dónde caen tus acciones de las últimas dos semanas?',
        questions: [
            'Antes de marcar: en esta área, ¿qué tipo de persona quieres ser?',
            '¿Qué hiciste hace poco que te llevó a poner la marca ahí?',
            '¿Qué suele aparecer cuando quieres acercarte al centro?'
        ],
        abort: 'La marca se lee como una calificación o aparece autocrítica. No mide a la persona: muestra una dirección.'
    });

    const setMark = (x, y) => {
        const dist = Math.hypot(x, y);
        const k = dist > DIANA_EDGE ? DIANA_EDGE / dist : 1;
        Object.assign(areas[selected], { x: Math.round(x * k), y: Math.round(y * k), marked: true });
        saveState();
        update();
    };

    container.innerHTML = `
        <div class="tool-content">
            ${guide}
            <p class="tool-intro">¿Qué tan cerca están tus acciones recientes de lo que te importa?</p>

            <div class="area-selector" role="group" aria-label="Área de vida">
                ${areas.map((area, i) => `
                    <button type="button" class="btn-toggle" data-idx="${i}" style="--area: var(--area-${i % 4});"><span class="area-num">${i + 1}</span>${esc(area.label)}</button>
                `).join('')}
            </div>

            <div class="diana-target" id="diana-canvas" tabindex="0" role="application" aria-describedby="diana-status" aria-label="Diana. Toca el tablero o usa las flechas para situar la marca.">
                <div class="diana-ring" style="width: 64%;"></div>
                <div class="diana-ring diana-ring--core" style="width: 32%;"></div>
                <div id="diana-marks"></div>
            </div>
            <div class="diana-legend" aria-hidden="true"><span>Centro: vivo lo que me importa</span><span>Borde: lejos, por ahora</span></div>

            <p class="diana-status" id="diana-status" aria-live="polite"></p>

            <div class="btn-quad">
                <button type="button" class="btn-ghost btn-small" id="btn-diana-center">Al centro</button>
                <button type="button" class="btn-ghost btn-small" id="btn-diana-in">Acercar</button>
                <button type="button" class="btn-ghost btn-small" id="btn-diana-out">Alejar</button>
                <button type="button" class="btn-ghost btn-small" id="btn-diana-reset">Desmarcar</button>
            </div>
        </div>
    `;

    const board = document.getElementById('diana-canvas');
    const pct = (v) => `${50 + (v / DIANA_BOARD) * 100}%`;

    function update() {
        const area = areas[selected];
        document.getElementById('diana-marks').innerHTML = areas.map((a, i) => (a.marked ? `
            <div class="diana-mark ${i === selected ? 'active' : ''}" style="--area: var(--area-${i % 4}); left: ${pct(a.x)}; top: ${pct(a.y)};">${i + 1}</div>
        ` : '')).join('');
        document.getElementById('diana-status').textContent = `${area.label}: ${dianaProximityLabel(area)}`;
        container.querySelectorAll('[data-idx]').forEach((b, i) => {
            b.classList.toggle('active', i === selected);
            b.setAttribute('aria-pressed', String(i === selected));
        });
        ['btn-diana-in', 'btn-diana-out', 'btn-diana-reset'].forEach(id => { document.getElementById(id).disabled = !area.marked; });
    }

    attachGuideBadgeEvents(container);
    update();

    board.addEventListener('click', (e) => {
        const rect = board.getBoundingClientRect();
        const k = DIANA_BOARD / rect.width;
        const x = (e.clientX - rect.left - rect.width / 2) * k;
        const y = (e.clientY - rect.top - rect.height / 2) * k;
        if (Math.hypot(x, y) <= DIANA_BOARD / 2) setMark(x, y);
    });

    board.addEventListener('keydown', (e) => {
        const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
        if (!step) return;
        e.preventDefault();
        setMark(areas[selected].x + step[0], areas[selected].y + step[1]);
    });

    document.getElementById('btn-diana-center').addEventListener('click', () => setMark(0, 0));
    document.getElementById('btn-diana-in').addEventListener('click', () => setMark(areas[selected].x * 0.7, areas[selected].y * 0.7));
    document.getElementById('btn-diana-out').addEventListener('click', () => {
        const { x, y } = areas[selected];
        const dist = Math.hypot(x, y);
        if (dist < 20) setMark(0, 40); // from the centre there is no direction to scale
        else setMark(x * 1.35, y * 1.35);
    });
    document.getElementById('btn-diana-reset').addEventListener('click', () => {
        Object.assign(areas[selected], { x: 0, y: 0, marked: false });
        saveState();
        update();
        board.focus({ preventScroll: true });
    });
    container.querySelectorAll('[data-idx]').forEach(btn => {
        btn.addEventListener('click', () => { selected = Number(btn.dataset.idx); update(); });
    });
}

function renderPasoTool(container) {
    // A values-linked micro-commitment with willingness built in, instead of
    // achievement-framed criteria to fill.
    const paso = state.persistence.paso;
    const areas = state.persistence.diana;

    const guide = renderGuideBadge({
        trigger: 'El paciente identifica un valor pero no lo traduce en conducta, o plantea metas grandes o abstractas.',
        intro: 'No buscamos una gran meta. Buscamos el paso más pequeño que puedas dar hacia lo que importa, incluso llevando el malestar contigo.',
        questions: [
            '¿Es algo que vas a hacer, y no algo que vas a dejar de sentir o de hacer?',
            '¿Depende de ti, aunque los demás no cambien?',
            '¿Qué malestar estás dispuesto/a a llevar para darlo?'
        ],
        abort: 'El paso se vuelve una exigencia de rendimiento o se usa para calmar la culpa. Volver a la dirección, no al logro.'
    });

    container.innerHTML = `
        <div class="tool-content">
            ${guide}
            <p class="tool-intro">Un paso pequeño en una dirección que importa.</p>
            <section class="panel form-panel">
                <div class="property-group">
                    <span class="field-label" id="paso-area-label">¿Hacia qué área quieres moverte?</span>
                    <div class="area-selector" role="group" aria-labelledby="paso-area-label">
                        ${areas.map(a => `<button type="button" class="btn-toggle" data-field="area" data-value="${esc(a.label)}">${esc(a.label)}</button>`).join('')}
                    </div>
                </div>
                <div class="property-group">
                    <label for="paso-accion">El paso más pequeño que depende de ti</label>
                    <input type="text" id="paso-accion" class="input-field" value="${esc(paso.accion || '')}" placeholder="Voy a…" autocomplete="off">
                </div>
                <div class="property-group">
                    <label for="paso-disposicion">¿Qué malestar estás dispuesto/a a llevar contigo?</label>
                    <input type="text" id="paso-disposicion" class="input-field" value="${esc(paso.disposicion || '')}" placeholder="Le hago lugar a…" autocomplete="off">
                </div>
                <div class="property-group">
                    <span class="field-label" id="paso-cuando-label">¿Cuándo?</span>
                    <div class="btn-pair" role="group" aria-labelledby="paso-cuando-label">
                        ${['Hoy', 'Esta semana'].map(w => `<button type="button" class="btn-toggle" data-field="cuando" data-value="${w}">${w}</button>`).join('')}
                    </div>
                </div>
            </section>
        </div>
    `;

    attachGuideBadgeEvents(container);
    const update = () => container.querySelectorAll('[data-field]').forEach(b => {
        const on = paso[b.dataset.field] === b.dataset.value;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
    });
    update();
    container.querySelectorAll('[data-field]').forEach(btn => {
        btn.addEventListener('click', () => {
            const { field, value } = btn.dataset;
            paso[field] = paso[field] === value ? '' : value; // tap again to unset
            saveState();
            update();
        });
    });
    ['accion', 'disposicion'].forEach(k => {
        document.getElementById(`paso-${k}`).addEventListener('input', e => { paso[k] = e.target.value; saveState(); });
    });
}

function renderDARETool(container) {
    // One barrier → direction pivot at a time. The felt turn, not the
    // cataloguing, is the point.
    const { fear, dare } = state.persistence;

    const pivots = [
        { fearKey: 'F', fearQ: '¿Con qué pensamiento te estás enganchando?', dareKey: 'D', dareQ: '¿Cómo puedes tomar distancia de ese pensamiento?' },
        { fearKey: 'E', fearQ: '¿Qué te estás exigiendo que hoy es demasiado grande?', dareKey: 'R', dareQ: '¿Qué versión más pequeña sí es posible?' },
        { fearKey: 'A', fearQ: '¿Qué malestar estás evitando?', dareKey: 'A', dareQ: '¿A qué estás dispuesto/a a hacerle espacio?' },
        { fearKey: 'R', fearQ: '¿De qué valor te aleja esto?', dareKey: 'E', dareQ: '¿Qué valor quieres poner en lo que haces?' }
    ];

    const guide = renderGuideBadge({
        trigger: 'El paciente está trabado frente a una acción valiosa y aparecen barreras: fusión, metas excesivas, evitación o desconexión de los valores.',
        intro: 'No vamos a corregir nada. Frente a cada barrera vamos a girar hacia la dirección que eliges. Una barrera, un giro.',
        questions: [
            '¿Qué barrera está más viva ahora mismo?',
            'Si giras hacia la dirección, ¿qué aparece?',
            '¿Puede quedarse la barrera mientras tú te mueves?'
        ],
        abort: 'El giro se vuelve un «debería» o autoexigencia. Volver a que es una dirección elegida, no una obligación.'
    });

    const revealed = pivots.map(p => !!(dare[p.dareKey] || '').trim());
    let current = 0;

    const internalRender = (focusSel) => {
        const p = pivots[current];
        const has = (o, k) => (o[k] || '').trim();
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Empieza por la barrera que esté más viva. No hace falta pasar por todas.</p>

                <div class="btn-quad" role="group" aria-label="Barreras">
                    ${pivots.map((x, i) => `
                        <button type="button" class="btn-toggle ${i === current ? 'active' : ''}" data-pivot="${i}" aria-pressed="${i === current}">
                            ${FEAR_LABELS[x.fearKey]}${has(fear, x.fearKey) || has(dare, x.dareKey) ? ' ·' : ''}
                        </button>
                    `).join('')}
                </div>

                <section class="panel pivot pivot--away">
                    <h4>Barrera: ${FEAR_LABELS[p.fearKey]}</h4>
                    <label for="pivot-fear">${p.fearQ}</label>
                    <input type="text" id="pivot-fear" class="input-field" value="${esc(fear[p.fearKey] || '')}" autocomplete="off">
                </section>

                ${revealed[current] ? `
                    <section class="panel pivot pivot--toward">
                        <h4>Dirección: ${DARE_LABELS[p.dareKey]}</h4>
                        <label for="pivot-dare">${p.dareQ}</label>
                        <input type="text" id="pivot-dare" class="input-field" value="${esc(dare[p.dareKey] || '')}" autocomplete="off">
                    </section>
                ` : '<button type="button" class="btn-primary btn-block" id="btn-pivot-turn">Girar hacia la dirección</button>'}
            </div>
        `;
        attachGuideBadgeEvents(container);
        if (focusSel) container.querySelector(focusSel)?.focus({ preventScroll: true });

        document.getElementById('pivot-fear').addEventListener('input', (e) => { fear[p.fearKey] = e.target.value; saveState(); });
        document.getElementById('pivot-dare')?.addEventListener('input', (e) => { dare[p.dareKey] = e.target.value; saveState(); });
        document.getElementById('btn-pivot-turn')?.addEventListener('click', () => { revealed[current] = true; internalRender('#pivot-dare'); });
        container.querySelectorAll('[data-pivot]').forEach(btn => {
            btn.addEventListener('click', () => { current = Number(btn.dataset.pivot); internalRender(`[data-pivot="${current}"]`); });
        });
    };
    internalRender();
}
