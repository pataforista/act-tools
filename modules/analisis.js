/**
 * ACT In-Session - Análisis Module (Functional Analysis)
 */

import { state, saveState } from '../core/state.js';
import { MATRIX_QUADRANTS, MATRIX_ORDER } from '../data/config.js';
import {
    renderModuleHeader, attachHeaderEvents, renderGuideBadge, attachGuideBadgeEvents, renderToolTabs, attachToolTabs, focusInput, showToast
} from '../ui/utils.js';
import { escapeHTML as esc } from '../core/security.js';

export function renderAnalisisModule(container, module, { renderHome }) {
    const tools = [
        { id: 'matrix', title: 'Matriz', icon: 'layout-grid', render: renderMatrixTool },
        { id: 'costo', title: 'Costo de evitar', icon: 'scale', render: renderEvitacionTool }
    ];
    let activeToolId = 'matrix';

    const render = () => {
        container.innerHTML = `
            <div class="module-view animate-slide-up">
                ${renderModuleHeader(module)}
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

function renderMatrixTool(container) {
    let draft = '';
    let moving = null; // { qid, idx } — the item waiting for a new quadrant
    const matrix = state.persistence.matrix;

    const guide = renderGuideBadge({
        trigger: 'Decisiones difíciles o conductas repetidas cuya función no está clara.',
        intro: 'Vamos a repartir lo que te pasa en cuatro cuadros. Abajo va lo que solo tú notas: a la derecha, quién y qué te importa; a la izquierda, lo difícil que aparece. Arriba va lo que haces y otros podrían ver: a la izquierda, para alejarte de lo difícil; a la derecha, para acercarte a lo que te importa.',
        questions: [
            '¿Quién o qué te importa en esta situación?',
            '¿Qué aparece dentro que se pone en medio?',
            '¿Qué se te vería hacer para alejarte de eso? ¿Y para acercarte a quien o a lo que importa?'
        ],
        abort: 'La Matriz se vuelve una lista de conductas buenas y malas. La misma conducta puede servir un día para alejarse del malestar y otro para acercarse a lo que importa: preguntar para qué sirvió esa vez.'
    });

    const internalRender = () => {
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">${moving
                ? `¿Dónde va «${esc(matrix[moving.qid][moving.idx])}»? Toca un cuadro.`
                : 'Escribe algo que piensas, sientes o haces, y toca el cuadro donde va.'}</p>

                ${moving ? '<button type="button" class="btn-ghost btn-small btn-block" id="btn-cancel-move">Dejarlo donde estaba</button>' : `
                <label for="matrix-item-input" class="sr-only">Lo que quieres ubicar</label>
                <input type="text" id="matrix-item-input" class="input-field" placeholder="Por ejemplo: miedo a fallar" value="${esc(draft)}" autocomplete="off">
                `}

                <div class="matrix-axis" aria-hidden="true"><span>← Alejarme del malestar</span><span>Acercarme a lo que importa →</span></div>
                <div class="matrix-grid">
                    ${MATRIX_ORDER.map((id, i) => {
                    const cat = MATRIX_QUADRANTS[id];
                    return `${i % 2 === 0 ? `<p class="matrix-side">${cat.side === 'fuera' ? 'Por fuera: lo que se ve' : 'Por dentro: lo que solo noto yo'}</p>` : ''}
                        <section class="matrix-quadrant matrix-quadrant--${cat.dir}" data-id="${id}" aria-label="${cat.label}">
                            <button type="button" class="matrix-drop" data-quadrant="${id}">
                                <strong>${cat.label}</strong>
                                <small>${cat.sub}</small>
                                <span class="matrix-add">${moving ? 'Mover aquí' : '+ Poner aquí'}</span>
                            </button>
                            <ul>
                                ${matrix[id].map((item, i) => `
                                    <li class="matrix-item ${moving?.qid === id && moving.idx === i ? 'moving' : ''}">
                                        <span>${esc(item)}</span>
                                        <button type="button" class="item-remove-btn btn-move-matrix" data-qid="${id}" data-idx="${i}" aria-label="Mover ${esc(item)}"><i data-lucide="move"></i></button>
                                        <button type="button" class="item-remove-btn btn-del-matrix" data-qid="${id}" data-idx="${i}" aria-label="Quitar ${esc(item)}">×</button>
                                    </li>
                                `).join('')}
                            </ul>
                        </section>
                    `;
                }).join('')}
                </div>
            </div>
        `;
        attachGuideBadgeEvents(container);

        const input = document.getElementById('matrix-item-input');
        input?.addEventListener('input', () => { draft = input.value; });
        document.getElementById('btn-cancel-move')?.addEventListener('click', () => { moving = null; internalRender(); });

        container.querySelectorAll('[data-quadrant]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.quadrant;
                if (moving) {
                    const [item] = matrix[moving.qid].splice(moving.idx, 1);
                    matrix[target].push(item);
                    moving = null;
                } else {
                    const text = draft.trim();
                    if (!text) { input.focus(); return; }
                    matrix[target].push(text);
                    draft = '';
                }
                saveState();
                internalRender();
                focusInput(document.getElementById('matrix-item-input'));
            });
        });

        container.querySelectorAll('.btn-move-matrix').forEach(btn => {
            btn.addEventListener('click', () => {
                moving = { qid: btn.dataset.qid, idx: Number(btn.dataset.idx) };
                internalRender();
                document.getElementById('btn-cancel-move')?.focus({ preventScroll: true });
            });
        });

        container.querySelectorAll('.btn-del-matrix').forEach(btn => {
            btn.addEventListener('click', () => {
                const { qid } = btn.dataset;
                const idx = Number(btn.dataset.idx);
                const [removed] = matrix[qid].splice(idx, 1);
                moving = null;
                saveState();
                internalRender();
                showToast('Quitado de la Matriz', {
                    actionLabel: 'Deshacer',
                    onAction: () => {
                        matrix[qid].splice(idx, 0, removed);
                        moving = null; // its index no longer points at the same item
                        saveState();
                        if (container.isConnected) internalRender();
                    }
                });
            });
        });
    };
    internalRender();
    focusInput(document.getElementById('matrix-item-input'));
}

