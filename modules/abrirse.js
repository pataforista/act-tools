/**
 * ACT In-Session - Abrirse Module (Defusion / Acceptance)
 */

import { state, saveState } from '../core/state.js';
import { radioAudio } from '../core/audio.js';
import {
    renderModuleHeader, processOf, attachHeaderEvents, renderGuideBadge, attachGuideBadgeEvents, renderToolTabs, attachToolTabs,
    renderGrounding, attachGrounding, focusInput, prefersReducedMotion, showToast
} from '../ui/utils.js';
import { animateDefusion } from '../core/animations.js';
import { escapeHTML as esc } from '../core/security.js';

export function renderAbrirseModule(container, module, { renderHome, initialTool } = {}) {
    const tools = [
        { id: 'visualizador', title: 'Visualizador', icon: 'brain', process: 'defusion', render: renderVisualizadorPensamientosTool },
        { id: 'hojas', title: 'Hojas', icon: 'droplet', process: 'defusion', render: renderHojasAguaTool },
        { id: 'radio', title: 'Radio', icon: 'radio', process: 'defusion', render: renderRadioDoomGloomTool },
        { id: 'lucha', title: 'Lucha', icon: 'zap', process: 'aceptacion', render: renderInterruptorLuchaTool }
    ];

    let activeToolId = tools.some(t => t.id === initialTool) ? initialTool : 'visualizador';

    const render = () => {
        container.innerHTML = `
            <div class="module-view animate-slide-up">
                ${renderModuleHeader(processOf(tools, activeToolId, module))}
                ${renderToolTabs(tools, activeToolId)}
                <div id="tool-container"></div>
            </div>
        `;

        attachHeaderEvents(renderHome);
        attachToolTabs(container, (id) => {
            radioAudio.stop();
            activeToolId = id;
            render();
        });
        tools.find(t => t.id === activeToolId).render(document.getElementById('tool-container'));
        if (window.lucide) lucide.createIcons();
    };

    render();
}

// ─────────────────────────────────────────────────────────────────────────────
// VISUALIZADOR DE PENSAMIENTOS
// ─────────────────────────────────────────────────────────────────────────────

const THOUGHT_FONTS = [
    { id: "'Outfit', sans-serif", label: 'Outfit' },
    { id: "'Nunito', sans-serif", label: 'Nunito' },
    { id: "'Caveat', cursive", label: 'Caveat' },
    { id: "'Permanent Marker', cursive", label: 'Marker' },
    { id: "'Courier New', monospace", label: 'Mono' },
    { id: "'Poppins', sans-serif", label: 'Poppins' }
];
const THOUGHT_COLORS = [
    { id: '#ffffff', label: 'Blanco' },
    { id: '#ef4444', label: 'Rojo' },
    { id: '#3b82f6', label: 'Azul' },
    { id: '#f59e0b', label: 'Ámbar' },
    { id: '#10b981', label: 'Verde' }
];
const THOUGHT_SIZES = [
    { id: '0.7rem', label: 'Pequeño', short: 'P' },
    { id: '0.9rem', label: 'Mediano', short: 'M' },
    { id: '1.2rem', label: 'Grande', short: 'G' }
];
const THOUGHT_MODES = [
    { id: 'none', label: 'Normal' },
    { id: 'glitch', label: 'Interferencia' },
    { id: 'wavy', label: 'Ondulado' },
    { id: 'mirror', label: 'Espejo' }
];

