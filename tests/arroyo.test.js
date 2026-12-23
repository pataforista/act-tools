import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { progressAt, canAdvance, freestLane } from '../core/arroyo.js';

describe('Arroyo', () => {
    test('la hoja entra por un lado y sale por el otro, sea cual sea su vaivén', () => {
        for (const turns of [2, 3]) {
            assert.ok(Math.abs(progressAt(0, 1.25, turns)) < 1e-9);
            assert.ok(Math.abs(progressAt(1, 1.25, turns) - 1) < 1e-9);
        }
    });

    test('una hoja no cubre a la que lleva delante', () => {
        assert.equal(canAdvance(0, 150, 140), false);
        assert.equal(canAdvance(0, 150, 200), true);
        assert.equal(canAdvance(0, 150, null), true);
    });

    test('la hoja nueva entra por el carril con más agua libre', () => {
        assert.equal(freestLane([20, 350, 90]), 1);
        assert.equal(freestLane([350, 350, 350]), 0);
    });
});
