import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfile, detectClimbs, gradeAt, elevationAt, ascentAt, riderProgress, climbChunks, currentOrNextClimb,
        autoChunkLength, portalClimbStart, portalClimbEnd, climbsFromStart, detectClimbsSplit, DETECTION_SCORES} from '../pages/src/climbs.mjs';
import {gradeColor, gradeTextColor, SCHEMES, contrastRatio, parseRgb} from '../pages/src/colors.mjs';
import {routeKey, fallbackClimbName, climbNameByShape, climbNameFromKom} from '../pages/src/names.mjs';
import {komProfiles} from '../pages/src/kom-profiles.mjs';
import {climbShapes} from '../pages/src/climb-names.mjs';
import {formatDistance, formatElevation, formatGrade, resolveImperial, toText} from '../pages/src/units.mjs';


// Build a profile from [length (m), grade] pieces, sampled every `res` meters,
// with optional deterministic noise (meters).
function makeProfile(pieces, {res=10, noise=0, startElevation=100}={}) {
    const distances = [0];
    const elevations = [startElevation];
    let d = 0;
    let el = startElevation;
    let seed = 1;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    for (const [length, grade] of pieces) {
        const steps = Math.round(length / res);
        for (let i = 0; i < steps; i++) {
            d += res;
            el += grade * res;
            distances.push(d);
            elevations.push(el + (noise ? rand() * noise : 0));
        }
    }
    return {distances, elevations};
}

function detect(pieces, opts={}, profileOpts={}) {
    const {distances, elevations} = makeProfile(pieces, profileOpts);
    const profile = buildProfile(distances, elevations);
    return {profile, climbs: detectClimbs(profile, opts)};
}

