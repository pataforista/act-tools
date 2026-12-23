/**
 * ACT In-Session - The stream (Hojas)
 *
 * One loop drives the water and the leaves. Each leaf drifts at an uneven pace,
 * sometimes rests against a branch, leaves the scene and comes back in an
 * autumn tone. It always comes back: a thought that faded with each pass would
 * promise that watching it makes it go away (Marco Canónico, no-control).
 * Nothing is counted.
 */

import { leafSprite, branchSprite } from '../ui/arte.js';

const LANE_SPEEDS = [27, 32, 29]; // px per second
const SLOW_RATE = 0.5;
const BANK = 24;                  // px taken by each shore
const GAP = 10;                   // px between two leaves in a lane
const MAX_LEAVES = 12;            // caps DOM growth over a long session
const MAX_STILL_LEAVES = 6;       // as many as fit without covering each other
const BRANCHES = [{ at: 0.24, lane: 0 }, { at: 0.56, lane: 2 }, { at: 0.82, lane: 0 }];

const rand = (min, max) => min + Math.random() * (max - min);

/** Uneven advance: 0 → 0 and 1 → 1; above sway 1 the leaf eddies back a little. */
export const progressAt = (u, sway, turns) => u + (sway / (2 * Math.PI * turns)) * Math.sin(2 * Math.PI * turns * u);

/** The leaf ahead in the lane sets the limit, so no thought covers another. */
export const canAdvance = (x, width, ahead) => ahead === null || x + width + GAP <= ahead;

/** The lane with most free water at the entrance. `tails` = left edge of the last leaf in each. */
export function freestLane(tails) {
    return tails.reduce((best, x, i) => (x > tails[best] ? i : best), 0);
}

export function createStream(scene, { still = false } = {}) {
    const canvas = scene.querySelector('canvas');
    const layer = scene.querySelector('.leaves-layer');
    const ctx = canvas.getContext('2d');
    const water = createWater();
    let leaves = [];
    let width = 0, height = 0, last = null, time = 0, rate = 1, entries = 0;

    BRANCHES.forEach(({ at, lane }) => {
        const el = document.createElement('div');
        el.className = `stream-branch stream-branch--${lane === 0 ? 'top' : 'bottom'}`;
        el.style.left = `${at * 100}%`;
        el.innerHTML = branchSprite();
        layer.before(el);
    });

    const laneHeight = () => (height - BANK * 2) / LANE_SPEEDS.length;
    const drifting = (lane) => leaves.filter(l => l.lane === lane && l.wait <= 0);
    // Order of entry, not position: two leaves entering together would tie and
    // cross the whole stream one on top of the other.
    const aheadOf = (leaf) => drifting(leaf.lane).filter(l => l.entry < leaf.entry)
        .reduce((min, l) => (min === null ? l.x : Math.min(min, l.x)), null);

    function resize() {
        width = scene.clientWidth;
        height = scene.clientHeight;
        if (!width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        water(ctx, width, height, time);
        if (still) leaves.forEach(placeStill);
    }

    // Decides everything the next crossing needs: lane, pace and whether it rests.
    function enter(leaf) {
        const tails = LANE_SPEEDS.map((_, i) => Math.min(width, ...drifting(i).filter(l => l !== leaf).map(l => l.x)));
        leaf.lane = freestLane(tails);
        leaf.entry = ++entries;
        leaf.u = 0;
        // Already peeking in, unless the lane is busy: then right behind the last one.
        const ahead = aheadOf(leaf);
        leaf.startX = Math.min(-leaf.w * 0.55, ahead === null ? Infinity : ahead - leaf.w - GAP);
        leaf.x = leaf.startX;
        leaf.sway = rand(0.5, 1.25);
        leaf.turns = Math.random() < 0.5 ? 2 : 3;
        leaf.phase = rand(0, Math.PI * 2);
        const branch = BRANCHES.find(b => b.lane === leaf.lane && Math.random() < 0.35);
        leaf.restAt = branch ? branch.at : null;
        leaf.rest = branch ? rand(1.6, 3.6) : 0;
    }

    function placeStill(leaf) {
        const i = leaves.indexOf(leaf);
        const x = i % 2 ? width - leaf.w - 8 : 8;
        const y = BANK + laneHeight() * (Math.floor(i / 2) + 0.5) - leaf.h / 2;
        leaf.el.style.transform = `translate(${x}px, ${y}px)`;
    }

    function move(leaf, dt) {
        if (leaf.wait > 0) {
            leaf.wait -= dt;
            if (leaf.wait > 0) return;
            leaf.back = true;
            leaf.el.classList.add('leaf-item--back');
            leaf.el.querySelector('.leaf-art').innerHTML = leafSprite(true);
            enter(leaf);
            leaf.el.hidden = false;
        }

        const track = width + leaf.w * 0.05 - leaf.startX;
        const resting = leaf.restAt !== null && leaf.rest > 0 && leaf.x + leaf.w / 2 >= leaf.restAt * width;

        if (resting) {
            leaf.rest -= dt;
        } else {
            const u = leaf.u + (dt * LANE_SPEEDS[leaf.lane]) / track;
            const x = leaf.startX + track * progressAt(u, leaf.sway, leaf.turns);
            if (canAdvance(x, leaf.w, aheadOf(leaf))) {
                leaf.u = u;
                leaf.x = x;
            }
        }

        if (leaf.u >= 1) {
            leaf.el.hidden = true;
            leaf.wait = rand(3, 9);
            return;
        }

        const slack = Math.max(0, (laneHeight() - leaf.h) / 2);
        const y = BANK + laneHeight() * (leaf.lane + 0.5) - leaf.h / 2
            + Math.sin(time * 0.7 + leaf.phase) * Math.min(slack, 7) + Math.sin(time * 1.9 + leaf.phase) * 1.5;
        // Gentle tilt only: the text has to stay readable the whole way.
        const tilt = Math.sin(time * 0.55 + leaf.phase) * 5 + (resting ? Math.sin(time * 3) * 2 : 0);
        leaf.el.style.transform = `translate(${leaf.x}px, ${y}px) rotate(${tilt}deg)`;
    }

    function frame(now) {
        if (!scene.isConnected) { observer.disconnect(); return; }
        requestAnimationFrame(frame);
        // Capped: after a hidden tab the leaves go on from where they were.
        const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000) * rate;
        last = now;
        if (!scene.offsetParent) return; // SOS is open on top
        time += dt;
        water(ctx, width, height, time);
        leaves.forEach(l => move(l, dt));
    }

    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    resize();
    if (!still) requestAnimationFrame(frame);

    return {
        setSlow(slow) { rate = slow ? SLOW_RATE : 1; },
        launch(text) {
            if (leaves.length >= (still ? MAX_STILL_LEAVES : MAX_LEAVES)) {
                const oldest = leaves.find(l => l.wait > 0) || leaves[0];
                oldest.el.remove();
                leaves = leaves.filter(l => l !== oldest);
            }
            const el = document.createElement('div');
            el.className = 'leaf-item';
            el.classList.toggle('leaf-item--long', text.length > 48);
            const room = still ? width / 2 - 12 : Math.min(260, width * 0.75);
            el.style.width = `${Math.min(room, Math.max(130, 108 + text.length * 2.4))}px`;
            el.innerHTML = `<span class="leaf-art">${leafSprite()}</span><span class="leaf-text"></span>`;
            el.querySelector('.leaf-text').textContent = text;
            layer.appendChild(el);

            const leaf = { el, w: el.offsetWidth, h: el.offsetHeight, wait: 0 };
            leaves.push(leaf);
            if (still) leaves.forEach(placeStill);
            else { enter(leaf); move(leaf, 0); }
        }
    };
}

