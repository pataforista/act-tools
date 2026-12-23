/**
 * ACT In-Session Instrument v1.x
 * Modular Entry Point
 *
 * v1.x sin registro longitudinal: la app abre en el Hexaflex de una sesión de
 * trabajo. Pausar / Exportar / Cargar / Nueva están en el menú de la barra.
 */

import { state, resetSession, hasSessionContent } from './core/state.js';
import { exportSessionToFile, importSessionFromFile } from './core/sessionio.js';
import { openLayer, closeAllLayers, goBack, initBack } from './core/back.js';
import { TOOLS } from './data/config.js';
import { renderHexaflexModule } from './modules/hexaflex.js';
import { renderAbrirseModule } from './modules/abrirse.js';
import { renderPresenteModule } from './modules/presente.js';
import { renderImportaModule } from './modules/importa.js';
import { renderAnalisisModule } from './modules/analisis.js';
import { renderResumenModule, renderHomeworkScreen } from './modules/resumen.js';
import { renderSOSModule } from './modules/sos.js';
import { renderEstresModule } from './modules/estres.js';
import { showToast, dismissToast, confirmDialog, openDialog, stopAnimations } from './ui/utils.js';
import { setHomeBar, lastScreen, openSwitcher, openSessionMenu } from './ui/shell.js';
import { radioAudio } from './core/audio.js';

const mainContent = document.getElementById('main-content');

/**
 * Session actions
 */

// Starting or loading a session replaces the one on screen, and there is no copy.
async function mayReplaceSession(title, verb) {
    if (!hasSessionContent()) return true;
    const answer = await confirmDialog({
        title,
        text: 'Se borra lo escrito en esta sesión y no queda copia.',
        safe: `Exportar y ${verb}`,
        accept: `${verb[0].toUpperCase()}${verb.slice(1)} sin exportar`
    });
    if (answer === 'safe') exportSessionToFile();
    return !!answer;
}

async function newSession() {
    if (!await mayReplaceSession('¿Empezar una sesión nueva?', 'empezar')) return;
    resetSession();
    await navigateToHome();
    showToast('Nueva sesión iniciada');
}

function exportSession() {
    exportSessionToFile();
    showToast('Sesión exportada (.json)');
}

function importSession() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;
        importSessionFromFile(file, () => mayReplaceSession('¿Cargar esta sesión?', 'cargar'))
            .then(async (loaded) => {
                if (!loaded) return;
                await navigateToHome();
                showToast('Sesión cargada');
            })
            .catch((err) => {
                console.error(err);
                showToast(err?.message || 'No se pudo cargar el archivo');
            });
    });
    input.click();
}

// While paused, a reload must not uncover the session.
const PAUSE_KEY = 'act_paused';
const markPaused = (on) => {
    try { on ? sessionStorage.setItem(PAUSE_KEY, '1') : sessionStorage.removeItem(PAUSE_KEY); } catch { /* storage blocked */ }
};
const wasPaused = () => { try { return !!sessionStorage.getItem(PAUSE_KEY); } catch { return false; } };

async function pause() {
    radioAudio.stop();
    markPaused(true);
    const dialog = document.createElement('dialog');
    dialog.id = 'pause-overlay';
    dialog.setAttribute('aria-labelledby', 'pause-title');
    dialog.innerHTML = `
        <form method="dialog">
            <i data-lucide="pause-circle"></i>
            <h2 id="pause-title">Sesión en pausa</h2>
            <p>El espacio queda en pausa. Retoma cuando lo decidas.</p>
            <button class="btn-primary" id="btn-resume-pause" autofocus>Reanudar</button>
        </form>
    `;
    document.body.appendChild(dialog);
    lucide.createIcons();
    await openDialog(dialog);
    markPaused(false);
}