function renderEvitacionTool(container) {
    // Instead of cataloguing avoidance, the patient looks at both sides of each
    // move: what it gives soon, what it costs later (creative hopelessness).
    const list = state.persistence.evitacion;
    let draft = { tipo: '', alivio: '', costo: '' };

    // DOTS (Harris): Distraction, Opting out, Thinking, Substances and other
    // strategies. "O" is withdrawing from what matters, not leaning on people:
    // seeking support is not avoidance in itself.
    const prompts = [
        { label: 'Distraerme', hint: 'Me distraigo con ' },
        { label: 'Dejar de ir o hacer', hint: 'Dejo de ' },
        { label: 'Darle vueltas', hint: 'Le doy vueltas a ' },
        { label: 'Sustancias u otras', hint: 'Para no sentir, uso ' }
    ];

    const guide = renderGuideBadge({
        trigger: 'El paciente describe estrategias repetidas para no sentir. Útil para que mire, desde su propia experiencia, qué ha dado el control del malestar a largo plazo.',
        intro: 'No vamos a juzgar lo que haces para aliviarte. Vamos a mirar qué te da pronto y qué te ha costado con el tiempo.',
        questions: [
            '¿Qué te da en el momento?',
            '¿Qué te ha costado en tiempo, energía o cercanía con lo que importa?',
            'Después de todo lo que has intentado, ¿qué te dice tu experiencia?'
        ],
        abort: 'El paciente entra en autocrítica («qué mal lo hago»). Es comprensible haberlo intentado: volver a mirar costo y beneficio, sin culpa.'
    });

    const internalRender = (focusId) => {
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Lo que haces para no sentirte mal: qué te da en el momento y qué te cuesta después.</p>

                <section class="panel form-panel">
                    <div class="chip-list">
                        ${prompts.map(p => `<button type="button" class="chip btn-evit-prompt" data-hint="${esc(p.hint)}">${p.label}</button>`).join('')}
                    </div>
                    <div class="property-group">
                        <label for="evit-tipo">¿Qué haces?</label>
                        <input type="text" id="evit-tipo" class="input-field" value="${esc(draft.tipo)}" autocomplete="off">
                    </div>
                    <div class="property-group">
                        <label for="evit-alivio">¿Qué te da en el momento?</label>
                        <input type="text" id="evit-alivio" class="input-field" value="${esc(draft.alivio)}" autocomplete="off">
                    </div>
                    <div class="property-group">
                        <label for="evit-costo">¿Qué te cuesta con el tiempo?</label>
                        <input type="text" id="evit-costo" class="input-field" value="${esc(draft.costo)}" autocomplete="off">
                    </div>
                    <button type="button" id="btn-add-evit" class="btn-primary">Ver los dos lados</button>
                </section>

                ${list.map((e, i) => `
                    <article class="panel balance">
                        <div class="panel-head">
                            <strong>${esc(e.tipo) || 'Sin nombre'}</strong>
                            <button type="button" class="item-remove-btn btn-del-evit" data-idx="${i}" aria-label="Quitar ${esc(e.tipo) || 'este registro'}">×</button>
                        </div>
                        <dl>
                            <div><dt>En el momento</dt><dd>${esc(e.alivio) || '—'}</dd></div>
                            <div><dt>Con el tiempo</dt><dd>${esc(e.costo) || '—'}</dd></div>
                        </dl>
                    </article>
                `).join('')}
                ${list.length ? '<p class="tool-intro">Mirando los dos lados, ¿qué notas?</p>' : ''}
            </div>
        `;
        attachGuideBadgeEvents(container);
        if (focusId) {
            const el = document.getElementById(focusId);
            el.focus({ preventScroll: true });
            el.setSelectionRange(el.value.length, el.value.length);
        }

        const add = () => {
            const entry = { tipo: draft.tipo.trim(), alivio: draft.alivio.trim(), costo: draft.costo.trim() };
            if (!entry.tipo && !entry.alivio && !entry.costo) { document.getElementById('evit-tipo').focus(); return; }
            list.push(entry);
            draft = { tipo: '', alivio: '', costo: '' };
            saveState();
            internalRender();
        };

        const fields = ['tipo', 'alivio', 'costo'];
        fields.forEach((field, i) => {
            const el = document.getElementById(`evit-${field}`);
            el.addEventListener('input', () => { draft[field] = el.value; });
            // Enter moves on; it only adds from the last field, so half an entry
            // is never dropped onto the scale by accident.
            el.addEventListener('keydown', e => {
                if (e.key !== 'Enter') return;
                if (i < fields.length - 1) document.getElementById(`evit-${fields[i + 1]}`).focus();
                else add();
            });
        });
        document.getElementById('btn-add-evit').addEventListener('click', add);
        container.querySelectorAll('.btn-evit-prompt').forEach(btn => {
            btn.addEventListener('click', () => { draft.tipo = btn.dataset.hint; internalRender('evit-tipo'); });
        });
        container.querySelectorAll('.btn-del-evit').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.idx);
                const [removed] = list.splice(idx, 1);
                saveState();
                internalRender();
                showToast('Quitado', {
                    actionLabel: 'Deshacer',
                    onAction: () => {
                        list.splice(idx, 0, removed);
                        saveState();
                        if (container.isConnected) internalRender();
                    }
                });
            });
        });
    };
    internalRender();
}
