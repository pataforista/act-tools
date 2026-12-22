import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeTouchedProcesses, markedAreas } from '../modules/resumen.js';
import { weightLabel } from '../modules/estres.js';
import { dianaProximityLabel } from '../modules/importa.js';
import { getDefaultSession } from '../core/state.js';
import { modules, FEAR_LABELS, DARE_LABELS, MATRIX_QUADRANTS, MATRIX_ORDER } from '../data/config.js';

const touched = (edit) => {
    const session = getDefaultSession();
    edit?.(session);
    const result = computeTouchedProcesses(session);
    return Object.keys(result).filter(k => result[k]).sort();
};

describe('modules/resumen - Procesos que aparecieron', () => {
    it('una sesión vacía no muestra ningún proceso', () => {
        assert.deepEqual(touched(), []);
    });

    it('solo responde sí o no: nunca una puntuación', () => {
        const session = getDefaultSession();
        session.thoughts.push({ text: 'a' }, { text: 'b' }, { text: 'c' });
        for (const v of Object.values(computeTouchedProcesses(session))) assert.equal(typeof v, 'boolean');
    });

    it('cada herramienta cuenta para el proceso que trabaja', () => {
        assert.deepEqual(touched(s => { s.practicado.stop = true; }), ['presente']);
        assert.deepEqual(touched(s => { s.practicado.sentidos = true; }), ['presente']);
        assert.deepEqual(touched(s => { s.weather.push({ text: 'Tristeza' }); }), ['yo']);
        assert.deepEqual(touched(s => { s.thoughts.push({ text: 'No puedo' }); }), ['defusion']);
        assert.deepEqual(touched(s => { s.practicado.hojas = true; }), ['defusion']);
        assert.deepEqual(touched(s => { s.practicado.lucha = true; }), ['aceptacion']);
        assert.deepEqual(touched(s => { s.paso.accion = 'Llamar a mi hermana'; }), ['accion']);
        assert.deepEqual(touched(s => { s.paso.disposicion = 'La vergüenza'; }), ['aceptacion']);
        assert.deepEqual(touched(s => { s.evitacion.push({ tipo: 'x' }); }), ['analisis']);
        assert.deepEqual(touched(s => { s.estres.load.push({ label: 'x', pct: 15 }); }), ['analisis']);
    });

    it('una marca en el centro de la Diana cuenta; un área sin marcar, no', () => {
        const session = getDefaultSession();
        assert.equal(markedAreas(session).length, 0);
        Object.assign(session.diana[1], { x: 0, y: 0, marked: true });
        assert.deepEqual(markedAreas(session).map(d => d.id), ['relationships']);
        assert.equal(computeTouchedProcesses(session).valores, true);
    });
});

describe('Lenguaje de las herramientas', () => {
    it('el peso de la carga se dice con palabras, sin porcentajes', () => {
        assert.deepEqual([8, 15, 25].map(weightLabel), ['pesa poco', 'pesa', 'pesa mucho']);
        assert.equal(weightLabel(undefined), 'pesa poco');
    });

    it('la Diana distingue centro, zona media, borde y sin marcar', () => {
        const at = (x, marked = true) => dianaProximityLabel({ x, y: 0, marked });
        assert.equal(new Set([at(0), at(80), at(150), at(0, false)]).size, 4);
    });

    it('cada barrera FEAR y cada dirección DARE tienen nombre', () => {
        assert.deepEqual(Object.keys(FEAR_LABELS), ['F', 'E', 'A', 'R']);
        assert.deepEqual(Object.keys(DARE_LABELS).sort(), ['A', 'D', 'E', 'R']);
    });

    it('la Matriz muestra la conducta arriba, lo interior abajo y el acercamiento a la derecha', () => {
        const shown = MATRIX_ORDER.map(id => MATRIX_QUADRANTS[id]);
        assert.deepEqual(shown.map(q => q.side), ['fuera', 'fuera', 'dentro', 'dentro']);
        assert.deepEqual(shown.map(q => q.dir), ['away', 'toward', 'away', 'toward']);
    });

    it('un .json antiguo conserva el significado de cada cuadrante', () => {
        assert.equal(MATRIX_QUADRANTS.top_right.label, 'Quién y qué me importa');
        assert.equal(MATRIX_QUADRANTS.top_left.side, 'dentro');
        assert.equal(MATRIX_QUADRANTS.bottom_left.side, 'fuera');
    });
});

describe('data/config - Módulos del Hexaflex', () => {
    it('debe definir todos los módulos canónicos requeridos', () => {
        const ids = modules.map(m => m.id);
        const required = ['hexaflex', 'abrirse', 'presente', 'yo', 'importa', 'accion', 'defusion', 'aceptacion', 'analisis', 'estres'];
        for (const req of required) {
            assert.ok(ids.includes(req), `Falta el módulo requerido: ${req}`);
        }
    });

    it('no debe tener IDs duplicados y cada módulo debe tener propiedades completas', () => {
        const ids = modules.map(m => m.id);
        const uniqueIds = new Set(ids);
        assert.equal(ids.length, uniqueIds.size, 'No debe haber IDs duplicados en modules');

        for (const mod of modules) {
            assert.ok(mod.id && typeof mod.id === 'string');
            assert.ok(mod.title && typeof mod.title === 'string');
            assert.ok(mod.icon && typeof mod.icon === 'string');
            assert.ok(mod.color && typeof mod.color === 'string');
        }
    });
});
