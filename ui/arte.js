/**
 * ACT In-Session - Illustrations drawn in code
 *
 * Shared with the sister app "Valores del Valle", so both read as one family.
 * All of it is decorative: the text next to each scene already says the same.
 */

const leafSvg = (body, shade, vein) => `
    <svg viewBox="0 0 200 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M12 47 C 24 12, 78 2, 124 6 C 158 9, 184 26, 197 45 C 182 68, 152 84, 116 85 C 70 87, 26 80, 12 47 Z" fill="${body}"/>
        <path d="M12 47 C 26 80, 70 87, 116 85 C 152 84, 182 68, 197 45 C 140 50, 70 52, 12 47 Z" fill="${shade}"/>
        <path d="M0 50 C 6 48, 9 47, 14 47" stroke="${vein}" stroke-width="2" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        <path d="M14 47 C 70 52, 140 50, 197 45" stroke="${vein}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.28" vector-effect="non-scaling-stroke"/>
        <path d="M48 49 C 58 36, 66 26, 78 17 M88 50 C 98 37, 108 26, 122 18 M130 49 C 140 40, 148 32, 158 26 M56 50 C 66 60, 74 68, 84 75 M98 50 C 108 60, 116 67, 128 73" stroke="${vein}" stroke-width="1" fill="none" stroke-linecap="round" opacity="0.25" vector-effect="non-scaling-stroke"/>
    </svg>`;

const LEAVES = [
    leafSvg('#C4E3A8', '#B2D793', '#5E8F4B'),
    leafSvg('#B5DFC0', '#A0D2AE', '#43825A'),
    leafSvg('#D9E3A0', '#CBD78B', '#84913B')
];
/** Autumn tone: a thought that came back. Coming back is part of the exercise. */
const LEAF_BACK = leafSvg('#F6D69A', '#EFC67D', '#A86E22');

export const leafSprite = (isBack = false) => (isBack ? LEAF_BACK : LEAVES[Math.floor(Math.random() * LEAVES.length)]);

export const branchSprite = () => `
    <svg viewBox="0 0 90 26" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round">
        <path d="M2 8 C 18 4, 34 14, 50 9 C 64 5, 76 10, 88 7" stroke="#5c3a21" stroke-width="7"/>
        <path d="M2 8 C 18 4, 34 14, 50 9 C 64 5, 76 10, 88 7" stroke="#8b5e34" stroke-width="3.5"/>
        <path d="M30 10 L 24 20 M58 8 L 64 1" stroke="#5c3a21" stroke-width="4"/>
    </svg>`;

const tree = (x, y, s, [light, dark]) => `
    <g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-12" stroke="#8A6242" stroke-width="3"/>
        <path d="M0 -36 C9 -27 11 -17 8 -12 Q0 -7 -8 -12 C-11 -17 -9 -27 0 -36Z" fill="${light}"/><path d="M0 -36 C9 -27 11 -17 8 -12 Q4 -9.5 0 -9.5Z" fill="${dark}"/></g>`;