const near = (actual, expected, tol, msg) =>
    assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected} ± ${tol}, got ${actual}`);


test('Alpe du Zwift style climb is one HC climb', () => {
    // 12.2 km at ~8.5% with flatter hairpins
    const alpe = [];
    for (let i = 0; i < 21; i++) {
        alpe.push([500, 0.092], [80, 0.03]);
    }
    const {climbs} = detect([[2000, 0], ...alpe, [2000, 0]], {}, {noise: 1});
    assert.equal(climbs.length, 1);
    const c = climbs[0];
    near(c.length, 12180, 300, 'length');
    near(c.gain, 1016, 30, 'gain');
    assert.equal(c.category.label, 'HC');
});

test('climb with a dip in the middle stays one climb and counts the re-climb', () => {
    // 2 km @ 5%, 400 m @ -4% dip, 2 km @ 5%
    const {profile, climbs} = detect([[1000, 0], [2000, 0.05], [400, -0.04], [2000, 0.05], [1000, 0]]);
    assert.equal(climbs.length, 1, JSON.stringify(climbs.map(x => [x.start, x.end])));
    const c = climbs[0];
    near(c.length, 4400, 200, 'length');
    near(c.gain, 184, 10, 'net gain');
    near(c.ascent, 200, 10, 'total ascent');
    // At the start, everything is left to climb, including the dip's re-climb.
    const atStart = riderProgress(profile, c, c.start);
    near(atStart.remainingAscent, 200, 10, 'remaining ascent at start');
    // Halfway down the dip: 100 m (2nd ramp) + the part of the dip already lost.
    const inDip = riderProgress(profile, c, 3200);
    near(inDip.remainingAscent, 108, 10, 'remaining ascent inside dip');
    assert.ok(inDip.remainingAscent > inDip.remainingGain, 'ascent includes dip recovery');
});

test('climb with several small dips stays one climb', () => {
    const pieces = [[500, 0]];
    for (let i = 0; i < 4; i++) {
        pieces.push([800, 0.06], [150, -0.05]);
    }
    pieces.push([800, 0.06], [500, 0]);
    const {climbs} = detect(pieces);
    assert.equal(climbs.length, 1);
    near(climbs[0].ascent, 240, 12, 'ascent');
});

test('two climbs separated by a long descent are separate', () => {
    const {climbs} = detect([[500, 0], [2000, 0.05], [3000, -0.03], [2000, 0.06], [500, 0]]);
    assert.equal(climbs.length, 2);
    near(climbs[0].gain, 100, 10, 'first gain');
    near(climbs[1].gain, 120, 10, 'second gain');
});

test('two climbs separated by a long flat are separate', () => {
    const {climbs} = detect([[500, 0], [2000, 0.05], [2500, 0], [2000, 0.06], [500, 0]]);
    assert.equal(climbs.length, 2);
});

test('flat noisy road and gentle 2% ramp have no climbs', () => {
    assert.equal(detect([[20000, 0]], {}, {noise: 3}).climbs.length, 0);
    assert.equal(detect([[10000, 0.02]]).climbs.length, 0);
});

test('detection size thresholds (small / medium / large)', () => {
    // 600 m @ 4% = 24 m gain = score 2400 -> small only
    const small = [[1000, 0], [600, 0.04], [1000, 0]];
    assert.equal(detect(small, {minScore: DETECTION_SCORES.small}).climbs.length, 1);
    assert.equal(detect(small, {minScore: DETECTION_SCORES.medium}).climbs.length, 0);
    // 1.5 km @ 4% = 60 m -> score 6000 -> medium, not large
    const medium = [[1000, 0], [1500, 0.04], [1000, 0]];
    assert.equal(detect(medium, {minScore: DETECTION_SCORES.medium}).climbs.length, 1);
    assert.equal(detect(medium, {minScore: DETECTION_SCORES.large}).climbs.length, 0);
    // 3 km @ 4.3% = 129 m -> large
    const large = [[1000, 0], [3000, 0.043], [1000, 0]];
    assert.equal(detect(large, {minScore: DETECTION_SCORES.large}).climbs.length, 1);
});

test('short steep ramp under 500 m is not a climb', () => {
    assert.equal(detect([[1000, 0], [300, 0.1], [1000, 0]]).climbs.length, 0);
});

test('gentle approach is trimmed off (Box Hill style)', () => {
    // 2 km @ 1% approach then 3.02 km @ 4.3%
    const {climbs} = detect([[2000, 0.01], [3020, 0.043], [1000, -0.01]]);
    assert.equal(climbs.length, 1);
    near(climbs[0].length, 3020, 250, 'length');
    near(climbs[0].avgGrade, 0.043, 0.004, 'avg grade');
});

test('steep climb inside a long gentle rise is found', () => {
    // 3 km @ 1.5%, 1.2 km @ 7%, 3 km @ 1.5%: no new-high gaps so one candidate
    const {climbs} = detect([[3000, 0.015], [1200, 0.07], [3000, 0.015]]);
    assert.equal(climbs.length, 1);
    near(climbs[0].avgGrade, 0.07, 0.012, 'grade');
    near(climbs[0].length, 1200, 300, 'length');
});

test('progress, current/next climb and chunks', () => {
    const {profile, climbs} = detect([[1000, 0], [2000, 0.05], [2000, 0], [1000, 0.06], [500, 0]]);
    assert.equal(climbs.length, 2);
    const [c1, c2] = climbs;
    assert.equal(currentOrNextClimb(climbs, 0), c1);
    assert.equal(currentOrNextClimb(climbs, c1.start + 100), c1);
    assert.equal(currentOrNextClimb(climbs, c1.end + 1), c2);
    assert.equal(currentOrNextClimb(climbs, c2.end + 1), null);
    const before = riderProgress(profile, c1, 500);
    assert.equal(before.state, 'approaching');
    near(before.toStart, c1.start - 500, 0.01, 'to start');
    const mid = riderProgress(profile, c1, (c1.start + c1.end) / 2);
    assert.equal(mid.state, 'climbing');
    near(mid.remaining, c1.length / 2, 1, 'remaining');
    near(mid.done, 0.5, 0.01, 'done');
    const chunks = climbChunks(profile, c1, autoChunkLength(c1.length));
    assert.equal(chunks[0].start, c1.start);
    assert.equal(chunks.at(-1).end, c1.end);
    for (const x of chunks.slice(1, -1)) {
        near(x.grade, 0.05, 0.005, 'chunk grade');
    }
});

test('handles empty or tiny input', () => {
    assert.equal(buildProfile([], []), null);
    assert.deepEqual(detectClimbs(null), []);
    const p = buildProfile([0, 10], [0, 1]);
    assert.deepEqual(detectClimbs(p), []);
});

test('long multi-lap course is fast enough', () => {
    const lap = [[3000, 0], [5000, 0.06], [5000, -0.06], [7000, 0.005]];
    const pieces = [];
    for (let i = 0; i < 10; i++) {
        pieces.push(...lap);
    }
    const t = Date.now();
    const {climbs} = detect(pieces, {}, {noise: 2});
    assert.equal(climbs.length, 10);
    assert.ok(Date.now() - t < 2000, 'took too long');
});

test('every color scheme returns CSS colors', () => {
    for (const {id} of SCHEMES) {
        for (const g of [-0.3, -0.05, 0, 0.02, 0.05, 0.08, 0.11, 0.2, 0.5, NaN]) {
            assert.match(gradeColor(g, id, 0.8), /^hsl\(\d+ \d+% \d+% \/ 0\.8\)$/, `${id} ${g}`);
        }
    }
    assert.notEqual(gradeColor(0.02), gradeColor(0.13));
});

test('units', () => {
    assert.equal(resolveImperial('auto', true), true);
    assert.equal(resolveImperial('auto', false), false);
    assert.equal(resolveImperial('metric', true), false);
    assert.equal(resolveImperial('imperial', false), true);
    assert.equal(toText(formatDistance(2345, false)), '2.35 km');
    assert.equal(toText(formatDistance(850, false)), '850 m');
    assert.equal(toText(formatDistance(16093.44, true)), '10.0 mi');
    assert.equal(toText(formatDistance(100, true)), '328 ft');
    assert.equal(toText(formatElevation(100, true)), '328 ft');
    assert.equal(toText(formatGrade(0.0849)), '8.5%');
    assert.equal(toText(formatGrade(-0.0001)), '0.0%');
});

test('official climb segment sets the climb start and end', () => {
    // Climb 1000-3000 m at 5%, then 500 m flat top included in the segment
    const {distances, elevations} = makeProfile([[1000, 0], [2000, 0.05], [1500, 0]]);
    const profile = buildProfile(distances, elevations);
    const segments = [{name: 'Test KOM', start: 900, end: 3500}];
    const climbs = detectClimbs(profile, {segments});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].start, 900);
    assert.equal(climbs[0].end, 3500);
    assert.equal(climbs[0].segment.name, 'Test KOM');
});

test('official segment rescues a borderline climb and joins a split one', () => {
    // 1 km @ 5%, 600 m flat, 1 km @ 5%: terrain alone gives two climbs
    const {distances, elevations} = makeProfile([[500, 0], [1000, 0.05], [600, 0], [1000, 0.05], [500, 0]]);
    const profile = buildProfile(distances, elevations);
    assert.equal(detectClimbs(profile).length, 2);
    const climbs = detectClimbs(profile, {segments: [{name: 'KOM', start: 500, end: 3100}]});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].segment.name, 'KOM');
});

test('segments that are not climbs are ignored', () => {
    const {distances, elevations} = makeProfile([[1000, 0], [2000, 0.05], [3000, 0]]);
    const profile = buildProfile(distances, elevations);
    const segments = [
        {name: 'Sprint', start: 4000, end: 4400},         // flat
        {name: 'Lap', start: 0, end: 6000},               // whole loop, under 3%
    ];
    const climbs = detectClimbs(profile, {segments});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].segment, null);
});

test('a segment only extends a climb, never shortens it', () => {
    // 2 km @ 6% then 1.5 km @ 6%; segment only covers the second part
    const {distances, elevations} = makeProfile([[500, 0], [2000, 0.06], [1500, 0.06], [500, 0]]);
    const profile = buildProfile(distances, elevations);
    const plain = detectClimbs(profile);
    const climbs = detectClimbs(profile, {segments: [{name: 'Top KOM', start: 2500, end: 4000}]});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].segment.name, 'Top KOM');
    assert.equal(climbs[0].start, plain[0].start);
    assert.ok(climbs[0].end >= 4000);
});

test('route names match despite small differences', () => {
    assert.equal(routeKey('2022 gran fondo'), routeKey('Zwift Gran Fondo 2022'));
    assert.equal(routeKey('2015 uci worlds course'), routeKey('2015 Worlds Course'));
    assert.equal(routeKey('braekfast crits and grits'), routeKey('BRAEk-fast Crits and Grits'));
    assert.equal(routeKey('yorkshire double loops'), routeKey('Yorkshire Double Loop'));
    assert.notEqual(routeKey('Gran Fondo'), routeKey('Gran Fondo 2022'));
});

test('fallback names for unofficial climbs', () => {
    // San Luca on the Bologna Time Trial
    assert.equal(fallbackClimbName('Bologna Time Trial', {start: 5900, end: 7920, length: 2020}), 'San Luca');
    // Brian Mudge's Governor St Climb at 15.3 km on the 2015 Worlds Course
    assert.equal(fallbackClimbName('2015 Worlds Course', {start: 15250, end: 15900, length: 650}), 'Governor St Climb');
    // Wrong place or unknown route: no name
    assert.equal(fallbackClimbName('Bologna Time Trial', {start: 1000, end: 2000, length: 1000}), null);
    assert.equal(fallbackClimbName('No Such Route', {start: 5900, end: 7920, length: 2020}), null);
    // Repeats on later laps
    const laps = [{lapStart: 0}, {lapStart: 10000}];
    assert.equal(fallbackClimbName('Bologna Time Trial', {start: 15900, end: 17920, length: 2020}, laps), 'San Luca');
});

test('short official KOM under 500 m counts if steep enough (23rd St style)', () => {
    // 284 m at 9.3% on flat roads
    const {distances, elevations} = makeProfile([[2000, 0], [284, 0.093], [2000, 0]]);
    const profile = buildProfile(distances, elevations);
    assert.equal(detectClimbs(profile).length, 0, 'too short without a segment');
    const seg = {name: '23RD ST.', start: 2000, end: 2284};
    const climbs = detectClimbs(profile, {segments: [seg]});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].segment.name, '23RD ST.');
    // Still needs the score for the chosen size
    assert.equal(detectClimbs(profile, {segments: [seg], minScore: DETECTION_SCORES.medium}).length, 0);
    // A short gentle segment does not count
    const flat = makeProfile([[2000, 0], [300, 0.02], [2000, 0]]);
    const p2 = buildProfile(flat.distances, flat.elevations);
    assert.equal(detectClimbs(p2, {segments: [{name: 'Kicker', start: 2000, end: 2300}]}).length, 0);
});

test('unit formatting edge cases', () => {
    assert.equal(toText(formatDistance(996, false)), '1.00\u202fkm');
    assert.equal(toText(formatDistance(994, false)), '990\u202fm');
    assert.equal(toText(formatDistance(9.999 * 1609.344, true)), '10.0\u202fmi');
    assert.equal(toText(formatGrade(-0.003, 0)), '0%');
    assert.equal(toText(formatGrade(-0.0004, 1)), '0.0%');
    assert.equal(toText(formatGrade(-0.006, 0)), '-1%');
});

test('lead-in climb names are not repeated on later laps', () => {
    // Pen to Village Climb starts at 0 on Makuri 40 (in the lead-in)
    const laps = [{lapStart: 1000}, {lapStart: 20000}];
    assert.equal(fallbackClimbName('Makuri 40', {start: 0, end: 1400, length: 1400}, laps), 'Pen to Village Climb (Makuri)');
    assert.equal(fallbackClimbName('Makuri 40', {start: 19000, end: 20400, length: 1400}, laps), null);
});

test('gentle official KOMs count at any grade if they meet the score, other gentle segments do not', () => {
    // 2.6 km at 2.2% (Titans Grove style), flat around it
    const {distances, elevations} = makeProfile([[2000, 0], [2600, 0.022], [2000, 0]]);
    const profile = buildProfile(distances, elevations);
    assert.equal(detectClimbs(profile).length, 0, 'not a climb by terrain alone');
    const kom = detectClimbs(profile, {segments: [{name: 'Titans Grove KOM', start: 2000, end: 4600}]});
    assert.equal(kom.length, 1);
    assert.equal(kom[0].segment.name, 'Titans Grove KOM');
    near(kom[0].length, 2600, 1, 'length');
    // Same shape but not named as a KOM (e.g. a whole TT course segment): not a climb
    assert.equal(detectClimbs(profile, {segments: [{name: 'Bologna TT', start: 2000, end: 4600}]}).length, 0);
    // A KOM under 2% still counts (Itza KOM style, 4 km at 1.5%: score 6000)
    const flat = makeProfile([[2000, 0], [4000, 0.015], [2000, 0]]);
    const p2 = buildProfile(flat.distances, flat.elevations);
    const itza = detectClimbs(p2, {segments: [{name: 'Itza KOM', start: 2000, end: 6000}]});
    assert.equal(itza.length, 1);
    near(itza[0].length, 4000, 1, 'length');
    // ...but not one below the score for the size (Aqueduc KOM style: 420 m, 4 m up)
    const tiny = makeProfile([[2000, 0], [420, 0.01], [2000, 0]]);
    const p3 = buildProfile(tiny.distances, tiny.elevations);
    assert.equal(detectClimbs(p3, {segments: [{name: 'Aqueduc KOM', start: 2000, end: 2420}]}).length, 0);
    // ...nor a downhill one
    const down = makeProfile([[2000, 0], [4000, -0.015], [2000, 0]]);
    const p4 = buildProfile(down.distances, down.elevations);
    assert.equal(detectClimbs(p4, {segments: [{name: 'Reverse KOM', start: 2000, end: 6000}]}).length, 0);
});

test('a climb over a KOM too small to be one itself goes on to the KOM line along a flat top', () => {
    // Aqueduc KOM Reverse style: 820 m at 2.5%, the KOM from partway up to 140 m along the top
    const find = parts => {
        const x = makeProfile(parts);
        return detectClimbs(buildProfile(x.distances, x.elevations), {minGrade: 0.015,
            segments: [{name: 'Aqueduc KOM Reverse', start: 2560, end: 2960}]});
    };
    const flat = find([[2000, 0], [820, 0.025], [300, 0], [500, -0.04], [1000, 0]]);
    assert.equal(flat.length, 1);
    near(flat[0].end, 2960, 20, 'ends at the KOM line');
    assert.equal(flat[0].segment.name, 'Aqueduc KOM Reverse');
    // ...but not down the other side
    near(find([[2000, 0], [820, 0.025], [500, -0.04], [1000, 0]])[0].end, 2820, 20, 'ends at the top');
});

test('gentle climbs are found only with a lower minimum grade', () => {
    // Desert drag: 1.8 km at 1.7% between flats
    const {distances, elevations} = makeProfile([[3000, 0], [1800, 0.017], [3000, 0]]);
    const profile = buildProfile(distances, elevations);
    assert.equal(detectClimbs(profile).length, 0);
    assert.equal(detectClimbs(profile, {minGrade: undefined}).length, 0, 'undefined keeps the default');
    const gentle = detectClimbs(profile, {minGrade: 0.015});
    assert.equal(gentle.length, 1);
    near(gentle[0].length, 1800, 250, 'length');
    near(gentle[0].avgGrade, 0.017, 0.003, 'grade');
});

import {ClimbEffort, ClimbHistory, formatDuration, formatDelta, estimateTimeLeft, timeAtDistance} from '../pages/src/effort.mjs';

function ride(effort, {from, to, speed, power, hr, cadence, weight=75, t0=1000, step=1}) {
    // speed in m/s; one sample per `step` seconds
    let done = false;
    for (let t = 0, pos = from; !done && pos <= to + speed; t += step, pos += speed * step) {
        done = effort.add({t: t0 + t, pos, power, hr, cadence, weight});
    }
    return done;
}

test('climb effort: time, power, HR and VAM over a full climb', () => {
    const climb = {start: 1000, end: 3000, length: 2000, ascent: 100};
    const effort = new ClimbEffort(climb);
    // 5 m/s from before the climb to past the top -> 2000 m in 400 s
    const done = ride(effort, {from: 0, to: 3500, speed: 5, power: 250, hr: 150, cadence: 85});
    assert.ok(done, 'finished at the top');
    const s = effort.summary(pos => 100 * (climb.end - pos) / climb.length);
    near(s.time, 400, 1.5, 'climb time');
    near(s.avgPower, 250, 0.5, 'avg power');
    near(s.wkg, 250 / 75, 0.01, 'w/kg');
    near(s.avgHR, 150, 0.5, 'avg HR');
    assert.equal(s.maxHR, 150);
    near(s.avgCadence, 85, 0.5, 'cadence');
    near(s.avgSpeed, 18, 0.1, 'avg speed kph');
    near(s.vam, 900, 5, 'VAM m/h');
    assert.equal(s.partial, false);
});

test('climb effort: joined mid-climb is partial; no HR stays empty', () => {
    const climb = {start: 1000, end: 3000, length: 2000, ascent: 100};
    const effort = new ClimbEffort(climb);
    ride(effort, {from: 2000, to: 3200, speed: 4, power: 200, hr: 0, cadence: 0});
    const s = effort.summary();
    assert.equal(s.partial, true);
    near(s.distance, 1000, 5, 'distance tracked');
    near(s.time, 250, 2, 'time');
    assert.equal(s.avgHR, null);
    assert.equal(s.maxHR, null);
    assert.equal(s.avgCadence, null);
});

test('climb effort: not finished before the top, duplicates ignored', () => {
    const climb = {start: 1000, end: 3000, length: 2000, ascent: 100};
    const effort = new ClimbEffort(climb);
    assert.equal(effort.add({t: 1, pos: 900, power: 200}), false);
    assert.equal(effort.add({t: 2, pos: 1100, power: 200}), false);
    assert.equal(effort.add({t: 2, pos: 1100, power: 999}), false);
    assert.equal(effort.summary(), null, 'no summary before the top');
    near(effort.powerSum / effort.time, 200, 0.01, 'duplicate sample ignored');
});

test('climb effort: live stats while climbing, none before the start or after the top', () => {
    const climb = {start: 1000, end: 3000, length: 2000, ascent: 100};
    const effort = new ClimbEffort(climb);
    const ascentBetween = (a, b) => 100 * (b - a) / climb.length;
    effort.add({t: 1000, pos: 900, power: 200});
    assert.equal(effort.live(ascentBetween), null, 'not on the climb yet');
    // Halfway up: 1000 m at 5 m/s from the start
    ride(effort, {from: 1000, to: 2000, speed: 5, power: 300, hr: 160, cadence: 80, t0: 1020});
    const x = effort.live(ascentBetween);
    near(x.time, 200, 2, 'time so far');
    near(x.distance, 1000, 6, 'distance so far');
    near(x.avgPower, 300, 1, 'avg power so far');
    near(x.wkg, 4, 0.02, 'w/kg so far');
    near(x.avgHR, 160, 0.5, 'avg HR so far');
    near(x.vam, 900, 10, 'VAM so far');
    ride(effort, {from: 2005, to: 3100, speed: 5, power: 300, hr: 160, cadence: 80, t0: 1221});
    assert.equal(effort.live(ascentBetween), null, 'finished: the summary takes over');
});

test('climb effort: Normalized Power, max power and energy', () => {
    const climb = {start: 0, end: 4000, length: 4000, ascent: 200};
    // Steady 250 W for 400 s: NP = average
    const steady = new ClimbEffort(climb);
    ride(steady, {from: 0, to: 4100, speed: 10, power: 250, hr: 150, cadence: 85});
    const s = steady.summary();
    near(s.np, 250, 0.5, 'steady NP');
    assert.equal(s.maxPower, 250);
    near(s.kj, 100, 0.5, 'energy kJ (250 W x 400 s)');
    // On-off: 60 s at 400 W, 60 s at 100 W (average 250): NP well above the average
    const surges = new ClimbEffort({start: 0, end: 4800, length: 4800, ascent: 240});  // 480 s: four full cycles
    let done = false;
    for (let t = 0; !done && t < 1000; t++) {
        done = surges.add({t: 1000 + t, pos: t * 10, power: Math.floor(t / 60) % 2 ? 100 : 400, weight: 75});
    }
    const x = surges.summary();
    near(x.avgPower, 250, 8, 'on-off average');
    assert.ok(x.np > x.avgPower + 40, `NP ${x.np.toFixed(0)} above average ${x.avgPower.toFixed(0)}`);
    assert.equal(x.maxPower, 400);
    // Under 30 s on the climb: no NP
    const short = new ClimbEffort({start: 0, end: 200, length: 200, ascent: 10});
    ride(short, {from: 0, to: 250, speed: 10, power: 300});
    assert.equal(short.summary().np, null);
});

test('climb names by shape: one clear match only', () => {
    const shape = [0, 4, 9, 15, 20, 26, 31, 37, 42, 47, 50];
    const shapes = [
        [6, 'Test Climb', 10, 60, 1000, shape],
        [6, 'Test Climb', 10.4, 60.2, 1020, shape.map(x => x + 0.2)],
        // Same heights, other direction: the shape is the other way round
        [6, 'Test Climb Reverse', 10, 60, 1000, [0, 3, 5, 8, 13, 19, 24, 30, 36, 43, 50]],
    ];
    const climb = {startElevation: 11, endElevation: 61, length: 1050, shape: shape.map(x => x + 0.5)};
    assert.equal(climbNameByShape(6, climb, shapes), 'Test Climb');
    assert.equal(climbNameByShape(7, climb, shapes), null, 'other world');
    assert.equal(climbNameByShape(6, {...climb, startElevation: 20}, shapes), null, 'starts 9 m higher');
    assert.equal(climbNameByShape(6, {...climb, length: 1300}, shapes), null, '30% longer');
    assert.equal(climbNameByShape(6, {...climb, shape: [0, 3, 5, 8, 13, 19, 24, 30, 36, 43, 50]}, shapes),
                 'Test Climb Reverse', 'shape tells the direction');
    // Two names for the same shape: leave it unnamed
    const conflicting = [...shapes, [6, 'Other Name', 10, 60, 1000, shape]];
    assert.equal(climbNameByShape(6, climb, conflicting), null, 'ambiguous');
    // Bad input
    assert.equal(climbNameByShape(null, climb, shapes), null);
    assert.equal(climbNameByShape(6, {...climb, shape: [1, 2]}, shapes), null);
    assert.equal(climbNameByShape(6, null, shapes), null);
});

test('climb names by shape: every built-in fingerprint names its own climb', () => {
    // The lower part of both Suki climbs is the same road, so that piece is left unnamed on purpose
    const ambiguous = new Set(['Suki Climb 1', 'Suki Climb 2']);
    for (const [courseId, name, start, end, length, shape] of climbShapes) {
        const got = climbNameByShape(courseId, {startElevation: start, endElevation: end, length, shape});
        if (got === null && ambiguous.has(name) && length <= 500) {
            continue;
        }
        assert.equal(got, name, `${name} (${length} m, ${start} -> ${end} m)`);
    }
    // The full Jungle CCW Climb (it was also listed once as Jungle Climb)
    assert.equal(climbNameByShape(6, {startElevation: 0.5, endElevation: 59.3, length: 2460,
        shape: [0, 6.6, 13.2, 17.3, 21.1, 27, 35, 43.2, 51, 54.6, 58.8]}), 'Jungle CCW Climb');
});

test('Barberfish colors: fixed bands, readable text colors', () => {
    // Flat band is -2% to 2%; a new band starts at 2%, 5%, 8%, 11%, 14%, 20%
    assert.equal(gradeColor(-0.019, 'barberfish'), gradeColor(0.019, 'barberfish'));
    assert.notEqual(gradeColor(0.019, 'barberfish'), gradeColor(0.02, 'barberfish'));
    assert.equal(gradeColor(0.05, 'barberfish'), gradeColor(0.079, 'barberfish'));
    assert.notEqual(gradeColor(0.19, 'barberfish'), gradeColor(0.20, 'barberfish'));
    assert.notEqual(gradeColor(-0.05, 'barberfish'), gradeColor(-0.07, 'barberfish'));
    // Text colors: the dark purple and navy are lightened to read on a dark background
    const lightness = c => Number(c.match(/ (\d+)% \//)[1]);
    assert.ok(lightness(gradeTextColor(0.22, 'barberfish')) > lightness(gradeColor(0.22, 'barberfish')));
    assert.ok(lightness(gradeTextColor(-0.12, 'barberfish')) > lightness(gradeColor(-0.12, 'barberfish')));
    for (const {id} of SCHEMES) {
        for (const g of [-0.1, 0, 0.05, 0.15]) {
            assert.match(gradeTextColor(g, id), /^hsl\(\d+ \d+% \d+% \/ 1\)$/, `${id} ${g}`);
            assert.ok(lightness(gradeTextColor(g, id)) >= 50, `${id} ${g} readable`);
        }
    }
});

test('duration formatting', () => {
    assert.equal(formatDuration(65), '1:05');
    assert.equal(formatDuration(3725), '1:02:05');
    assert.equal(formatDuration(NaN), '-');
});

test('an always-shown climb (Climb Portal) covers the whole road whatever its grade', () => {
    // 3 km at 1.5% (e.g. a portal climb at low difficulty)
    const {distances, elevations} = makeProfile([[3000, 0.015]]);
    const profile = buildProfile(distances, elevations);
    assert.equal(detectClimbs(profile).length, 0);
    const climbs = detectClimbs(profile, {segments: [{name: 'Eazy Rider', start: 0, end: 3000, always: true}],
                                          minScore: DETECTION_SCORES.large});
    assert.equal(climbs.length, 1);
    assert.equal(climbs[0].segment.name, 'Eazy Rider');
    near(climbs[0].length, 3000, 20, 'whole road');
});

test('a Climb Portal climb ends at the top, not on the flat run-out past the finish', () => {
    // 2 km at 6.5% then 300 m flat (rising 0.3 m), like Mur de Bretagne
    const distances = [], elevations = [];
    for (let d = 0; d <= 2300; d += 10) {
        distances.push(d);
        elevations.push(d <= 2000 ? d * 0.065 : 130 + (d - 2000) * 0.001);
    }
    near(portalClimbEnd(distances, elevations), 2000, 20, 'finish');
    // Scaled by 125% difficulty with a 1.25 m tolerance: same finish
    near(portalClimbEnd(distances, elevations.map(x => x * 1.25), 1.25), 2000, 20, 'finish at 125%');
    // A road that climbs to the very end keeps its full length
    assert.equal(portalClimbEnd([0, 1000], [0, 50]), 1000);
});

test('a Climb Portal climb starts at the bottom even when the road data begins with a drop', () => {
    // Like Col de Sarenne: the data starts 150 m up and drops straight down, then climbs
    const distances = [], elevations = [];
    for (let d = 0; d <= 3000; d += 10) {
        distances.push(d);
        elevations.push(d <= 150 ? 150 - d : d <= 2650 ? (d - 150) * 0.06 : 150);
    }
    assert.equal(portalClimbStart(distances, elevations, 2650), 150);
    near(portalClimbEnd(distances, elevations), 2650, 20, 'top');
    // A small dip after the start (under 50 m) keeps the road start
    assert.equal(portalClimbStart([0, 100, 1000], [10, 0, 80], 1000), 0);
});

test('a climb ends at its real top, not past it on the descent (smoothing)', () => {
    // 1.5 km at 4%, then straight down at 4%
    const {distances, elevations} = makeProfile([[2000, 0], [1500, 0.04], [1000, -0.04], [2000, 0]]);
    const profile = buildProfile(distances, elevations);
    const climbs = detectClimbs(profile);
    assert.equal(climbs.length, 1);
    near(climbs[0].end, 3500, 20, 'ends at the top');
    near(climbs[0].endElevation, 160, 0.5, 'top elevation');
    near(climbs[0].start, 2000, 20, 'starts at the bottom');
});

test('climbs from the ride start: a climb mostly behind where Zwift starts you is dropped', () => {
    const climbs = [
        {start: 100, end: 780, length: 680, index: 0},
        {start: 9400, end: 10580, length: 1180, index: 1},
        {start: 11600, end: 13800, length: 2200, index: 2},
    ];
    // Spawned at 700 m, near the top of the first rise: it goes, the rest are renumbered
    const from700 = climbsFromStart(climbs, 700);
    assert.deepEqual(from700.map(c => [c.start, c.index]), [[9400, 0], [11600, 1]]);
    // Spawned 200 m up a climb: most of it is still ahead, so it stays
    assert.equal(climbsFromStart(climbs, 300).length, 3);
    // Started at the start of the route (or not known): nothing changes
    assert.equal(climbsFromStart(climbs, 0), climbs);
    assert.equal(climbsFromStart(climbs, undefined), climbs);
    assert.equal(climbs[1].index, 1);  // the input is left alone
});

test('estimated time to the top: pace so far, scaled for the grade left', () => {
    // 1 km in 300 s at 5%, 1 km left
    const x = {time: 300, distance: 1000, ascent: 50};
    assert.ok(Math.abs(estimateTimeLeft(x, 1000, 0.05) - 300) < 1e-6);           // same grade: same time
    assert.ok(estimateTimeLeft(x, 1000, 0.10) > 300 * 1.5);                       // steeper: slower
    assert.ok(estimateTimeLeft(x, 1000, 0.01) < 300 * 0.6);                       // flatter: faster
    assert.equal(estimateTimeLeft(x, 0, 0.05), 0);                                // at the top
    // Not enough to go on yet
    assert.equal(estimateTimeLeft({time: 10, distance: 50, ascent: 2}, 1000, 0.05), null);
    assert.equal(estimateTimeLeft(null, 1000, 0.05), null);
    assert.equal(estimateTimeLeft(x, 1000, NaN), null);
});

test('NP: the rolling window stays 30 s with uneven sample gaps', () => {
    // 4 s samples alternating 100 w / 300 w: with gaps that don't divide 30 s, the window used
    // to stretch up to 34 s. The NP of a steady alternation is the same either way, so check the
    // window itself.
    const e = new ClimbEffort({start: 0, end: 10000, length: 10000});
    for (let i = 0; i <= 60; i++) {
        e.add({t: i * 4, pos: i * 20, power: i % 2 ? 300 : 100});
    }
    assert.ok(Math.abs(e.npQueueTime - 30) < 1e-6, `window ${e.npQueueTime}`);
    assert.ok(e.live().np > 200 && e.live().np < 300);
});

test('event finishing mid-climb: the climb ends at the finish, the rest counts on its own', () => {
    // Flat 2 km, 3 km at 6%, flat 2 km; the event finishes 1.5 km up the climb
    const {distances: d, elevations: e} = makeProfile([[2000, 0], [3000, 0.06], [2000, 0]]);
    const whole = detectClimbsSplit(d, e, null);
    assert.equal(whole.length, 1);
    assert.ok(Math.abs(whole[0].length - 3000) < 100);
    const split = detectClimbsSplit(d, e, 3500);
    assert.equal(split.length, 2);
    assert.ok(Math.abs(split[0].end - 3500) < 20, `ends at the finish: ${split[0].end}`);
    assert.ok(Math.abs(split[1].start - 3500) < 20, `rest starts at the finish: ${split[1].start}`);
    assert.ok(Math.abs(split[1].end - 5000) < 60);
    assert.deepEqual(split.map(c => c.index), [0, 1]);
    // Finish just short of the top: the bit left isn't a climb
    const nearTop = detectClimbsSplit(d, e, 4950);
    assert.equal(nearTop.length, 1);
    assert.ok(Math.abs(nearTop[0].end - 4950) < 20);
});

test('colored grade number reads on any theme background, keeping its hue', () => {
    // Panel backgrounds of Sauce themes: light, aqua, default (red), watermelon (green), grey, dark
    const backgrounds = [[1, 1, 1], [0.6, 0.85, 0.85], [0.72, 0, 0], [0.01, 0.72, 0], [0.36, 0.36, 0.36], [0.12, 0.12, 0.12]];
    const rgb = css => {
        const [h, s, l] = css.match(/hsl\((\d+) (\d+)% (\d+)%/).slice(1).map(Number);
        const k = n => (n + h / 30) % 12, a = s / 100 * Math.min(l / 100, 1 - l / 100);
        return [0, 8, 4].map(n => l / 100 - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
    };
    for (const {id} of SCHEMES) {
        for (const bg of backgrounds) {
            for (let g = -0.12; g <= 0.2; g += 0.01) {
                const css = gradeTextColor(g, id, bg);
                assert.ok(contrastRatio(rgb(css), bg) >= 4.45, `${id} ${Math.round(g * 100)}% on ${bg}: ${css}`);
            }
        }
    }
    // Same hue as without a background (only lightness changes)
    const hue = css => css.match(/hsl\((\d+)/)[1];
    assert.equal(hue(gradeTextColor(0.04, 'classic', [1, 1, 1])), hue(gradeTextColor(0.04, 'classic')));
    // Dark panel: the scheme's own color where it already reads
    const own = gradeTextColor(0.08, 'classic', [0.05, 0.05, 0.05]);
    assert.equal(hue(own), hue(gradeTextColor(0.08, 'classic')));
    // See-through background: unknown
    assert.equal(parseRgb('rgba(255, 255, 255, 0.1)'), null);
    assert.deepEqual(parseRgb('rgb(255, 0, 0)'), [1, 0, 0]);
    // A see-through panel: its color mixed with the (mid grey) game behind it
    assert.deepEqual(parseRgb('rgba(255, 0, 0, 0.5)').map(x => Math.round(x * 100)), [73, 23, 23]);
});

test('lap comparison: time by distance, previous and best attempts', () => {
    const ride = (speed, power, climb={start: 1000, end: 2000, length: 1000}) => {
        const e = new ClimbEffort(climb);
        // From 100 m before the bottom to past the top, one update a second
        for (let t = 0, done = false; !done && t < 1000; t++) {
            done = e.add({t, pos: 900 + t * speed, power});
        }
        return {e, stats: e.summary(() => 0)};
    };
    const first = ride(5, 250);   // 200 s
    assert.ok(Math.abs(first.stats.time - 200) < 0.01);
    assert.ok(Math.abs(timeAtDistance(first.e.trace, 500) - 100) < 0.01);
    assert.equal(timeAtDistance(first.e.trace, 1500), null);
    const same = (a, b) => Math.abs(a.offset - b.offset) < 40 && Math.abs(a.length - b.length) < 60;
    const h = new ClimbHistory(same);
    const key = {offset: 3000, length: 1000};
    assert.deepEqual(h.final(key, first.stats), {vsLast: null, vsBest: null, vsLastPower: null});
    h.add(key, first.stats, first.e.trace);
    // Lap 2, faster: 4 s ahead at 500 m already shows; the same climb found 20 m off still matches
    const lap2key = {offset: 3020, length: 990};
    assert.ok(Math.abs(h.live(lap2key, 500, 96).vsLast - -4) < 0.01);
    const second = ride(6.25, 300);  // 160 s
    const cmp = h.final(lap2key, second.stats);
    assert.ok(Math.abs(cmp.vsLast - -40) < 0.01);
    assert.ok(Math.abs(cmp.vsBest - -40) < 0.01);
    assert.ok(Math.abs(cmp.vsLastPower - 50) < 0.01);
    h.add(lap2key, second.stats, second.e.trace);
    // Lap 3, slow: behind the last (lap 2) and the best (lap 2)
    const third = ride(4, 220);  // 250 s
    const c3 = h.final(key, third.stats);
    assert.ok(Math.abs(c3.vsLast - 90) < 0.01 && Math.abs(c3.vsBest - 90) < 0.01);
    // A different climb, or a partial attempt, has nothing to compare with
    assert.equal(h.live({offset: 9000, length: 1000}, 500, 100).vsLast, null);
    assert.deepEqual(h.final(key, {...third.stats, partial: true}), {vsLast: null, vsBest: null, vsLastPower: null});
    assert.equal(formatDelta(-4.2), '−0:04');
    assert.equal(formatDelta(72), '+1:12');
});

test('a climb that starts before its KOM keeps the run-up only where it climbs (2%)', () => {
    const run = (pieces, seg, minGrade) => {
        const {distances, elevations} = makeProfile(pieces);
        const p = buildProfile(distances, elevations);
        const segments = [{name: 'Test KOM', ...seg}];
        const opts = {segments, minGrade, minScore: DETECTION_SCORES.small};
        const find = o => detectClimbs(p, {...opts, ...o}).find(c => c.segment);
        return {before: find({runUpGrade: 0}), after: find({})};
    };
    // Near-flat approach (1.9% for 800 m) before a 6% KOM, with gentle climbs on: left off
    const flat = run([[1000, 0], [800, 0.019], [600, 0.06], [1000, 0]], {start: 1800, end: 2400}, 0.015);
    assert.ok(flat.before.start < 1700, `precondition: the approach was part of the climb (${flat.before.start})`);
    assert.ok(flat.after.start <= 1800 && flat.after.start > 1760, `starts at the KOM: ${flat.after.start}`);
    assert.ok(flat.after.avgGrade > flat.before.avgGrade);
    // A real run-up (2.4% for 400 m, like Jarvis) stays
    const real = run([[1000, 0], [400, 0.024], [1000, 0.05], [1000, 0]], {start: 1400, end: 2400});
    assert.ok(real.before.start < 1300, `precondition: run-up found (${real.before.start})`);
    assert.equal(real.after.start, real.before.start);
});

test('climbs on part of an official KOM the route doesn\'t list are named after it', () => {
    // A 3 km KOM (every 20 m), 2% then 8%
    const kom = Array.from({length: 151}, (_, i) => 100 + (i < 75 ? i * 0.4 : 30 + (i - 75) * 1.6));
    const profiles = [[6, 'Test KOM', kom]];
    const slice = (a, b) => kom.slice(a, b + 1);
    // Joining partway up and riding to the top (Mountain Mash on the Epic KOM Reverse): 70% of it
    assert.equal(climbNameFromKom(6, slice(45, 150), profiles), 'Test KOM (partial)');
    // Starting a little before the KOM (flat run-in) and riding most of it (Tides and Temples)
    assert.equal(climbNameFromKom(6, [100, 100, 100, ...slice(0, 110)], profiles), 'Test KOM (partial)');
    // Nearly all of it: the KOM's own name
    assert.equal(climbNameFromKom(6, slice(5, 150), profiles), 'Test KOM');
    // A short piece (under half the KOM) isn't that KOM
    assert.equal(climbNameFromKom(6, slice(100, 150), profiles), null);
    // Another world, or a different road (10 m higher), no
    assert.equal(climbNameFromKom(7, slice(45, 150), profiles), null);
    assert.equal(climbNameFromKom(6, slice(45, 150).map(x => x + 10), profiles), null);
    // The bundled table: the Epic KOM Reverse is in it
    assert.ok(komProfiles.some(([course, name]) => course === 6 && name === 'Epic KOM Reverse'));
});

test('a steady slope keeps its grade up to both ends of the road', () => {
    const {distances, elevations} = makeProfile([[2010, 0.1]]);
    const p = buildProfile(distances, elevations);
    for (const d of [0, 10, 20, 1000, 1990, 2005, 2010]) {
        near(gradeAt(p, d), 0.1, 1e-9, `grade at ${d} m`);
        near(gradeAt(p, d, 126), 0.1, 1e-9, `grade over 126 m at ${d} m`);
    }
});

test('a climb to the end of the road or the finish line ends there, not at the last whole step', () => {
    const {distances, elevations} = makeProfile([[1500, 0.06]]);
    distances.push(1519);
    elevations.push(elevations.at(-1) + 1.9);
    const p = buildProfile(distances, elevations);
    const [climb] = detectClimbs(p);
    near(climb.end, 1519, 1e-6, 'end');
    near(climb.length, 1519, 1e-6, 'length');
    near(climb.endElevation, elevations.at(-1), 1e-6, 'top');
    near(climb.ascent, elevations.at(-1) - elevations[0], 1e-6, 'ascent');
    near(elevationAt(p, 1519), elevations.at(-1), 1e-6, 'profile top');
    near(ascentAt(p, 1519), climb.ascent, 1e-6, 'profile ascent');
    // The finish line of an event, partway up
    near(detectClimbsSplit(distances, elevations, 1013)[0].end, 1013, 1e-6, 'finish');
    // A flat last few metres isn't part of the climb
    const flat = buildProfile([...distances.slice(0, -1), 1519], [...elevations.slice(0, -1), elevations.at(-2)]);
    assert.ok(detectClimbs(flat)[0].end <= 1500);
});

test('a climb at the end of the course finishes without a sample past its top', () => {
    const climb = {start: 0, end: 1000, length: 1000, ascent: 60};
    const ride = finishWithin => {
        const e = new ClimbEffort(climb, finishWithin);
        for (let t = 0; t <= 197; t++) {
            if (e.add({t, pos: t * 5, power: 200})) {
                return e.summary();
            }
        }
        return null;
    };
    assert.equal(ride(0), null);
    const stats = ride(20);
    near(stats.time, 200, 1e-6, 'time to the top');
    near(stats.distance, 1000, 1e-6, 'distance');
});
