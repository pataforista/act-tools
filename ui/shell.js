/**
 * ACT In-Session - The frame around every screen: the bar, the session menu and
 * the panel that jumps to any tool.
 */

import { modules, TOOLS } from '../data/config.js';
import { radioAudio } from '../core/audio.js';
import { escapeHTML as esc } from '../core/security.js';
import { openDialog, renderToolTabs, attachToolTabs } from './utils.js';

const SCREEN_KEY = 'act_screen';
const storage = (fn) => { try { return fn(sessionStorage); } catch { return null; } };

/** The screen to return to after a reload: only its name, never what was written. */
export function lastScreen() {
    return storage(s => JSON.parse(s.getItem(SCREEN_KEY)));
}

/**
 * Puts the open screen in the bar. `title` is the ACT term, shown small under
 * `plain`. With `canSwitch` the title opens the panel of tools.
 */
export function setBar({ id, title, plain, sub }, { tool, canSwitch = true } = {}) {
    storage(s => s.setItem(SCREEN_KEY, JSON.stringify({ id, tool })));
    const small = sub || (plain && title);
    const text = `<span>${esc(plain || title)}${small ? `<small>${esc(small)}</small>` : ''}</span>`;
    document.getElementById('bar-title').innerHTML = `
        <h1 class="sr-only">ACT In-Session</h1>
        <h2 class="bar-title" tabindex="-1">${canSwitch
            ? `<button type="button" id="btn-switch" aria-haspopup="dialog" title="Cambiar de herramienta">${text}<i data-lucide="chevron-down"></i></button>`
            : text}</h2>
    `;
    document.getElementById('btn-back').hidden = false;
    document.title = `${plain || title} · ACT In-Session`;
}

export function setHomeBar() {
    storage(s => s.removeItem(SCREEN_KEY));
    document.getElementById('bar-title').innerHTML = '<h1 class="brand">ACT In-Session</h1>';
    document.getElementById('btn-back').hidden = true;
    document.title = 'ACT In-Session';
}

/** A module: its tools as tabs, and the bar naming the process of the open one. */
export function renderToolModule(container, moduleId, renderers, initialTool) {
    const tools = TOOLS.filter(t => t.module === moduleId);
    let active = tools.find(t => t.id === initialTool) || tools[0];

    const render = () => {
        // Lucha under "Defusión" would mislabel what is being done.
        setBar(modules.find(m => m.id === active.process), { tool: active.id });
        container.innerHTML = `
            <div class="module-view">
                ${renderToolTabs(tools, active.id)}
                <div id="tool-container"></div>
            </div>
        `;
        attachToolTabs(container, (id) => {
            radioAudio.stop();
            active = tools.find(t => t.id === id);
            render();
        });
        renderers[active.id](document.getElementById('tool-container'));
        window.lucide?.createIcons();
    };
    render();
}

/** A sheet from the bottom on phones, a centred dialog elsewhere. Resolves with the value chosen. */
function openSheet(title, body) {
    const dialog = document.createElement('dialog');
    dialog.className = 'app-dialog sheet';
    dialog.setAttribute('aria-labelledby', 'sheet-title');
    dialog.innerHTML = `
        <form method="dialog">
            <header class="sheet-head">
                <h2 id="sheet-title" tabindex="-1" autofocus>${title}</h2>
                <button class="btn-icon" value="" aria-label="Cerrar"><i data-lucide="x"></i></button>
            </header>
            ${body}
        </form>
    `;
    document.body.appendChild(dialog);
    window.lucide?.createIcons();
    return openDialog(dialog);
}

/** Every tool in one place. Resolves with { id, tool }, or null if it was closed. */
export async function openSwitcher() {
    const here = lastScreen();
    const value = await openSheet('Herramientas', `
        <div class="switch-grid">
            ${TOOLS.map(t => {
        const process = modules.find(m => m.id === t.process);
        const current = here?.id === t.process && (!t.module || here.tool === t.id);
        return `
                <button value="${t.process}:${t.id}" style="--module-color: ${process.color};" ${current ? 'aria-current="page"' : ''}>
                    <i data-lucide="${t.icon}"></i><span>${t.title}<small>${t.sub || process.plain}</small></span>
                </button>`;
    }).join('')}
        </div>
    `);
    if (!value) return null;
    const [id, tool] = value.split(':');
    return here?.id === id && (id === 'estres' || here.tool === tool) ? null : { id, tool };
}

/** Resolves with the name of the action chosen, or ''. */
export function openSessionMenu(theme) {
    const item = (value, icon, label, hint) => `
        <button value="${value}"><i data-lucide="${icon}"></i><span>${label}${hint ? `<small>${hint}</small>` : ''}</span></button>`;
    return openSheet('Sesión', `
        <div class="menu-list">
            ${item('pause', 'pause', 'Pausar', 'Cubre la pantalla')}
            ${item('resumen', 'clipboard-list', 'Resumen de sesión', 'Revisar, imprimir o entregar la hoja')}
            ${item('export', 'download', 'Exportar', 'Guarda la sesión en un archivo')}
            ${item('import', 'folder-open', 'Cargar', 'Abre una sesión exportada')}
            ${item('theme', theme === 'dark' ? 'sun-medium' : 'moon', theme === 'dark' ? 'Tema claro' : 'Tema oscuro')}
            ${item('new', 'file-plus', 'Nueva sesión')}
        </div>
    `);
}
