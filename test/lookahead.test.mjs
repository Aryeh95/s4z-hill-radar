import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfile} from '../pages/src/climbs.mjs';
import {sustainedGrades, steepThreshold, steepSections, nextSection, routeRemaining} from '../pages/src/lookahead.mjs';

test('adaptive warnings use the rounded climb average plus one point, respecting the configured floor', () => {
    assert.equal(steepThreshold(8, 0.0831, false), 0.08);
    assert.equal(steepThreshold(8, 0.0831), 0.093);
    assert.equal(steepThreshold(8, 0.08461, true), 0.095);
    assert.equal(steepThreshold('10', 0.0831, true), 0.10);
    assert.equal(steepThreshold(8, 0.05, true), 0.08);
    assert.equal(steepThreshold(6, NaN, true), 0.06);
});

test('sustained grades use full sliding windows, including a peak between round distances', () => {
    const p = buildProfile([0, 140, 240, 1000, 1100], [0, 7, 22, 60, 100]);
    assert.deepEqual(sustainedGrades(p, {start: 0, end: 1000}), [
        {length: 100, grade: 0.15}, {length: 500, grade: 0.07}, {length: 1000, grade: 0.06},
    ]);
    assert.deepEqual(sustainedGrades(p, {start: 150, end: 250}), [{length: 100, grade: 0.14}]);
    assert.deepEqual(sustainedGrades(p, {start: 0, end: 99}), []);
});

test('warnings exclude short spikes, include exact thresholds and extend to the summit', () => {
    const p = buildProfile([0, 80, 200, 300, 400, 600], [0, 16, 16, 24, 24, 44]);
    const c = {start: 0, end: 600};
    const sections = steepSections(p, c, 0.08);
    assert.deepEqual(sections, [
        {start: 200, end: 300, grade: 0.08},
        {start: 400, end: 600, grade: 0.10},
    ]);
    assert.equal(nextSection(sections, 99, 100), null);
    assert.equal(nextSection(sections, 100, 100), sections[0]);
    assert.equal(nextSection(sections, 299, 100), sections[0]);
    assert.equal(nextSection(sections, 300, 100), sections[1]);
    assert.equal(nextSection(sections, 600, 100), null);
    assert.deepEqual(steepSections(p, c, 0.09), sections.slice(1));
});

test('a warning stays active through short gaps and includes them in the average', () => {
    const p = buildProfile([0, 100, 160, 260, 280, 400], [0, 10, 10, 20.8, 20.8, 32]);
    const sections = steepSections(p, p, 0.08);
    assert.deepEqual(sections, [{start: 0, end: 400, grade: 0.08}]);
    assert.equal(nextSection(sections, 130, 10), sections[0]);
});

test('ramps stay separate across a long gap or when the combined grade is too low', () => {
    for (const [gap, rise] of [[80, 14], [60, 10]]) {
        const end = 200 + gap;
        const p = buildProfile([0, 100, 100 + gap, end], [0, rise, rise, rise * 2]);
        assert.deepEqual(steepSections(p, p, 0.08), [
            {start: 0, end: 100, grade: rise / 100},
            {start: 100 + gap, end, grade: rise / 100},
        ]);
    }
});

const course = {
    mode: 'route', key: 'event:7:2', finish: 1500,
    laps: [{offset: 0, distance: 1000}, {offset: 1000, distance: 1000}],
    distances: [0, 200, 400, 1000, 1000, 2000],
    elevations: [0, 10, 0, 30, 40, 120],
};
const climbs = [{start: 400, end: 1000}, {start: 1000, end: 1500}, {start: 1500, end: 2000}];

test('remaining includes small rises and re-climbing, excludes lap jumps and stops at the event finish', () => {
    assert.deepEqual(routeRemaining(course, climbs, 100), {
        label: 'To finish', distance: 1400, ascent: 75, count: 2,
    });
    assert.deepEqual(routeRemaining(course, climbs, 600, true), {
        label: 'Lap left', distance: 400, ascent: 20, count: 1,
    });
    assert.deepEqual(routeRemaining(course, climbs, 1000, true), {
        label: 'To finish', distance: 500, ascent: 40, count: 1,
    });
    assert.equal(routeRemaining(course, climbs, 1500), null);
    assert.deepEqual(routeRemaining(course, climbs, 1750), {
        label: 'Lap left', distance: 250, ascent: 20, count: 1,
    });
});

test('open rides show the current lap only, including at a lap boundary', () => {
    const loop = {...course, key: 'route:7:2', finish: null};
    assert.equal(routeRemaining(loop, climbs, 0).ascent, 40);
    assert.equal(routeRemaining(loop, climbs, 1000).ascent, 80);
});

test('unknown positions and isolated roads have no route totals, video routes do', () => {
    assert.equal(routeRemaining(course, climbs, null), null);
    const road = {mode: 'road', distances: [0, 235], elevations: [0, 47]};
    assert.equal(routeRemaining(road, [], 200), null);
    assert.deepEqual(routeRemaining({...road, video: true}, [], 200), {
        label: 'Route left', distance: 35, ascent: 7, count: 0,
    });
});
