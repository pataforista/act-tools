/**
 * ACT In-Session Instrument v1.x
 * Modular Entry Point
 *
 * v1.x sin registro longitudinal: la app abre directamente en el Hexaflex de
 * una sesión de trabajo. Exportar / Cargar / Nueva viven en la cabecera.
 */

import { state, resetSession, hasSessionContent } from './core/state.js';
import { exportSessionToFile, importSessionFromFile } from './core/sessionio.js';
import { openLayer, closeAllLayers, initBack } from './core/back.js';
import { modules } from './data/config.js';
import { renderHexaflexModule } from './modules/hexaflex.js';
import { renderAbrirseModule } from './modules/abrirse.js';
import { renderPresenteModule } from './modules/presente.js';
import { renderImportaModule } from './modules/importa.js';
import { renderAnalisisModule } from './modules/analisis.js';
import { renderResumenModule, renderHomeworkScreen } from './modules/resumen.js';
import { renderSOSModule } from './modules/sos.js';
import { renderEstresModule } from './modules/estres.js';
import { showToast, dismissToast, confirmDialog, openDialog, stopAnimations } from './ui/utils.js';
import { radioAudio } from './core/audio.js';

const mainContent = document.getElementById('main-content');

/**
 * Global Routing
 */

// The SOS crisis button is a floating global control.
function setSosVisible(visible) {
    const btn = document.getElementById('btn-sos');
    if (btn) btn.style.display = visible ? 'flex' : 'none';
}

// Starting or loading a session replaces the one on screen, and there is no copy.
async function mayReplaceSession(title, accept) {
    return !hasSessionContent() || confirmDialog({
        title,
        text: 'Se borra lo que hay en pantalla. Si quieres conservarlo, cancela y exporta primero.',
        accept
    });
}

// Acciones de sesión disponibles en la cabecera del Hexaflex y en el Resumen.
const sessionMenu = {
    onNew: async () => {
        if (!await mayReplaceSession('¿Empezar una sesión nueva?', 'Empezar')) return;
        resetSession();
        await navigateToHome();
        showToast('Nueva sesión iniciada');
    },
    onExport: () => {
        exportSessionToFile();
        showToast('Sesión exportada (.json)');
    },
    onImport: () => triggerImport()
};

function triggerImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return;
        importSessionFromFile(file, () => mayReplaceSession('¿Cargar esta sesión?', 'Cargar'))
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

// Every screen change starts clean: no loops running on detached nodes, no
// radio static left on, and the new screen read from the top.
function leaveScreen() {
    stopAnimations();
    radioAudio.stop();
    dismissToast();
}

function enterScreen() {
    window.scrollTo(0, 0);
    mainContent.querySelector('h2')?.focus({ preventScroll: true });
}

// Goes back through whatever is open; the lowest layer draws the start screen.
async function navigateToHome() {
    if (!await closeAllLayers()) renderHome();
}

function renderHome() {
    leaveScreen();
    setSosVisible(true);
    renderHexaflexModule(mainContent, { modules, loadModule, renderHome: navigateToHome, togglePause, sessionMenu });
    window.scrollTo(0, 0);
}

function renderResumenView() {
    leaveScreen();
    renderResumenModule(mainContent, { navigateToHome, renderHomeworkView, onNew: sessionMenu.onNew });
    enterScreen();
}

function renderHomeworkView() {
    leaveScreen();
    const layer = openLayer(renderResumenView);
    renderHomeworkScreen(mainContent, state.persistence, layer.close);
    enterScreen();
}

function loadModule(id) {
    openLayer(renderHome);
    if (id === 'resumen') {
        renderResumenView();
        return;
    }
    leaveScreen();

    const config = modules.find(m => m.id === id);
    if (!config) return;

    if (id === 'abrirse' || id === 'defusion') renderAbrirseModule(mainContent, config, { renderHome: navigateToHome });
    else if (id === 'aceptacion') renderAbrirseModule(mainContent, config, { renderHome: navigateToHome, initialTool: 'lucha' });
    else if (id === 'presente') renderPresenteModule(mainContent, config, { renderHome: navigateToHome });
    else if (id === 'yo') renderPresenteModule(mainContent, config, { renderHome: navigateToHome, initialTool: 'cielo' });
    else if (id === 'importa') renderImportaModule(mainContent, config, { renderHome: navigateToHome });
    else if (id === 'accion') renderImportaModule(mainContent, config, { renderHome: navigateToHome, initialTool: 'paso' });
    else if (id === 'analisis') renderAnalisisModule(mainContent, config, { renderHome: navigateToHome });
    else if (id === 'estres') renderEstresModule(mainContent, config, { renderHome: navigateToHome });
    enterScreen();
}

function togglePause() {
    radioAudio.stop();
    // A native dialog: focus stays inside, Escape works wherever the focus is,
    // and it goes back to "Pausar" on close.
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
    openDialog(dialog);
}

function applyTheme() {
    document.body.setAttribute('data-theme', state.theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#1e293b' : '#ddf0e6');
}

function init() {
    initBack();
    renderHome();

    // Global Elements
    const sosBtn = document.getElementById('btn-sos');
    sosBtn?.addEventListener('click', () => {
        radioAudio.stop();
        dismissToast();
        const scrollBefore = window.scrollY;
        mainContent.style.display = 'none';
        setSosVisible(false); // the SOS screen has its own "Cerrar"; a second floating SOS button here is just clutter
        let sosContainer = document.getElementById('sos-content');
        if (!sosContainer) {
            sosContainer = document.createElement('main');
            sosContainer.id = 'sos-content';
            sosContainer.className = 'screen';
            mainContent.parentNode.insertBefore(sosContainer, mainContent.nextSibling);
        }
        sosContainer.style.display = 'block';

        const layer = openLayer(() => {
            window.removeEventListener('keydown', handleSosKey);
            cleanupSos?.();
            // Emptied, not just hidden: its fields share ids with the tool underneath.
            sosContainer.innerHTML = '';
            sosContainer.style.display = 'none';
            mainContent.style.display = 'block';
            setSosVisible(true);
            sosBtn.focus({ preventScroll: true });
            window.scrollTo(0, scrollBefore); // back to the exact point of the exercise
        });

        const handleSosKey = (e) => {
            if (e.key === 'Escape' && sosContainer.style.display !== 'none') {
                layer.close();
            }
        };

        window.addEventListener('keydown', handleSosKey);

        const cleanupSos = renderSOSModule(sosContainer, {
            navigateToHome: layer.close
        });
        window.scrollTo(0, 0);
    });

    const themeBtn = document.getElementById('theme-toggle');
    themeBtn?.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme();
        try { localStorage.setItem('act_theme', state.theme); } catch { /* storage blocked: the theme lasts this visit */ }
    });

    // anime.js already suspends and resumes its own loops with the tab; pausing
    // them by hand left the exercise frozen on return. Only the audio needs it.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) radioAudio.stop();
    });

    applyTheme();
    lucide.createIcons();
}

// Initial render
init();
