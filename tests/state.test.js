import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultSession, normalizeSession, state, resetSession, loadSessionData, hasSessionContent } from '../core/state.js';

describe('core/state', () => {
    it('getDefaultSession debe devolver estructura canónica con valores por defecto', () => {
        const session = getDefaultSession();
        assert.ok(session.date);
        assert.ok(Array.isArray(session.thoughts));
        assert.ok(Array.isArray(session.weather));
        assert.equal(session.diana.length, 4);
        assert.ok(session.matrix.top_left);
        assert.ok(session.grounding.hojas);
        assert.ok(session.paso);
        assert.ok(session.fear);
        assert.ok(session.dare);
        assert.ok(Array.isArray(session.evitacion));
        assert.equal(session.estres.cupSize, 'medium');
    });

    it('normalizeSession debe rellenar campos faltantes sin sobrescribir existentes', () => {
        const partial = {
            thoughts: [{ text: 'Pensamiento A' }],
            matrix: { top_left: ['Item 1'] }
        };
        const normalized = normalizeSession(partial);
        assert.equal(normalized.thoughts.length, 1);
        assert.equal(normalized.matrix.top_left.length, 1);
        assert.equal(normalized.diana.length, 4);
        assert.equal(normalized.estres.cupSize, 'medium');
        assert.ok(Array.isArray(normalized.evitacion));
    });

    it('normalizeSession debe corregir tipos corruptos o anómalos de forma defensiva', () => {
        const corrupt = {
            thoughts: 'no-es-array',
            weather: 12345,
            matrix: 'corrupt-string',
            diana: 'no-array',
            estres: { cupSize: 'extra-gigante', load: 'no-array', responses: null }
        };
        const normalized = normalizeSession(corrupt);
        assert.ok(Array.isArray(normalized.thoughts));
        assert.equal(normalized.thoughts.length, 0);
        assert.ok(Array.isArray(normalized.weather));
        assert.ok(Array.isArray(normalized.matrix.top_left));
        assert.equal(normalized.diana.length, 4);
        assert.equal(normalized.estres.cupSize, 'medium');
        assert.ok(Array.isArray(normalized.estres.load));
        assert.ok(Array.isArray(normalized.estres.responses));
    });

    it('normalizeSession debe manejar null y undefined de forma segura', () => {
        const def1 = normalizeSession(null);
        assert.ok(Array.isArray(def1.thoughts));
        const def2 = normalizeSession(undefined);
        assert.ok(Array.isArray(def2.thoughts));
    });

    it('resetSession y loadSessionData deben actualizar el estado en memoria', () => {
        const custom = {
            thoughts: [{ text: 'Sesión cargada' }],
            matrix: { top_right: ['Valor vital'] }
        };
        loadSessionData(custom);
        assert.equal(state.persistence.thoughts[0].text, 'Sesión cargada');
        assert.equal(state.persistence.matrix.top_right[0], 'Valor vital');

        resetSession();
        assert.equal(state.persistence.thoughts.length, 0);
        assert.equal(state.persistence.matrix.top_right.length, 0);
    });

    it('distingue un área en el centro de la Diana de un área sin marcar', () => {
        const base = { id: 'work', label: 'Trabajo' };
        const { diana } = normalizeSession({ diana: [
            { ...base, x: 0, y: 0, marked: true },
            { ...base, x: 0, y: 0 },   // sesión antigua: no se puede saber
            { ...base, x: 40, y: 10 }  // sesión antigua: fuera del centro
        ] });
        assert.deepEqual(diana.map(d => d.marked), [true, false, true]);
    });

    it('descarta estilos inyectados en un .json importado', () => {
        const evil = 'red;background:url(https://example.com/x)';
        const n = normalizeSession({
            thoughts: [{ text: 'a', color: evil, size: evil, fontFamily: evil, mode: evil, blur: evil, x: evil }],
            weather: [{ text: 'b', x: evil, y: evil }],
            grounding: { radio: { customColor: evil, customFontSize: evil } }
        });
        assert.ok(!JSON.stringify(n).includes('url('));
    });

    it('conserva los formatos antiguos de pensamientos y clima en texto plano', () => {
        const n = normalizeSession({ thoughts: ['No puedo'], weather: ['Niebla'] });
        assert.equal(n.thoughts[0].text, 'No puedo');
        assert.equal(n.weather[0].text, 'Niebla');
        assert.ok(Number.isFinite(n.weather[0].x));
        assert.equal(n.practicado.stop, false);
    });

    it('normalizeSession convierte en texto o descarta lo que rompería las pantallas', () => {
        const n = normalizeSession({
            date: 'nunca', evitacion: [null, { tipo: 3 }], estres: { responses: [null, { text: 5, dir: 'otra' }] },
            paso: { accion: 7 }, fear: { F: 1 }, dare: { E: {} }, matrix: { top_left: [{ a: 1 }, 4, null, 'x'] },
            grounding: { hojas: { accion: 4 }, radio: { broadcast: 9, snippets: [{}, 'frase'] } },
            diana: [null, { id: 'a', label: 'Z', x: 9999, y: 0 }], smart: { S: 4 }
        });
        assert.ok(!Number.isNaN(Date.parse(n.date)));
        assert.deepEqual(n.evitacion, [{ tipo: '3', alivio: '', costo: '' }]);
        assert.deepEqual(n.estres.responses, [{ text: '5', dir: 'away' }]);
        assert.equal(n.paso.accion, '7');
        assert.equal(n.fear.F, '1');
        assert.equal(n.dare.E, '');
        assert.deepEqual(n.matrix.top_left, ['4', 'x']);
        assert.equal(n.grounding.hojas.accion, '4');
        assert.equal(n.grounding.radio.broadcast, '9');
        assert.deepEqual(n.grounding.radio.snippets, ['frase']);
        assert.equal(n.diana.length, 1);
        assert.equal(n.diana[0].x, 150);
        assert.equal(n.smart.S, '4');
    });

    it('una sesión válida sobrevive intacta a exportar y cargar', () => {
        const s = normalizeSession({ weather: ['Niebla'], thoughts: [{ text: 'No puedo' }], evitacion: [{ tipo: 'a', alivio: 'b', costo: 'c' }] });
        const copy = JSON.parse(JSON.stringify(s));
        assert.deepEqual(JSON.parse(JSON.stringify(normalizeSession(copy))), copy);
    });

    it('hasSessionContent distingue una sesión vacía de una con trabajo', () => {
        assert.equal(hasSessionContent(getDefaultSession()), false);
        const s = getDefaultSession();
        s.matrix.top_right.push('Mi hija');
        assert.equal(hasSessionContent(s), true);
    });
});
