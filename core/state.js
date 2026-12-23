/**
 * ACT In-Session - Core State Management
 *
 * v1.x (Acta de Congelación §4-5): la app NO mantiene registro longitudinal,
 * panel de consultantes ni comparación entre sesiones. Solo existe UNA sesión
 * de trabajo en memoria. Un autoguardado volátil en sessionStorage la protege
 * ante recargas accidentales dentro de la misma pestaña; se borra al cerrarla
 * o al iniciar/cargar una sesión nueva. El respaldo duradero es el JSON que el
 * clínico exporta a su expediente.
 */

const SESSION_KEY = 'act_session';

export const getDefaultSession = () => ({
    date: new Date().toISOString(),
    thoughts: [],
    weather: [],
    diana: [
        { id: 'work', label: 'Trabajo / Educación', x: 0, y: 0, marked: false },
        { id: 'relationships', label: 'Relaciones', x: 0, y: 0, marked: false },
        { id: 'personal', label: 'Personal / Salud', x: 0, y: 0, marked: false },
        { id: 'leisure', label: 'Ocio / Social', x: 0, y: 0, marked: false }
    ],
    matrix: { top_left: [], top_right: [], bottom_left: [], bottom_right: [] },
    grounding: {
        hojas: { contexto: '', aprendizaje: '', accion: '' },
        cielo: { contexto: '', aprendizaje: '', accion: '' },
        visualizador: { contexto: '', aprendizaje: '', accion: '' },
        radio: { contexto: '', aprendizaje: '', accion: '' },
        lucha: { contexto: '', aprendizaje: '', accion: '' }
    },
    paso: { area: '', accion: '', disposicion: '', cuando: '' },
    fear: { F: '', E: '', A: '', R: '' },
    dare: { D: '', A: '', R: '', E: '' },
    evitacion: [],
    // Prácticas sin texto que guardar: solo si se usaron, nunca cuántas veces.
    practicado: { stop: false, sentidos: false, hojas: false, lucha: false },
    estres: { cupSize: 'medium', load: [], responses: [] }
});