/** Waves, light and current, random on each visit so it never reads as a pattern. */
function createWater() {
    const waves = ['125, 211, 252', '56, 189, 248', '186, 230, 253', '224, 242, 254'].map((rgb, i) => ({
        rgb, amp: rand(9, 20), freq: rand(0.006, 0.018), speed: -rand(0.35, 0.8), phase: rand(0, 6.28),
        base: 0.22 + i * 0.2 + rand(-0.05, 0.05), alpha: rand(0.16, 0.26)
    }));
    const lights = Array.from({ length: 6 }, () => ({ x: Math.random(), y: rand(0.1, 0.9), r: rand(30, 70), phase: rand(0, 6.28), pulse: rand(0.3, 0.7), drift: rand(0.008, 0.022) }));
    const streaks = Array.from({ length: 9 }, () => ({ x: Math.random(), y: rand(0.12, 0.88), len: rand(40, 110), speed: rand(0.03, 0.07), phase: rand(0, 6.28) }));
    const sparks = Array.from({ length: 22 }, () => ({ x: Math.random(), y: rand(0.1, 0.9), r: rand(1, 2.6), phase: rand(0, 6.28), blink: rand(0.6, 1.8), drift: rand(0.012, 0.03) }));

    return (ctx, w, h, t) => {
        if (!w) return;
        ctx.clearRect(0, 0, w, h);
        const step = Math.max(6, w / 60);
        waves.forEach(v => {
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w + step; x += step) ctx.lineTo(x, h * v.base + Math.sin(x * v.freq + v.phase + t * v.speed) * v.amp);
            ctx.lineTo(w + step, h);
            ctx.closePath();
            ctx.fillStyle = `rgba(${v.rgb}, ${v.alpha})`;
            ctx.fill();
        });
        lights.forEach(c => {
            const pulse = (Math.sin(t * c.pulse + c.phase) + 1) / 2;
            const r = c.r * (0.75 + pulse * 0.5);
            const x = ((c.x + t * c.drift) % 1) * (w + 2 * r) - r;
            const y = c.y * h;
            const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
            glow.addColorStop(0, `rgba(255, 255, 255, ${0.14 + pulse * 0.12})`);
            glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        });
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.5;
        streaks.forEach(s => {
            const x = ((s.x + t * s.speed) % 1.3) * w - w * 0.15;
            const y = s.y * h + Math.sin(t * 0.6 + s.phase) * 4;
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 + Math.sin(t * 0.5 + s.phase) * 0.1})`;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + s.len / 2, y + Math.sin(t + s.phase) * 5, x + s.len, y);
            ctx.stroke();
        });
        sparks.forEach(s => {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + (Math.sin(t * s.blink + s.phase) + 1) * 0.3})`;
            ctx.beginPath();
            ctx.arc(((s.x + t * s.drift) % 1.02) * w, s.y * h, s.r, 0, Math.PI * 2);
            ctx.fill();
        });
    };
}