function applyTheme() {
    document.body.setAttribute('data-theme', state.theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#1e293b' : '#ddf0e6');
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    try { localStorage.setItem('act_theme', state.theme); } catch { /* storage blocked: the theme lasts this visit */ }
}

/**
 * Screens. `nav` tells the entrance which way we are going.
 */

// Every screen change starts clean: no loops running on detached nodes, no
// radio static left on.
function leaveScreen(nav) {
    stopAnimations();
    radioAudio.stop();
    dismissToast();
    document.documentElement.dataset.nav = nav;
}

function enterScreen() {
    lucide.createIcons();
    window.scrollTo(0, 0);
    document.querySelector('.bar-title')?.focus({ preventScroll: true });
}

// Where the start screen was left, to come back to the same point.
let homeSpot = null;

function renderHome(nav = 'back') {
    leaveScreen(nav);
    setHomeBar();
    renderHexaflexModule(mainContent, { loadModule, onSwitch: switchTool });
    window.scrollTo(0, homeSpot?.y || 0);
    if (homeSpot) mainContent.querySelector(`[data-target="${homeSpot.id}"]`)?.focus({ preventScroll: true });
    homeSpot = null;
}

// Goes back through whatever is open; the lowest layer draws the start screen.
async function navigateToHome() {
    if (!await closeAllLayers()) renderHome();
    window.scrollTo(0, 0);
}

function renderResumenView(nav = 'forward') {
    leaveScreen(nav);
    renderResumenModule(mainContent, { renderHomeworkView, onNew: newSession });
    enterScreen();
}

function renderHomeworkView() {
    leaveScreen('forward');
    openLayer(() => renderResumenView('back'));
    renderHomeworkScreen(mainContent, state.persistence);
    enterScreen();
}

const MODULES = {
    abrirse: renderAbrirseModule,
    presente: renderPresenteModule,
    importa: renderImportaModule,
    analisis: renderAnalisisModule
};

/** Opens a process over the start screen, at `tool` or at its first tool. */
function loadModule(id, tool) {
    const entry = TOOLS.find(t => t.process === id && (!tool || t.id === tool));
    if (!entry && id !== 'resumen') return;
    homeSpot = { id, y: window.scrollY };
    openLayer(renderHome);
    if (id === 'resumen') {
        renderResumenView();
        return;
    }
    leaveScreen('forward');
    if (id === 'estres') renderEstresModule(mainContent);
    else MODULES[entry.module](mainContent, entry.id);
    enterScreen();
}

/** From any screen to any other: "back" still leads to the start, in one step. */
async function goTo(id, tool) {
    await closeAllLayers();
    loadModule(id, tool);
}

async function switchTool() {
    const target = await openSwitcher();
    if (target) await goTo(target.id, target.tool);
}

async function openMenu() {
    const action = await openSessionMenu(state.theme);
    if (action === 'pause') pause();
    else if (action === 'resumen' && lastScreen()?.id === 'hoja') goBack();
    else if (action === 'resumen' && lastScreen()?.id !== 'resumen') goTo('resumen');
    else if (action === 'export') exportSession();
    else if (action === 'import') importSession();
    else if (action === 'theme') toggleTheme();
    else if (action === 'new') newSession();
}

// A modal over the exercise: closing it leaves the exercise as it was.
async function openSOS() {
    radioAudio.stop();
    dismissToast();
    const dialog = document.createElement('dialog');
    dialog.id = 'sos-content';
    dialog.setAttribute('aria-labelledby', 'sos-title');
    document.body.appendChild(dialog);
    const cleanup = renderSOSModule(dialog);
    await openDialog(dialog);
    cleanup();
}

async function init() {
    applyTheme();
    document.getElementById('btn-back').addEventListener('click', goBack);
    document.getElementById('btn-menu').addEventListener('click', openMenu);
    document.getElementById('btn-sos').addEventListener('click', openSOS);
    // The title is drawn anew with each screen.
    document.getElementById('bar-title').addEventListener('click', (e) => {
        if (e.target.closest('#btn-switch')) switchTool();
    });

    // anime.js already suspends and resumes its own loops with the tab; pausing
    // them by hand left the exercise frozen on return. Only the audio needs it.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) radioAudio.stop();
    });

    // A reload, or a phone that closed the tab, returns to the same screen.
    const last = lastScreen();
    const paused = wasPaused();
    renderHome('none');
    lucide.createIcons();
    await initBack();
    if (last?.id === 'hoja') {
        loadModule('resumen');
        renderHomeworkView();
    } else if (last) {
        loadModule(last.id, last.tool);
    }
    if (paused) pause();
}

// Initial render
init();
