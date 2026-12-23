/**
 * ACT In-Session - Exportar / Importar sesión (JSON)
 *
 * La app no guarda registro entre sesiones. El clínico exporta la sesión a un
 * archivo .json que puede compartir con el paciente o adjuntar al expediente,
 * y puede volver a cargarlo para retomar el mismo tema en otro momento.
 */

import { state, loadSessionData } from './state.js';

const SESSION_KEYS = ['thoughts', 'weather', 'diana', 'matrix', 'grounding', 'paso', 'fear', 'dare', 'evitacion', 'estres', 'date'];

export function buildSessionExport() {
    return {
        app: 'ACT In-Session',
        schema: 'act-session',
        version: 1,
        exportedAt: new Date().toISOString(),
        session: state.persistence
    };
}

function timestampSlug(d = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

// Descarga la sesión en curso como archivo .json.
export function exportSessionToFile() {
    const json = JSON.stringify(buildSessionExport(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sesion-act-${timestampSlug()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Valida que el objeto parseado sea (o contenga) una sesión ACT reconocible.
export function extractSession(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('El archivo no contiene un objeto JSON válido.');
    }
    const raw = (parsed.session && typeof parsed.session === 'object' && !Array.isArray(parsed.session))
        ? parsed.session
        : parsed;

    if (!SESSION_KEYS.some((k) => k in raw)) {
        throw new Error('El archivo no parece ser una sesión válida de ACT In-Session.');
    }
    return raw;
}

// Lee un archivo .json y carga su sesión en la app. `confirmReplace` se consulta
// solo si el archivo es válido. La promesa da false si la persona cancela.
export function importSessionFromFile(file, confirmReplace = () => true) {
    return new Promise((resolve, reject) => {
        if (!file) return reject(new Error('No se seleccionó ningún archivo.'));
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                let parsed;
                try {
                    parsed = JSON.parse(reader.result);
                } catch {
                    throw new Error('El archivo no es un .json válido.');
                }
                const session = extractSession(parsed);
                if (!await confirmReplace()) return resolve(false);
                loadSessionData(session);
                resolve(true);
            } catch (e) {
                reject(e);
            }
        };
        reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo.'));
        reader.readAsText(file);
    });
}
