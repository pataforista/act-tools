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
