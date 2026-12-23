/**
 * ACT In-Session - Module Configuration
 */

// `plain` is what the patient reads first; `title` is the ACT term, in small, for
// the clinician.
export const modules = [
    { id: 'hexaflex', title: 'Hexaflex', icon: 'navigation', color: '#f59e0b' },
    { id: 'abrirse', title: 'Abrirse', icon: 'lock-open', color: 'var(--hex-abrirse)' },
    // Defusión y Aceptación son dos entradas al mismo módulo (Abrirse), igual que
    // Valores y Acción lo son a "Hacer lo que importa".
    { id: 'defusion', title: 'Defusión', plain: 'Tomar distancia', icon: 'message-circle', color: 'var(--hex-abrirse)' },
    { id: 'aceptacion', title: 'Aceptación', plain: 'Hacer lugar', icon: 'lock-open', color: 'var(--hex-aceptacion)' },
    { id: 'presente', title: 'Momento presente', plain: 'Estar aquí', icon: 'wind', color: 'var(--hex-presente)' },
    { id: 'yo', title: 'Yo observador', plain: 'Quien observa', icon: 'eye', color: 'var(--hex-yo)' },
    { id: 'importa', title: 'Valores', plain: 'Lo que me importa', icon: 'target', color: 'var(--hex-valores)' },
    { id: 'accion', title: 'Acción comprometida', plain: 'Dar un paso', icon: 'check-circle', color: 'var(--hex-accion)' },
    { id: 'analisis', title: 'Análisis funcional', plain: 'Entender qué pasa', icon: 'search', color: 'var(--hex-analisis)' },
    { id: 'estres', title: 'Vaso de estrés', icon: 'cup-soda', color: 'var(--hex-accion)' }
];

// Every tool: the tabs of each module and the panel that jumps to any of them.
// `process` is the entry of `modules` it works on.
export const TOOLS = [
    { id: 'visualizador', module: 'abrirse', process: 'defusion', title: 'Visualizador', icon: 'brain' },
    { id: 'hojas', module: 'abrirse', process: 'defusion', title: 'Hojas', icon: 'leaf' },
    { id: 'radio', module: 'abrirse', process: 'defusion', title: 'Radio', icon: 'radio' },
    { id: 'lucha', module: 'abrirse', process: 'aceptacion', title: 'Lucha', icon: 'zap' },
    { id: 'stop', module: 'presente', process: 'presente', title: 'STOP', icon: 'octagon' },
    { id: 'sentidos', module: 'presente', process: 'presente', title: '5 Sentidos', icon: 'hand' },
    { id: 'cielo', module: 'presente', process: 'yo', title: 'Cielo y Clima', icon: 'cloud' },
    { id: 'diana', module: 'importa', process: 'importa', title: 'Diana', icon: 'target' },
    { id: 'paso', module: 'importa', process: 'accion', title: 'Paso mínimo', icon: 'footprints' },
    { id: 'dare', module: 'importa', process: 'accion', title: 'Lo que me frena', icon: 'git-compare' },
    { id: 'matrix', module: 'analisis', process: 'analisis', title: 'Matriz', icon: 'layout-grid' },
    { id: 'costo', module: 'analisis', process: 'analisis', title: 'Costo de evitar', icon: 'scale' },
    { id: 'vaso', process: 'estres', title: 'Vaso de estrés', sub: 'Lo que llevo encima', icon: 'cup-soda' }
];

// Etiquetas compartidas por la herramienta FEAR → DARE y el resumen, para que
// ambas nombren igual la misma barrera.
export const FEAR_LABELS = {
    F: 'Me engancho con un pensamiento',
    E: 'Me exijo demasiado',
    A: 'Evito lo que me incomoda',
    R: 'Me alejo de lo que importa'
};
export const DARE_LABELS = {
    D: 'Tomo distancia del pensamiento',
    A: 'Le hago lugar a lo que siento',
    R: 'Busco un paso más pequeño',
    E: 'Actúo según lo que me importa'
};

// Orientación de Polk y Schoendorff: arriba lo que se ve por fuera, abajo lo que
// ocurre por dentro. "Alejarse" es del malestar, no de los valores.
// Las claves internas (top_left…) nombran la posición que cada cuadrante tenía
// antes; se conservan porque los .json ya exportados las usan. El orden en
// pantalla lo da MATRIX_ORDER.
export const MATRIX_QUADRANTS = {
    top_left: { label: 'Lo que aparece dentro', sub: 'Pensamientos y emociones que no querría tener', side: 'dentro', dir: 'away' },
    top_right: { label: 'Quién y qué me importa', sub: 'Personas y valores', side: 'dentro', dir: 'toward' },
    bottom_left: { label: 'Lo que hago para alejarme del malestar', sub: 'Lo que otros podrían ver', side: 'fuera', dir: 'away' },
    bottom_right: { label: 'Lo que hago para acercarme a lo que importa', sub: 'Lo que otros podrían ver', side: 'fuera', dir: 'toward' }
};
export const MATRIX_ORDER = ['bottom_left', 'bottom_right', 'top_left', 'top_right'];