const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const clampNum = (v, min, max, fallback) => {
    if (v === null || v === undefined || v === '') return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const str = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
// Solo los campos de la plantilla, siempre como texto: el resto de la app llama a .trim().
const textFields = (v, def) => Object.fromEntries(Object.keys({ ...def, ...(isObj(v) ? v : {}) }).map(k => [k, str(v?.[k])]));
const textList = (v) => (Array.isArray(v) ? v.map(str).filter(t => t.trim()) : []);
const matchOr = (v, re, fallback) => (typeof v === 'string' && re.test(v) ? v : fallback);

// Los .json importados vienen de fuera: estos valores acaban dentro de
// atributos style, así que solo se aceptan los formatos que la app genera.
const COLOR_RE = /^#[0-9a-f]{3,8}$/i;
const SIZE_RE = /^\d+(\.\d+)?(rem|px|em)$/;
const FONT_RE = /^[\w\s',-]+$/;

function normalizeThought(t) {
    if (typeof t === 'string') return { text: t };
    if (!isObj(t)) return null;
    const out = { ...t, text: String(t.text ?? '') };
    out.color = matchOr(t.color, COLOR_RE, '#ffffff');
    out.size = matchOr(t.size, SIZE_RE, '0.9rem');
    out.fontFamily = matchOr(t.fontFamily, FONT_RE, "'Outfit', sans-serif");
    out.mode = ['glitch', 'wavy', 'mirror'].includes(t.mode) ? t.mode : null;
    out.blur = clampNum(t.blur, 0, 3, 0);
    out.opacity = clampNum(t.opacity, 0.45, 1, 1);
    out.spacing = clampNum(t.spacing, 0, 20, 0);
    out.rotateX = clampNum(t.rotateX, -60, 60, 0);
    out.rotateY = clampNum(t.rotateY, -30, 30, 0);
    out.x = clampNum(t.x, 0, 92, undefined);
    out.y = clampNum(t.y, 0, 88, undefined);
    return out;
}

function normalizeWeather(w, i) {
    const text = isObj(w) ? String(w.text ?? '') : String(w ?? '');
    return {
        text,
        x: clampNum(w?.x, 0, 90, 10 + (i % 3) * 25),
        y: clampNum(w?.y, 0, 80, 12 + (i % 4) * 18)
    };
}

function normalizeRadio(r) {
    const out = { ...r };
    ['broadcast', 'defusedText'].forEach(k => { if (k in out) out[k] = str(out[k]); });
    if ('snippets' in out) out.snippets = textList(out.snippets).slice(0, 8);
    if ('customColor' in out) out.customColor = matchOr(out.customColor, /^#[0-9a-f]{6}$/i, '#fbbf24');
    if ('customFontSize' in out) out.customFontSize = clampNum(out.customFontSize, 12, 32, 16);
    return out;
}

export function normalizeSession(session) {
    if (!session || typeof session !== 'object') return getDefaultSession();
    const def = getDefaultSession();

    const safeMatrix = (typeof session.matrix === 'object' && session.matrix !== null && !Array.isArray(session.matrix))
        ? {
            top_left: textList(session.matrix.top_left),
            top_right: textList(session.matrix.top_right),
            bottom_left: textList(session.matrix.bottom_left),
            bottom_right: textList(session.matrix.bottom_right)
        }
        : def.matrix;

    const dianaAreas = Array.isArray(session.diana) ? session.diana.filter(isObj) : [];
    const safeDiana = dianaAreas.length > 0
        ? dianaAreas.map(d => ({
            id: String(d.id || ''),
            label: String(d.label || ''),
            x: clampNum(d.x, -150, 150, 0),
            y: clampNum(d.y, -150, 150, 0),
            // Antes "sin marcar" y "en el centro" eran ambos (0, 0). En sesiones
            // antiguas solo se puede dar por marcada un área fuera del centro.
            marked: typeof d.marked === 'boolean' ? d.marked : (Number(d.x) || 0) !== 0 || (Number(d.y) || 0) !== 0
        }))
        : def.diana;

    const safeGrounding = { ...def.grounding };
    if (isObj(session.grounding)) {
        Object.entries(session.grounding).forEach(([k, v]) => {
            if (isObj(v)) safeGrounding[k] = { ...v, ...textFields({ contexto: v.contexto, aprendizaje: v.aprendizaje, accion: v.accion }) };
        });
        safeGrounding.radio = normalizeRadio(safeGrounding.radio);
    }

    const safeEstres = (typeof session.estres === 'object' && session.estres !== null)
        ? {
            cupSize: ['small', 'medium', 'large'].includes(session.estres.cupSize) ? session.estres.cupSize : 'medium',
            load: Array.isArray(session.estres.load)
                ? session.estres.load.filter(isObj).map(l => ({ label: String(l.label ?? ''), pct: clampNum(l.pct, 0, 100, 15) }))
                : [],
            responses: Array.isArray(session.estres.responses)
                ? session.estres.responses.filter(isObj).map(r => ({ text: str(r.text), dir: r.dir === 'toward' ? 'toward' : 'away' }))
                : []
        }
        : def.estres;

    return {
        ...def,
        ...session,
        date: Number.isNaN(Date.parse(session.date)) ? def.date : session.date,
        thoughts: Array.isArray(session.thoughts) ? session.thoughts.map(normalizeThought).filter(Boolean) : [],
        weather: Array.isArray(session.weather) ? session.weather.map(normalizeWeather) : [],
        diana: safeDiana,
        matrix: safeMatrix,
        grounding: safeGrounding,
        paso: textFields(session.paso, def.paso),
        fear: textFields(session.fear, def.fear),
        dare: textFields(session.dare, def.dare),
        evitacion: Array.isArray(session.evitacion)
            ? session.evitacion.filter(isObj).map(e => textFields(e, { tipo: '', alivio: '', costo: '' }))
            : [],
        // Formatos antiguos que el resumen todavía muestra.
        ...(isObj(session.smart) ? { smart: textFields(session.smart) } : { smart: undefined }),
        ...(isObj(session.dots) ? { dots: textFields(session.dots) } : { dots: undefined }),
        practicado: { ...def.practicado, ...(isObj(session.practicado) ? session.practicado : {}) },
        estres: safeEstres
    };
}

// Recupera el buffer volátil de la pestaña si existe (solo protección ante
// recarga accidental); si no, arranca una sesión nueva y vacía.
function loadBufferedSession() {
    try {
        if (typeof sessionStorage !== 'undefined') {
            const raw = sessionStorage.getItem(SESSION_KEY);
            if (raw) return normalizeSession(JSON.parse(raw));
        }
    } catch (e) {
        console.error('Error al leer la sesión en curso', e);
    }
    return getDefaultSession();
}

function getStoredTheme() {
    try {
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem('act_theme') === 'dark' ? 'dark' : 'light';
        }
    } catch (e) {
        // Fallback for sandboxed or private mode
    }
    return 'light';
}

export const state = {
    currentModule: 'active',
    activeModuleId: null,
    theme: getStoredTheme(),
    viewMode: 'hexaflex',
    persistence: loadBufferedSession()
};

// Autoguardado volátil: solo sobrevive a una recarga dentro de la misma
// pestaña. No es persistencia longitudinal ni permite comparar sesiones.
export function saveState() {
    try {
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(state.persistence));
        }
    } catch (e) {
        console.error('No se pudo autoguardar la sesión en curso', e);
    }
}

// ¿Hay algo que se perdería al reemplazar la sesión?
export function hasSessionContent(session = state.persistence) {
    const bare = (s) => JSON.stringify({ ...normalizeSession(s), date: '' });
    return bare(session) !== bare(getDefaultSession());
}

// Limpia la pantalla y comienza una sesión nueva y vacía.
export function resetSession() {
    state.persistence = getDefaultSession();
    saveState();
}

// Carga una sesión (p. ej. desde un JSON exportado) para retomar el trabajo.
export function loadSessionData(data) {
    const raw = data && data.session ? data.session : data;
    state.persistence = normalizeSession(raw);
    saveState();
}