/** Valley under the sky. The hills never change with what is put up there. */
export function skyScenery(isNight) {
    const [far, mid, near] = isNight ? ['#35507A', '#2B4468', '#213655'] : ['#BFE0C6', '#9CCDA9', '#7FBA93'];
    const leafTones = isNight ? ['#3E6C6E', '#325A5E'] : ['#6FAE86', '#5E9C76'];
    const light = isNight
        ? `<path d="M206 20 a15 15 0 1 0 13 23 a12 12 0 0 1 -13 -23Z" fill="#F6EBC4"/>
           ${[[22, 26], [58, 14], [96, 38], [128, 16], [168, 48], [40, 58], [150, 78], [226, 70]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity=".8"/>`).join('')}`
        : '<circle cx="210" cy="30" r="22" fill="#F7D98B" opacity=".35"/><circle cx="210" cy="30" r="14" fill="#F5D07A"/>';
    return `
        <svg class="sky-scenery" viewBox="0 0 240 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" stroke-linecap="round">
            ${light}
            <path d="M-400 138 H0 Q46 110 96 134 T240 118 H640 V190 H-400Z" fill="${far}"/>
            <path d="M-400 156 H0 Q56 128 118 152 T240 144 H640 V190 H-400Z" fill="${mid}"/>
            <path d="M-400 172 H0 Q70 152 140 170 T240 166 H640 V190 H-400Z" fill="${near}"/>
            ${tree(24, 160, 0.9, leafTones)}${tree(39, 164, 0.65, leafTones)}${tree(216, 156, 0.8, leafTones)}
        </svg>`;
}

const person = (arms, hands) => `
    <path d="M-4 -24 L-6 -3 M4 -24 L7 -3" stroke="#41566B" stroke-width="7"/>
    <path d="M-7 -1 h-4 M8 -1 h4" stroke="#6B4A35" stroke-width="5"/>
    <path d="M0 -50 v-6" stroke="#C98F68" stroke-width="6"/>
    <path d="M-10 -44 Q-10 -51 -3 -51 H3 Q10 -51 10 -44 L9 -22 Q0 -19 -9 -22Z" fill="#4F93A5"/>
    <path d="M4 -51 Q10 -51 10 -44 L9 -22 Q6 -21 3 -20.5Z" fill="#417F90"/>
    <path d="${arms}" stroke="#4F93A5" stroke-width="6.5"/>
    ${hands.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#DDA983"/>`).join('')}
    <circle cy="-64" r="10" fill="#DDA983"/>
    <path d="M-10.5 -62 C-13 -77 -3 -79 2 -77 C10 -77 13 -70 10.5 -64 C8 -65 6 -68 5 -70 C1 -66 -6 -66 -8 -67 C-9 -66 -9 -64 -10.5 -62Z" fill="#4A3428"/>
    <circle cx="1" cy="-63" r="1.3" fill="#3B2A20"/><circle cx="7" cy="-63" r="1.3" fill="#3B2A20"/>
    <path d="M1.5 -58.5 h5" stroke="#8E5539" stroke-width="1.4"/>`;

const rope = (d) => `<path d="${d}" stroke="#A9743C" stroke-width="4"/><path d="${d}" stroke="#D3A266" stroke-width="1.6" stroke-dasharray="3 5"/>`;

/**
 * Tug of war with the monster (Hayes). Same monster, same size, same face in
 * both positions: letting go of the rope changes what the hands do, nothing else.
 */
export const tugScene = () => `
    <svg class="tug-scene" viewBox="0 0 240 150" aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <rect width="240" height="150" fill="#E8E3F8"/>
        <path d="M0 106 L34 72 L62 100 L96 64 L128 98 L160 74 L240 112 V150 H0Z" fill="#A99ED8" opacity=".35"/>
        <path d="M0 118 H90 Q97 118 95 125 L87 150 H0Z" fill="#B99A76"/><path d="M0 116 H91 Q99 116 96 123 Q88 130 80 124 Q70 131 60 125 Q48 131 38 125 Q24 131 14 125 Q6 129 0 125Z" fill="#86BC93"/>
        <path d="M240 118 H146 Q139 118 141 125 L149 150 H240Z" fill="#8F82BE"/><path d="M240 116 H145 Q137 116 140 123 Q148 130 156 124 Q166 131 176 125 Q188 131 198 125 Q212 131 222 125 Q232 129 240 125Z" fill="#B0A4DC"/>
        <path d="M169 52 C160 46 154 36 157 25 C164 33 172 37 180 41Z" fill="#F3E3BE"/><path d="M209 52 C218 46 224 36 221 25 C214 33 206 37 198 41Z" fill="#F3E3BE"/>
        <path d="M150 118 C144 96 148 40 189 40 C230 40 234 96 228 118 Q221 111 215 118 Q208 111 202 118 Q195 111 189 118 Q182 111 176 118 Q169 111 163 118 Q156 111 150 118Z" fill="#8577BF"/>
        <path d="M207 44 C230 54 233 98 228 118 Q221 111 215 118 Q220 78 207 44Z" fill="#7365AD"/>
        <path d="M170 116 C166 98 174 92 189 92 C204 92 212 98 208 116 L202 118 Q195 111 189 118 Q182 111 176 118Z" fill="#A79BDA"/>
        <circle cx="178" cy="62" r="9" fill="#fff"/><circle cx="201" cy="62" r="9" fill="#fff"/>
        <circle cx="175" cy="64" r="4.5" fill="#2E2850"/><circle cx="198" cy="64" r="4.5" fill="#2E2850"/>
        <circle cx="173.5" cy="62.5" r="1.4" fill="#fff"/><circle cx="196.5" cy="62.5" r="1.4" fill="#fff"/>
        <path d="M168 50 Q176 47 184 52 M195 52 Q203 47 211 50" stroke="#5B4D96" stroke-width="3"/>
        <path d="M172 77 Q189 73 206 77 Q203 90 189 90 Q175 90 172 77Z" fill="#473A7A"/>
        <path d="M178 76 l3 5.5 l3.5 -6 M194 75.5 l3.5 6 l3 -5.5" fill="#fff"/><path d="M181 87 Q189 81 197 87 Q189 92 181 87Z" fill="#E08A8A"/>
        <g class="tug-pulling">
            ${rope('M20 86 L146 86')}
            <path d="M158 82 L144 86" stroke="#7365AD" stroke-width="10"/>
            <g transform="translate(58 117) rotate(-13)">${person('M-8 -45 L6 -31 M8 -45 L24 -23', [[8, -29], [26, -21]])}</g>
        </g>
        <g class="tug-loose">
            <path d="M157 88 C146 92 143 102 146 110" stroke="#7365AD" stroke-width="10"/>
            ${rope('M146 112 C139 128 126 140 114 138 C101 136 99 119 90 117 C80 115 76 121 66 119')}
            <g transform="translate(36 117)">${person('M-8 -45 L-13 -28 M8 -45 L14 -28', [[-13, -25], [14, -25]])}</g>
        </g>
    </svg>`;
