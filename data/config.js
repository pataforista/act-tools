/**
 * ACT In-Session - Module Configuration
 */

export const modules = [
    { id: 'hexaflex', title: 'Hexaflex', icon: 'navigation', color: '#f59e0b' },
    { id: 'abrirse', title: 'Abrirse', icon: 'lock-open', color: 'var(--hex-abrirse)' },
    // Defusión y Aceptación son dos entradas al mismo módulo (Abrirse), igual que
    // Valores y Acción lo son a "Hacer lo que importa".
    { id: 'defusion', title: 'Defusión', icon: 'message-circle', color: 'var(--hex-abrirse)' },
    { id: 'aceptacion', title: 'Aceptación', icon: 'lock-open', color: 'var(--hex-aceptacion)' },
    { id: 'presente', title: 'Momento Presente', icon: 'wind', color: 'var(--hex-presente)' },
    { id: 'yo', title: 'Yo Observador', icon: 'eye', color: 'var(--hex-yo)' },
    { id: 'importa', title: 'Valores', icon: 'target', color: 'var(--hex-valores)' },
    { id: 'accion', title: 'Acción Comprometida', icon: 'check-circle', color: 'var(--hex-accion)' },
    { id: 'analisis', title: 'Análisis Funcional', icon: 'search', color: 'var(--hex-analisis)' },
    { id: 'estres', title: 'Vaso de Estrés', icon: 'cup-soda', color: 'var(--hex-accion)' }
];

// Etiquetas compartidas por la herramienta FEAR → DARE y el resumen, para que
// ambas nombren igual la misma barrera.
export const FEAR_LABELS = {
    F: 'Fusión',
    E: 'Metas excesivas',
    A: 'Evitación del malestar',
    R: 'Alejamiento de los valores'
};
export const DARE_LABELS = {
    D: 'Defusión',
    A: 'Aceptación del malestar',
    R: 'Metas realistas',
    E: 'Encarnar los valores'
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