function renderVisualizadorPensamientosTool(container) {
    let selectedThoughtIndex = null;
    let selectedColor = '#ffffff';
    let selectedSize = '0.9rem';
    let selectedFont = THOUGHT_FONTS[0].id;
    let styleOpen = false;
    let justAdded = false;

    const guide = renderGuideBadge({
        trigger: 'Rumiación activa o fusión con una narrativa («soy un fracaso», «nada mejora»). El paciente habla desde sus pensamientos, no sobre ellos.',
        intro: 'Vamos a poner esos pensamientos afuera y a verlos como objetos. No para que se vayan, sino para observarlos.',
        questions: [
            '¿Qué notas al verlo escrito ahí afuera?',
            '¿Es algo que eres, o algo que tu mente dice?',
            '¿Puedes observarlo sin que te lleve a hacer algo?'
        ],
        abort: 'El paciente usa la herramienta para «sacarse» pensamientos, o se fija en si el malestar baja. Detener y hablar directamente.'
    });

    const thoughts = () => state.persistence.thoughts;
    const tiltOf = (t) => (t.rotateX ? `perspective(500px) rotateX(${t.rotateX}deg) rotateY(${t.rotateY || 0}deg)` : 'none');

    // Style controls edit the selected thought; with none selected they set
    // the look of the next one.
    const styleControls = (color, size, font) => `
        <div class="style-row">
            <div class="color-picker" role="group" aria-label="Color">
                ${THOUGHT_COLORS.map(c => `
                    <button type="button" class="color-swatch" data-color="${c.id}" aria-label="${c.label}" aria-pressed="${color === c.id}" style="--swatch: ${c.id};"></button>
                `).join('')}
            </div>
            <div class="size-picker" role="group" aria-label="Tamaño">
                ${THOUGHT_SIZES.map(s => `
                    <button type="button" class="btn-toggle ${size === s.id ? 'active' : ''}" data-size="${s.id}" aria-label="${s.label}" aria-pressed="${size === s.id}">${s.short}</button>
                `).join('')}
            </div>
        </div>
        <div class="font-picker" role="group" aria-label="Letra">
            ${THOUGHT_FONTS.map(f => `
                <button type="button" class="btn-toggle ${font === f.id ? 'active' : ''}" data-font="${f.id}" aria-pressed="${font === f.id}" style="font-family: ${f.id};">${f.label}</button>
            `).join('')}
        </div>
    `;

    const slider = (id, label, min, max, step, value) => `
        <div class="property-group">
            <label for="${id}">${label}</label>
            <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" class="slider-act">
        </div>
    `;

    const internalRender = () => {
        window.anime?.remove?.(container.querySelectorAll('.thought-item'));
        const list = thoughts();
        const sel = selectedThoughtIndex !== null ? list[selectedThoughtIndex] : null;

        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Pon el pensamiento afuera para verlo. No es para que se vaya.</p>

                <div class="input-row">
                    <label for="thought-input" class="sr-only">Pensamiento</label>
                    <input type="text" id="thought-input" class="input-field" placeholder="Escribe un pensamiento" autocomplete="off">
                    <button type="button" id="btn-add-thought" class="btn-primary">Poner</button>
                </div>

                <div id="thoughts-list" class="scene thought-board" role="group" aria-label="Tablero de pensamientos">
                    ${list.length === 0 ? '<p class="scene-empty">Los pensamientos que escribas aparecen aquí.</p>' : ''}
                    ${list.map((t, i) => `
                        <div class="thought-item ${justAdded && i === list.length - 1 ? 'animate-scale-in' : ''}" data-index="${i}"
                             role="button" tabindex="0" aria-pressed="${selectedThoughtIndex === i}"
                             style="left: ${t.x ?? (8 + (i % 3) * 28)}%; top: ${t.y ?? (8 + (Math.floor(i / 3) % 4) * 20)}%; z-index: ${selectedThoughtIndex === i ? 100 : 10};">
                            <div class="thought-body ${selectedThoughtIndex === i ? 'selected' : ''}"
                                 style="font-size: ${esc(t.size || '0.9rem')}; color: ${esc(t.color || '#ffffff')}; opacity: ${t.opacity ?? 1}; filter: blur(${t.blur ?? 0}px);
                                        letter-spacing: ${t.spacing || 0}px; font-family: ${esc(t.fontFamily || selectedFont)}; transform: ${tiltOf(t)};">
                                <span class="thought-text ${t.mode ? `distort-${t.mode}` : ''}">${esc(t.text)}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
                ${list.length ? '<p class="hint hint--center">Toca un pensamiento para cambiar cómo se ve. Arrástralo, o usa las flechas, para moverlo.</p>' : ''}

                ${sel ? `
                <section id="property-panel" class="panel" aria-label="Pensamiento seleccionado">
                    <div class="panel-head">
                        <h4 class="panel-title">Este pensamiento</h4>
                        <button type="button" class="btn-ghost btn-small" id="btn-deselect">Listo</button>
                    </div>
                    <div class="property-group">
                        <label for="prop-text">Texto</label>
                        <input type="text" id="prop-text" class="input-field" value="${esc(sel.text)}" autocomplete="off">
                    </div>
                    ${styleControls(sel.color || selectedColor, sel.size || selectedSize, sel.fontFamily || selectedFont)}
                    <div class="property-grid">
                        ${slider('prop-blur', 'Nitidez → lejanía', 0, 3, 0.5, sel.blur || 0)}
                        ${slider('prop-opacity', 'Tenue → intenso', 0.45, 1, 0.05, sel.opacity ?? 1)}
                        ${slider('prop-spacing', 'Espacio entre letras', 0, 20, 1, sel.spacing || 0)}
                        ${slider('prop-rotateX', 'Ángulo desde el que lo ves', -60, 60, 1, sel.rotateX || 0)}
                    </div>
                    <div class="font-picker" role="group" aria-label="Efecto">
                        ${THOUGHT_MODES.map(m => `
                            <button type="button" class="btn-toggle ${(sel.mode || 'none') === m.id ? 'active' : ''}" data-mode="${m.id}" aria-pressed="${(sel.mode || 'none') === m.id}">${m.label}</button>
                        `).join('')}
                    </div>
                    <p class="hint">Cambia la forma, no el mensaje: sigue diciendo lo mismo. ¿Qué notas?</p>
                    <button type="button" class="btn-ghost btn-small" id="btn-delete-thought">Quitar del tablero</button>
                </section>
                ` : `
                <details class="panel" id="style-details" ${styleOpen ? 'open' : ''}>
                    <summary>Apariencia del próximo pensamiento</summary>
                    ${styleControls(selectedColor, selectedSize, selectedFont)}
                </details>
                `}

                ${renderGrounding('visualizador', [
                    '¿Dónde te enganchaste con este pensamiento?',
                    '¿Qué notaste al verlo como pensamiento?',
                    'Con este pensamiento presente, ¿qué eliges hacer?'
                ])}
            </div>
        `;
        justAdded = false;

        attachGuideBadgeEvents(container);
        attachGrounding('visualizador');

        const board = document.getElementById('thoughts-list');
        const input = document.getElementById('thought-input');
        const select = (idx) => { selectedThoughtIndex = idx; internalRender(); };
        const bodyOf = () => board.querySelector(`.thought-item[data-index="${selectedThoughtIndex}"] .thought-body`);

        document.getElementById('style-details')?.addEventListener('toggle', (e) => { styleOpen = e.target.open; });
        board.addEventListener('click', (e) => { if (e.target === board && selectedThoughtIndex !== null) select(null); });
        document.getElementById('btn-deselect')?.addEventListener('click', () => select(null));

        board.querySelectorAll('.thought-item').forEach(el => {
            // A tap selects (full re-render). A drag only touches el.style and
            // persists on release, so the element never jumps from under the finger.
            const idx = parseInt(el.dataset.index);
            const place = (x, y) => {
                const t = thoughts()[idx];
                t.x = Math.min(92, Math.max(0, x));
                t.y = Math.min(88, Math.max(0, y));
                el.style.left = `${t.x}%`;
                el.style.top = `${t.y}%`;
            };

            el.addEventListener('pointerdown', (e) => {
                const startX = e.clientX, startY = e.clientY;
                const originX = parseFloat(el.style.left) || 0;
                const originY = parseFloat(el.style.top) || 0;
                let moved = false;

                const onMove = (ev) => {
                    const dx = ev.clientX - startX, dy = ev.clientY - startY;
                    if (!moved && Math.hypot(dx, dy) < 4) return;
                    moved = true;
                    const rect = board.getBoundingClientRect();
                    place(originX + (dx / rect.width) * 100, originY + (dy / rect.height) * 100);
                };
                const finish = (ev) => {
                    document.removeEventListener('pointermove', onMove);
                    document.removeEventListener('pointerup', finish);
                    document.removeEventListener('pointercancel', finish);
                    if (moved) saveState();
                    else if (ev.type === 'pointerup') select(idx);
                };
                document.addEventListener('pointermove', onMove);
                document.addEventListener('pointerup', finish);
                document.addEventListener('pointercancel', finish);
            });

            el.addEventListener('keydown', (e) => {
                const step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
                if (step) {
                    e.preventDefault();
                    place((parseFloat(el.style.left) || 0) + step[0], (parseFloat(el.style.top) || 0) + step[1]);
                    saveState();
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    select(idx);
                    document.getElementById('prop-text')?.focus();
                }
            });
        });

        const addThought = () => {
            const val = input.value.trim();
            if (!val) { input.focus(); return; }
            thoughts().push({
                text: val,
                color: selectedColor,
                size: selectedSize,
                fontFamily: selectedFont,
                blur: 0,
                opacity: 1,
                x: 4 + Math.random() * 45,
                y: 6 + Math.random() * 66
            });
            saveState();
            selectedThoughtIndex = null;
            justAdded = true;
            internalRender();
            focusInput(document.getElementById('thought-input'));
        };
        document.getElementById('btn-add-thought').addEventListener('click', addThought);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') addThought(); });

        document.getElementById('btn-delete-thought')?.addEventListener('click', () => {
            const idx = selectedThoughtIndex;
            const [removed] = thoughts().splice(idx, 1);
            selectedThoughtIndex = null;
            saveState();
            internalRender();
            showToast('Quitado del tablero', {
                actionLabel: 'Deshacer',
                onAction: () => {
                    thoughts().splice(idx, 0, removed);
                    saveState();
                    if (container.isConnected) internalRender();
                }
            });
        });

        const bindProp = (id, apply) => {
            document.getElementById(id)?.addEventListener('input', (e) => {
                apply(thoughts()[selectedThoughtIndex], e.target.value, bodyOf());
                saveState();
            });
        };
        bindProp('prop-text', (t, v, el) => { t.text = v; el.querySelector('.thought-text').textContent = v; });
        bindProp('prop-blur', (t, v, el) => { t.blur = parseFloat(v); el.style.filter = `blur(${t.blur}px)`; });
        bindProp('prop-opacity', (t, v, el) => { t.opacity = parseFloat(v); el.style.opacity = t.opacity; });
        bindProp('prop-spacing', (t, v, el) => { t.spacing = parseFloat(v); el.style.letterSpacing = `${t.spacing}px`; });
        bindProp('prop-rotateX', (t, v, el) => {
            t.rotateX = parseFloat(v);
            t.rotateY = t.rotateX / 2;
            el.style.transform = tiltOf(t);
        });

        const bindStyle = (selector, attr, apply) => {
            container.querySelectorAll(selector).forEach(btn => {
                btn.addEventListener('click', () => {
                    apply(btn.dataset[attr], selectedThoughtIndex !== null ? thoughts()[selectedThoughtIndex] : null);
                    saveState();
                    const value = btn.dataset[attr];
                    internalRender();
                    [...container.querySelectorAll(selector)].find(b => b.dataset[attr] === value)?.focus({ preventScroll: true });
                });
            });
        };
        bindStyle('[data-color]', 'color', (v, t) => { if (t) t.color = v; else selectedColor = v; });
        bindStyle('[data-size]', 'size', (v, t) => { if (t) t.size = v; else selectedSize = v; });
        bindStyle('[data-font]', 'font', (v, t) => { if (t) t.fontFamily = v; else selectedFont = v; });
        bindStyle('[data-mode]', 'mode', (v, t) => { if (t) t.mode = v === 'none' ? null : v; });

        animateDefusion('.thought-item');
    };

    internalRender();
    focusInput(document.getElementById('thought-input'));
}

// ─────────────────────────────────────────────────────────────────────────────
// HOJAS EN EL ARROYO
// ─────────────────────────────────────────────────────────────────────────────

// Each leaf crosses at its own speed and comes back upstream: thoughts return,
// what changes is how they are looked at. The crossing runs on the leaf and the
// bobbing on an inner element. With both on one element, anime.js rewrote the
// whole transform twice per frame and the leaf never left the bank.
const LEAF_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>';
const LEAF_COLORS = ['#6ee7b7', '#fcd34d', '#a5e3ff', '#d9f99d'];
const MAX_LEAVES_ON_SCREEN = 12; // caps DOM growth over a long session

function renderHojasAguaTool(container) {
    const guide = renderGuideBadge({
        trigger: 'El paciente se queda atrapado en un pensamiento repetitivo o discute con él. Útil cuando hay fusión activa y el paciente «cree» el pensamiento.',
        intro: 'Imagina que estás sentado junto a un arroyo. Cada pensamiento que aparezca lo pones en una hoja y lo ves pasar. No para que se vaya: algunas hojas vuelven.',
        questions: [
            '¿Qué notas al ver pasar el pensamiento en lugar de agarrarlo?',
            '¿Volvió la hoja? ¿Qué hiciste cuando volvió?',
            '¿Quién está sentado en la orilla mirando las hojas?'
        ],
        abort: 'El paciente agrega pensamientos esperando que desaparezcan. Es control encubierto: pausar y explorarlo hablando.'
    });

    container.innerHTML = `
        <div class="tool-content">
            ${guide}
            <p class="tool-intro">Pon un pensamiento en una hoja y míralo pasar.</p>

            <div class="input-row">
                <label for="leaf-input" class="sr-only">Pensamiento para la hoja</label>
                <input type="text" id="leaf-input" class="input-field" placeholder="Escribe un pensamiento" autocomplete="off">
                <button type="button" id="btn-launch-leaf" class="btn-primary">A la hoja</button>
            </div>

            <div class="scene stream-scene">
                <div class="stream-flow"></div>
                <div id="leaves-container"></div>
                <p class="scene-caption">Los pensamientos pasan, y a veces vuelven. Tú sigues en la orilla.</p>
            </div>

            ${renderGrounding('hojas', [
                '¿En qué situación apareció este pensamiento?',
                '¿Qué notaste al observarlo en lugar de discutir con él?',
                'Aunque ese pensamiento esté ahí, ¿qué eliges hacer?'
            ])}
        </div>
    `;

    attachGuideBadgeEvents(container);
    attachGrounding('hojas');

    const input = document.getElementById('leaf-input');
    const leaves = document.getElementById('leaves-container');

    function launchLeaf(text) {
        while (leaves.children.length >= MAX_LEAVES_ON_SCREEN) {
            window.anime?.remove?.(leaves.firstElementChild);
            leaves.firstElementChild.remove();
        }

        const leaf = document.createElement('div');
        leaf.className = 'leaf-item';
        leaf.style.top = `${8 + Math.random() * 64}%`;
        leaf.style.color = LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)];
        leaf.innerHTML = `<div class="leaf-body">${LEAF_SVG}<span>${esc(text)}</span></div>`;
        leaves.appendChild(leaf);

        if (prefersReducedMotion()) {
            // No crossing, but the thought must still be in view.
            leaf.style.left = `${4 + Math.random() * 40}%`;
            return;
        }

        const width = leaf.offsetWidth;
        leaf.style.left = `-${width + 12}px`;
        const crossing = anime({
            targets: leaf,
            translateX: [0, leaves.parentElement.clientWidth + width + 24],
            duration: 11000 + Math.random() * 9000,
            easing: 'linear',
            loop: true
        });
        // First pass starts already in view: no wondering where the thought went.
        // (pause/play around seek: anime.js only re-bases its clock on play.)
        crossing.pause();
        crossing.seek?.(crossing.duration * (width + 20) / (leaves.parentElement.clientWidth + width + 24));
        crossing.play();

        // Gentle tilt only: the text has to stay readable the whole way.
        const bob = 4 + Math.random() * 7;
        const tilt = 3 + Math.random() * 5;
        anime({
            targets: leaf.firstElementChild,
            translateY: [-bob, bob],
            rotate: [-tilt, tilt],
            duration: 1600 + Math.random() * 1600,
            easing: 'easeInOutSine',
            direction: 'alternate',
            loop: true
        });
    }

    const submit = () => {
        const text = input.value.trim();
        if (!text) { input.focus(); return; }
        launchLeaf(text);
        input.value = '';
        state.persistence.practicado.hojas = true;
        saveState();
    };
    document.getElementById('btn-launch-leaf').addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    focusInput(input);
}

