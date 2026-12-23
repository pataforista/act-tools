/**
 * ACT In-Session - Presente Module (Contact with the present / Observer self)
 */

import { state, saveState } from '../core/state.js';
import {
    renderModuleHeader, processOf, attachHeaderEvents, renderGuideBadge, attachGuideBadgeEvents, renderToolTabs, attachToolTabs,
    renderGrounding, attachGrounding, focusInput, findRoom, prefersReducedMotion, showToast
} from '../ui/utils.js';
import { skyScenery } from '../ui/arte.js';
import { escapeHTML as esc } from '../core/security.js';

export function renderPresenteModule(container, module, { renderHome, initialTool } = {}) {
    const tools = [
        { id: 'stop', title: 'STOP', icon: 'octagon', process: 'presente', render: renderSTOPTool },
        { id: 'sentidos', title: '5 Sentidos', icon: 'hand', process: 'presente', render: render5SentidosTool },
        { id: 'cielo', title: 'Cielo y Clima', icon: 'cloud', process: 'yo', render: renderCieloYClimaTool }
    ];

    let activeToolId = tools.some(t => t.id === initialTool) ? initialTool : 'stop';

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

// Only that the practice happened, so the summary can show it. Never how many
// times or how "well": there is nothing to complete here.
function markPracticed(key) {
    if (state.persistence.practicado[key]) return;
    state.persistence.practicado[key] = true;
    saveState();
}

function renderSTOPTool(container) {
    // STOP is experiential, not a set of cards to read: each letter is *done*.
    // Notes are ephemeral so the pause does not become self-monitoring.
    // "T" does not pace the breath: a rhythm to follow contradicts "sin
    // cambiarla" and turns contact with the present into a relaxation drill.
    const steps = [
        {
            title: 'S · Stop: detente',
            body: '<p class="step-text">Suelta lo que estabas haciendo. Por un momento no hay nada que resolver.</p>',
            next: 'Sigo'
        },
        {
            title: 'T · Toma una respiración',
            body: `
                <div class="breath-anchor" aria-hidden="true"><span></span><span></span><span></span></div>
                <p class="step-text">Nota dónde la sientes: nariz, pecho, abdomen. Déjala como está; no hace falta que sea lenta ni profunda.</p>
            `,
            next: 'Sigo'
        },
        {
            title: 'O · Observa',
            body: `
                <p class="step-text">¿Qué hay aquí ahora? Nómbralo, sin arreglarlo.</p>
                <div class="step-fields">
                    <label for="stop-body">En el cuerpo noto…</label>
                    <input type="text" id="stop-body" data-note="body" class="input-field" autocomplete="off">
                    <label for="stop-mind">En la mente aparece…</label>
                    <input type="text" id="stop-mind" data-note="mind" class="input-field" autocomplete="off">
                </div>
            `,
            next: 'Sigo'
        },
        {
            title: 'P · Prosigue',
            body: `
                <div class="step-fields">
                    <label for="stop-proceed">Con esto presente, ¿hacia dónde eliges dar el siguiente paso?</label>
                    <input type="text" id="stop-proceed" data-note="proceed" class="input-field" autocomplete="off">
                </div>
            `,
            next: 'Cerrar'
        }
    ];

    const guide = renderGuideBadge({
        trigger: 'Activación alta o reacción en automático: el paciente responde antes de notar qué está pasando.',
        intro: 'Vamos a hacer una pausa corta, en cuatro pasos: detenerte, respirar, observar y seguir. No es para calmarte: es para ver qué hay aquí antes de hacer lo siguiente.',
        questions: [
            '¿Qué estaba pasando justo antes de detenernos?',
            '¿Qué notas en el cuerpo? ¿Y en la mente?',
            'Con todo eso aquí, ¿qué eliges hacer ahora?'
        ],
        abort: 'El paciente comprueba si «ya se calmó» o usa la pausa para no sentir. Nombrarlo y volver a lo que está notando.'
    });

    let current = 0;
    const notes = { body: '', mind: '', proceed: '' };

    const internalRender = (moveFocus) => {
        const done = current >= steps.length;
        const s = steps[current];
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Una pausa corta para ver qué hay antes de seguir.</p>
                <div class="step-dots" aria-hidden="true">
                    ${steps.map((_, i) => `<span class="${i <= current ? 'on' : ''}"></span>`).join('')}
                </div>
                <section class="panel step-card">
                    ${done ? `
                        <h3 tabindex="-1">Nota que sigues aquí</h3>
                        ${notes.proceed.trim() ? `<p class="step-text">Elegiste: ${esc(notes.proceed.trim())}</p>` : '<p class="step-text">Lo que apareció puede seguir presente mientras das el siguiente paso.</p>'}
                        <button type="button" class="btn-ghost" id="stop-restart">Volver al inicio</button>
                    ` : `
                        <h3 tabindex="-1">${s.title}</h3>
                        ${s.body}
                        <div class="step-actions">
                            ${current > 0 ? '<button type="button" class="btn-ghost" id="stop-back">Anterior</button>' : ''}
                            <button type="button" class="btn-primary" id="stop-advance">${s.next}</button>
                        </div>
                    `}
                </section>
            </div>
        `;
        attachGuideBadgeEvents(container);
        if (moveFocus) container.querySelector('.step-card h3')?.focus({ preventScroll: true });

        container.querySelectorAll('[data-note]').forEach(el => {
            el.value = notes[el.dataset.note];
            el.addEventListener('input', () => { notes[el.dataset.note] = el.value; });
        });
        document.getElementById('stop-advance')?.addEventListener('click', () => {
            markPracticed('stop');
            current++;
            internalRender(true);
        });
        document.getElementById('stop-back')?.addEventListener('click', () => { current--; internalRender(true); });
        document.getElementById('stop-restart')?.addEventListener('click', () => {
            current = 0;
            notes.body = notes.mind = notes.proceed = '';
            internalRender(true);
        });
    };
    internalRender();
}

export function render5SentidosTool(container) {
    // Every lookup is scoped to `container`: this tool also runs inside SOS,
    // which can be opened on top of this very screen.
    // Writing is optional — naming aloud is the exercise — and the number is a
    // prompt, not a quota counting down.
    const senses = [
        { count: 5, item: 'cosas que puedes ver', icon: 'eye' },
        { count: 4, item: 'cosas que puedes tocar', icon: 'hand' },
        { count: 3, item: 'sonidos que puedes oír', icon: 'ear' },
        { count: 2, item: 'olores que puedes notar', icon: 'wind' },
        { count: 1, item: 'sabor o sensación en la boca', icon: 'smile' }
    ];
    const guide = renderGuideBadge({
        trigger: 'El paciente está absorto en la rumiación, la abstracción o una desconexión leve, y pierde contacto con la sala.',
        intro: 'Vamos a notar lo que hay alrededor: cosas que ves, tocas, oyes, hueles y saboreas. No es para tapar lo que sientes, sino para que las dos cosas quepan aquí. Dímelas en voz alta.',
        questions: [
            '¿Qué hay aquí, además de lo que estabas pensando?',
            '¿Sigue ahí lo que sentías mientras notas esto otro?',
            '¿Qué podemos hacer ahora, desde aquí?'
        ],
        abort: 'El paciente lo usa para distraerse de lo que siente, o la desconexión aumenta. Dejar el ejercicio y volver al contacto directo con el clínico.'
    });

    const q = (sel) => container.querySelector(sel);
    const answers = senses.map(() => []);
    let current = 0;

    const internalRender = (moveFocus) => {
        const done = current >= senses.length;
        const s = senses[current];
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Lo que hay alrededor, además de lo que ya sientes.</p>
                <div class="step-dots" aria-hidden="true">
                    ${senses.map((_, i) => `<span class="${i <= current ? 'on' : ''}"></span>`).join('')}
                </div>
                <section class="panel step-card">
                    ${done ? `
                        <h3 tabindex="-1">Nota que sigues aquí</h3>
                        <p class="step-text">Lo que sentías puede seguir presente, junto con la sala, los sonidos y tu cuerpo.</p>
                        <button type="button" class="btn-ghost" data-act="restart">Volver al inicio</button>
                    ` : `
                        <div class="sense-count"><i data-lucide="${s.icon}"></i>${s.count}</div>
                        <h3 tabindex="-1">${s.item}</h3>
                        <p class="hint">Nómbralas en voz alta. Escribirlas es opcional, y no hace falta llegar al número.</p>
                        <div class="input-row">
                            <input type="text" class="input-field" data-act="input" placeholder="Lo que notas" aria-label="${s.item}" autocomplete="off">
                            <button type="button" class="btn-ghost" data-act="add">Añadir</button>
                        </div>
                        <div class="chip-list">
                            ${answers[current].map((t, i) => `
                                <span class="chip sense-chip">${esc(t)}<button type="button" class="item-remove-btn" data-del="${i}" aria-label="Quitar ${esc(t)}">×</button></span>
                            `).join('')}
                        </div>
                        <div class="step-actions">
                            ${current > 0 ? '<button type="button" class="btn-ghost" data-act="prev">Anterior</button>' : ''}
                            <button type="button" class="btn-primary" data-act="next">${current === senses.length - 1 ? 'Cerrar' : 'Siguiente'}</button>
                        </div>
                    `}
                </section>
            </div>
        `;
        attachGuideBadgeEvents(container);
        if (moveFocus) q('.step-card h3')?.focus({ preventScroll: true });

        const input = q('[data-act="input"]');
        const add = () => {
            const v = input.value.trim();
            if (!v) { input.focus(); return; }
            answers[current].push(v);
            markPracticed('sentidos');
            internalRender();
            q('[data-act="input"]').focus({ preventScroll: true });
        };
        q('[data-act="add"]')?.addEventListener('click', add);
        input?.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
        container.querySelectorAll('[data-del]').forEach(btn => {
            btn.addEventListener('click', () => { answers[current].splice(Number(btn.dataset.del), 1); internalRender(); });
        });
        q('[data-act="next"]')?.addEventListener('click', () => { markPracticed('sentidos'); current++; internalRender(true); });
        q('[data-act="prev"]')?.addEventListener('click', () => { current--; internalRender(true); });
        q('[data-act="restart"]')?.addEventListener('click', () => {
            current = 0;
            answers.forEach(a => { a.length = 0; });
            internalRender(true);
        });
    };
    internalRender();
}

function renderCieloYClimaTool(container) {
    // Automatic day/night based on system hour
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour >= 19;

    const guide = renderGuideBadge({
        trigger: 'Confusión identitaria o fusión con estados emocionales intensos ("soy mi ansiedad", "soy así"). Útil para trabajar Yo Observador.',
        intro: 'Imagina que eres el cielo. Lo que piensas y sientes es el clima: a veces hay sol, a veces tormenta. El clima cambia y el cielo sigue ahí, con lugar para todo. Vamos a poner en el cielo lo que hay hoy.',
        questions: [
            'Tú estás notando estas nubes. ¿Cómo es mirarlas desde el cielo?',
            '¿El cielo cambió, o solo cambió el clima?',
            '¿Hay espacio para la tormenta sin que tú seas la tormenta?'
        ],
        abort: 'El paciente usa la metáfora para disociarse o evitar sentir. Si nota que "se va" en lugar de observar, detener y volver a anclar en sensaciones del cuerpo.'
    });

    const internalRender = () => {
        const typed = container.querySelector('#weather-input')?.value || ''; // half-written text survives
        window.anime?.remove?.(container.querySelectorAll('.cloud-item'));
        container.innerHTML = `
            <div class="tool-content">
                ${guide}
                <p class="tool-intro">Imagina que eres el cielo. Lo que piensas y sientes es el clima.</p>

                <div class="input-row">
                    <label for="weather-input" class="sr-only">Pensamiento o emoción</label>
                    <input type="text" id="weather-input" class="input-field" placeholder="Pensamiento o emoción" value="${esc(typed)}" autocomplete="off">
                    <button type="button" id="btn-add-weather" class="btn-primary">Al cielo</button>
                </div>

                <div class="scene sky-scene ${isNight ? 'sky-scene--night' : ''}">
                    ${skyScenery(isNight)}
                    ${state.persistence.weather.map((item, i) => `
                        <div class="cloud-item" style="left: ${Math.min(item.x, 55)}%; top: ${item.y}%;">
                            <span>${esc(item.text)}</span>
                            <button type="button" class="item-remove-btn btn-del-weather" data-idx="${i}" aria-label="Quitar ${esc(item.text)}">×</button>
                        </div>
                    `).join('')}
                    <p class="scene-caption">El clima cambia. El cielo le hace lugar.</p>
                </div>

                ${renderGrounding('cielo', [
                    '¿Cuándo aparece este clima en tu día a día?',
                    '¿Qué notaste al mirarlo desde el cielo?',
                    'Con este clima presente, ¿qué eliges hacer?'
                ])}
            </div>
        `;

        attachGuideBadgeEvents(container);
        attachGrounding('cielo');

        if (!prefersReducedMotion()) {
            anime({
                targets: '.cloud-item',
                translateX: () => [0, anime.random(-14, 14)],
                translateY: () => [0, anime.random(-8, 8)],
                duration: 10000,
                direction: 'alternate',
                loop: true,
                easing: 'easeInOutSine'
            });
        }

        const input = document.getElementById('weather-input');
        const addWeather = () => {
            const text = input.value.trim();
            if (!text) { input.focus(); return; }
            state.persistence.weather.push({ text, x: 4, y: 8 });
            input.value = '';
            internalRender();
            const clouds = [...container.querySelectorAll('.cloud-item')];
            const added = clouds.pop();
            // Clear of the caption, and with room at the top for the puffs of the cloud.
            const taken = [...clouds, container.querySelector('.scene-caption')];
            Object.assign(state.persistence.weather.at(-1), findRoom(added.parentElement, added, taken, { x: [4, 55], y: [8, 66] }));
            saveState();
            focusInput(document.getElementById('weather-input'));
        };
        document.getElementById('btn-add-weather').addEventListener('click', addWeather);
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') addWeather(); });

        container.querySelectorAll('.btn-del-weather').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx);
                const [removed] = state.persistence.weather.splice(idx, 1);
                saveState();
                internalRender();
                showToast('Quitado del cielo', {
                    actionLabel: 'Deshacer',
                    onAction: () => {
                        state.persistence.weather.splice(idx, 0, removed);
                        saveState();
                        if (container.isConnected) internalRender();
                    }
                });
            });
        });
    };
    internalRender();
    focusInput(document.getElementById('weather-input'));
}