// ─────────────────────────────────────────────────────────────────────────────
// RADIO DOOM & GLOOM → DEFUSIÓN LINGÜÍSTICA
// ─────────────────────────────────────────────────────────────────────────────

function renderRadioDoomGloomTool(container) {
    const savedRadioData = state.persistence?.grounding?.radio || {};

    let broadcast = savedRadioData.broadcast || '';
    // How much attention the station gets — not whether it is on air. Lowering it
    // makes the text smaller, never illegible: the mind keeps broadcasting.
    let volume = 80;
    let tuning = 50;
    let defusedText = savedRadioData.defusedText || '';
    let customColor = savedRadioData.customColor || '#fbbf24';
    let customFontSize = Number(savedRadioData.customFontSize || 16);
    let textShape = savedRadioData.textShape || 'normal';
    let snippets = Array.isArray(savedRadioData.snippets) ? savedRadioData.snippets : [];
    let snippetDraft = '';
    let editorOpen = false;

    const stations = [
        { id: 'critic', label: '94.2 FM - El Crítico Interno', color: '#ef4444' },
        { id: 'future', label: '102.5 FM - Radio Catástrofe', color: '#f59e0b' },
        { id: 'past', label: '88.1 FM - Melancolía & Culpa', color: '#3b82f6' }
    ];

    const attentionScale = () => 0.75 + volume / 400;
    const staticOpacity = () => 0.08 + ((100 - volume) / 100) * 0.22;

    const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

    // Five real, distinct ACT defusion moves — not five wordings of the same
    // prefix trick. Each does something different to the thought: separates
    // it from the person, hands the voice back to "the mind", labels it as a
    // familiar story, or turns it into plain sound through repetition.
    const defusionTechniques = [
        {
            label: '«Estoy teniendo el pensamiento de que...»',
            hint: 'Separa el pensamiento de ti: no eres el pensamiento, lo estás teniendo.',
            apply: (t) => `Estoy teniendo el pensamiento de que ${lowerFirst(t)}`
        },
        {
            label: '«Mi mente me está diciendo que...»',
            hint: 'Le devuelve la voz a la mente, no a un hecho.',
            apply: (t) => `Mi mente me está diciendo que ${lowerFirst(t)}`
        },
        {
            label: '«Gracias, mente»',
            hint: 'Reconoce la intención de protegerte, sin obedecerla.',
            apply: (t) => `Gracias, mente, por decirme que ${lowerFirst(t)}`
        },
        {
            label: '«Ahí está esa historia otra vez...»',
            hint: 'Lo nombra como un relato conocido, no como una novedad urgente.',
            apply: (t) => `Ahí está esa historia otra vez: "${t}"`
        },
        {
            label: 'Repetirlo en voz alta',
            hint: 'Mejor con una sola palabra («fracaso»). Nota el sonido, no solo el significado.',
            apply: (t) => Array(6).fill(t).join(' · ')
        }
    ];

    const guide = renderGuideBadge({
        trigger: 'Pensamientos catastrofistas o crítica interna muy intensa. El paciente habla sobre sí mismo con juicios absolutos ("soy un fracaso", "todo va a salir mal").',
        intro: 'Vamos a poner ese pensamiento en una emisora de radio. Una voz que transmite, no una verdad. ¿Cuál sería el nombre de esa emisora?',
        questions: [
            '¿Puedes escuchar la voz sin creerle del todo?',
            '¿Qué notas si lo dices como «mi mente dice que…»?',
            '¿Cuánta atención le estás dando a esa emisora ahora mismo?'
        ],
        abort: 'El paciente se ríe de sus pensamientos de forma defensiva, intenta silenciar la emisora o usa la herramienta para evitar sentirlos. Detener y explorar qué está evitando.'
    });

    const attentionNote = () => (volume < 40
        ? 'La emisora sigue al aire, con más estática. Mandarla callar también es atenderla.'
        : 'La emisora suena de fondo o en primer plano. El mensaje es el mismo.');

    const internalRender = () => {
        const currentStation = stations[Math.floor((tuning / 101) * stations.length)];
        const shapeStyleMap = {
            normal: '',
            mayusculas: 'text-transform: uppercase;',
            espaciado: 'letter-spacing: 2px;',
            italica: 'font-style: italic;'
        };

        const persistRadioState = () => {
            Object.assign(state.persistence.grounding.radio, {
                broadcast,
                defusedText,
                customColor,
                customFontSize,
                textShape,
                snippets
            });
            saveState();
        };

        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Una voz que transmite. No hace falta apagarla ni obedecerla.</p>

                <div class="radio-interface scene" style="--station: ${currentStation.color};">
                    <div class="radio-screen">
                        <div class="noise-overlay" style="opacity: ${staticOpacity()};"></div>
                        <div class="radio-station" id="radio-station">${currentStation.label}</div>
                        <div id="broadcast-text" style="font-size: ${customFontSize}px; transform: scale(${attentionScale()}); color: ${esc(customColor)}; ${shapeStyleMap[textShape] || ''}">
                            ${broadcast ? `«${esc(broadcast)}»` : 'Buscando señal…'}
                        </div>
                    </div>
                    <div class="property-group">
                        <label for="radio-input">¿Qué dice la voz ahora mismo?</label>
                        <input type="text" id="radio-input" class="input-field" value="${esc(broadcast)}" autocomplete="off">
                    </div>
                    <div class="property-group">
                        <label for="radio-volume">Atención que le das</label>
                        <input type="range" id="radio-volume" min="0" max="100" value="${volume}" class="slider-act">
                        <p class="hint" id="radio-attention-note">${attentionNote()}</p>
                    </div>
                    <div class="property-group">
                        <label for="radio-tuning">Emisora</label>
                        <input type="range" id="radio-tuning" min="0" max="100" value="${tuning}" class="slider-act">
                    </div>
                </div>

                <section class="panel">
                    <h4 class="panel-title">Defusión lingüística</h4>
                    <p class="hint">Elige una técnica y edita el resultado como quieras.</p>
                    <div class="defusion-list" id="defusion-buttons">
                        ${defusionTechniques.map((d, i) => `
                            <button type="button" class="btn-defusion" data-idx="${i}">
                                <strong>${d.label}</strong>
                                <span>${d.hint}</span>
                            </button>
                        `).join('')}
                    </div>
                    <div class="property-group">
                        <label for="defused-result">Cómo suena ahora</label>
                        <textarea id="defused-result" class="input-field" rows="3">${esc(defusedText)}</textarea>
                    </div>
                    <div class="btn-pair">
                        <button type="button" id="btn-defused-broadcast" class="btn-ghost btn-small"><i data-lucide="radio"></i>Usar como emisión</button>
                        <button type="button" id="btn-defused-save" class="btn-ghost btn-small"><i data-lucide="bookmark"></i>Guardar frase</button>
                    </div>
                </section>

                <details class="panel" id="radio-editor" ${editorOpen ? 'open' : ''}>
                    <summary>Apariencia y frases guardadas${snippets.length ? ` (${snippets.length})` : ''}</summary>
                    <div class="radio-style">
                        <label>Color <input type="color" id="radio-color" value="${esc(customColor)}"></label>
                        <label>Tamaño <input type="range" id="radio-font-size" min="12" max="32" value="${customFontSize}" class="slider-act"></label>
                        <label>Forma
                            <select id="radio-shape" class="input-field">
                                ${[['normal', 'Normal'], ['mayusculas', 'MAYÚSCULAS'], ['espaciado', 'Espaciado'], ['italica', 'Itálica']].map(([v, l]) => `<option value="${v}" ${textShape === v ? 'selected' : ''}>${l}</option>`).join('')}
                            </select>
                        </label>
                    </div>
                    <div class="input-row">
                        <label for="snippet-input" class="sr-only">Frase para reutilizar</label>
                        <input type="text" id="snippet-input" class="input-field" placeholder="Frase para reutilizar" value="${esc(snippetDraft)}" autocomplete="off">
                        <button type="button" id="btn-add-snippet" class="btn-ghost">Guardar</button>
                    </div>
                    <div id="snippet-list" class="row-list">
                        ${snippets.length
                ? snippets.map((snippet, index) => `
                            <div class="row-item">
                                <button type="button" class="btn-use-snippet" data-index="${index}" title="Usar como emisión">${esc(snippet)}</button>
                                <button type="button" class="item-remove-btn btn-delete-snippet" data-index="${index}" aria-label="Quitar frase">×</button>
                            </div>
                        `).join('')
                : '<p class="hint">Todavía no hay frases guardadas.</p>'}
                    </div>
                </details>

                ${renderGrounding('radio', [
                    '¿En qué situación aparece esta emisora?',
                    '¿Qué notaste al escucharla como voz de la mente?',
                    'Con la emisora encendida, ¿qué eliges hacer?'
                ])}
            </div>
        `;

        attachGuideBadgeEvents(container);
        attachGrounding('radio');
        document.getElementById('radio-editor').addEventListener('toggle', (e) => { editorOpen = e.target.open; });

        document.getElementById('radio-input').addEventListener('input', (e) => {
            broadcast = e.target.value;
            const text = document.getElementById('broadcast-text');
            text.textContent = broadcast ? `«${broadcast}»` : 'Buscando señal…';
            persistRadioState();
        });

        document.getElementById('radio-volume').addEventListener('input', (e) => {
            volume = Number(e.target.value);
            radioAudio.setVolume((100 - volume) / 100);
            const overlay = container.querySelector('.noise-overlay');
            if (overlay) overlay.style.opacity = staticOpacity();
            document.getElementById('broadcast-text').style.transform = `scale(${attentionScale()})`;
            document.getElementById('radio-attention-note').textContent = attentionNote();
        });

        document.getElementById('radio-tuning').addEventListener('input', (e) => {
            tuning = Number(e.target.value);
            const station = stations[Math.floor((tuning / 101) * stations.length)];
            container.querySelector('.radio-interface').style.setProperty('--station', station.color);
            document.getElementById('radio-station').textContent = station.label;
        });

        document.getElementById('radio-color')?.addEventListener('input', (e) => {
            customColor = e.target.value;
            persistRadioState();
            const text = document.getElementById('broadcast-text');
            if (text) text.style.color = customColor;
        });

        document.getElementById('radio-font-size')?.addEventListener('input', (e) => {
            customFontSize = Number(e.target.value);
            persistRadioState();
            const text = document.getElementById('broadcast-text');
            if (text) text.style.fontSize = `${customFontSize}px`;
        });

        document.getElementById('radio-shape')?.addEventListener('change', (e) => {
            textShape = e.target.value;
            persistRadioState();
            internalRender();
        });

        document.getElementById('snippet-input')?.addEventListener('input', (e) => {
            snippetDraft = e.target.value;
        });

        document.getElementById('btn-add-snippet')?.addEventListener('click', () => {
            const cleanedSnippet = (document.getElementById('snippet-input')?.value || '').trim();
            if (!cleanedSnippet) return;
            snippets = [cleanedSnippet, ...snippets.filter((item) => item !== cleanedSnippet)].slice(0, 8);
            snippetDraft = '';
            persistRadioState();
            internalRender();
        });

        document.querySelectorAll('.btn-use-snippet').forEach((btn) => {
            btn.addEventListener('click', () => {
                const index = Number(btn.dataset.index);
                broadcast = snippets[index] || broadcast;
                persistRadioState();
                internalRender();
            });
        });

        document.querySelectorAll('.btn-delete-snippet').forEach((btn) => {
            btn.addEventListener('click', () => {
                const index = Number(btn.dataset.index);
                const [removed] = snippets.splice(index, 1);
                snippets = [...snippets];
                persistRadioState();
                internalRender();
                showToast('Frase quitada', {
                    actionLabel: 'Deshacer',
                    onAction: () => {
                        snippets.splice(index, 0, removed);
                        snippets = [...snippets];
                        persistRadioState();
                        if (container.isConnected) internalRender();
                    }
                });
            });
        });

        document.querySelectorAll('.btn-defusion').forEach(btn => {
            btn.addEventListener('click', () => {
                const technique = defusionTechniques[Number(btn.dataset.idx)];
                const base = broadcast.trim();
                if (!base) {
                    showToast('Escribe primero qué dice la voz');
                    document.getElementById('radio-input').focus();
                    return;
                }
                defusedText = technique.apply(base);

                const result = document.getElementById('defused-result');
                if (result) result.value = defusedText;

                container.querySelectorAll('.btn-defusion').forEach(b => b.classList.toggle('active', b === btn));
                persistRadioState();
            });
        });

        document.getElementById('defused-result')?.addEventListener('input', (e) => {
            defusedText = e.target.value;
            persistRadioState();
        });

        document.getElementById('btn-defused-broadcast')?.addEventListener('click', () => {
            if (!defusedText.trim()) return;
            broadcast = defusedText.trim();
            persistRadioState();
            internalRender();
        });

        document.getElementById('btn-defused-save')?.addEventListener('click', () => {
            const text = defusedText.trim();
            if (!text) return;
            snippets = [text, ...snippets.filter((item) => item !== text)].slice(0, 8);
            persistRadioState();
            internalRender();
            showToast('Frase guardada para reutilizar');
        });
    };

    internalRender();
}

// ─────────────────────────────────────────────────────────────────────────────
// INTERRUPTOR DE LA LUCHA
// ─────────────────────────────────────────────────────────────────────────────

function renderInterruptorLuchaTool(container) {
    // The tool starts by asking: it does not assume the person is struggling.
    // Two bars carry the metaphor. The experience stays exactly the same in both
    // positions; only the effort of fighting it is added or not. Nothing is timed
    // or counted, and nothing suggests that letting go makes the feeling smaller.
    let stance = null; // null | 'lucha' | 'disposicion'

    const guide = renderGuideBadge({
        trigger: 'El paciente describe resistencia activa a sentir, tensión corporal, o dice que «no quiere sentir esto». Útil para hacer visible la lucha que ya está ocurriendo.',
        intro: 'Quiero mostrarte algo. Con lo que estás sintiendo ahora, ¿estás peleando, o lo estás dejando estar?',
        questions: [
            '¿Dónde notas la pelea en el cuerpo?',
            'Al dejarla estar, ¿la emoción se fue, o sigue ahí?',
            '¿Qué podrías hacer con la energía que se va en pelear?'
        ],
        abort: 'El paciente cambia el interruptor una y otra vez buscando alivio, o se frustra porque la emoción sigue. La herramienta se volvió otro intento de control. Pausar.'
    });

    const copy = {
        lucha: { title: 'Lucha encendida', text: 'La emoción está, y además está el esfuerzo de pelear con ella.', note: '¿Qué te está pidiendo esta pelea?' },
        disposicion: { title: 'Lucha apagada', text: 'La emoción sigue aquí. Por un momento no peleas con ella.', note: '¿Qué notas ahora en el cuerpo?' }
    };

    container.innerHTML = `
        <div class="tool-content">
            ${guide}
            <section class="panel lucha" id="lucha-panel">
                <p class="tool-intro" id="lucha-question">Con lo que sientes ahora, ¿qué estás haciendo?</p>
                <div class="btn-pair" role="group" aria-labelledby="lucha-question">
                    <button type="button" class="btn-choice" data-stance="lucha" aria-pressed="false"><i data-lucide="zap"></i>Peleando con ello</button>
                    <button type="button" class="btn-choice" data-stance="disposicion" aria-pressed="false"><i data-lucide="waves"></i>Dejándolo estar</button>
                </div>
                <div id="lucha-body" hidden>
                    <h4 id="lucha-title" aria-live="polite"></h4>
                    <p class="hint" id="lucha-text"></p>
                    <div class="lucha-bar">
                        <span>La emoción</span>
                        <div class="bar"><div class="bar-fill bar-fill--emotion"></div></div>
                    </div>
                    <div class="lucha-bar">
                        <span>El esfuerzo de pelear</span>
                        <div class="bar"><div class="bar-fill bar-fill--effort"></div></div>
                    </div>
                    <p class="lucha-note" id="lucha-note"></p>
                </div>
            </section>

            ${renderGrounding('lucha', [
                '¿Cuándo aparece más esta lucha en tu semana?',
                '¿Qué notaste al dejar de pelear por un momento?',
                'Con esta emoción presente, ¿qué eliges hacer?'
            ])}
        </div>
    `;

    attachGuideBadgeEvents(container);
    attachGrounding('lucha');

    const panel = document.getElementById('lucha-panel');
    container.querySelectorAll('[data-stance]').forEach(btn => {
        btn.addEventListener('click', () => {
            stance = btn.dataset.stance;
            container.querySelectorAll('[data-stance]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
            document.getElementById('lucha-body').hidden = false;
            panel.dataset.stance = stance;
            document.getElementById('lucha-title').textContent = copy[stance].title;
            document.getElementById('lucha-text').textContent = copy[stance].text;
            document.getElementById('lucha-note').textContent = copy[stance].note;
            state.persistence.practicado.lucha = true;
            saveState();
        });
    });
}
