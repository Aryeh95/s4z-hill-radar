import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutRampLabels, boxesOverlap} from '../pages/src/ramps.mjs';

// A 2 km climb at a steady slope, 400 px wide and 200 px high
const view = (over={}) => ({
    climb: {start: 0, end: 2000}, width: 400, bottom: 200, labelSize: 10, imperial: false, flags: [],
    points: Array.from({length: 101}, (_, i) => [i * 20, i]),
    x: d => d / 5, y: e => 200 - e * 1.5, elevation: d => d / 20, ...over,
});
const measure = ({text, fontSize}) => text.length * fontSize * 0.5;
const ramp = (start, end) => ({start, end, grade: 0.1});
// The labels' texts, with plain spaces
const texts = result => result.labels.map(l => l.text.replace(/\s/g, ' '));
const layout = (sections, pos, v=view(), range=0.5) => layoutRampLabels(sections, pos, range, v, measure);

test('the next ramp is known at any distance, but counts down only within the warning distance', () => {
    const ramps = [ramp(1000, 1400), ramp(1700, 2000)];
    const far = layout(ramps, 100);
    assert.equal(far.next, ramps[0]);
    assert.equal(far.near, null);
    assert.equal(texts(far)[0], '10.0% · 400 m');
    const close = layout(ramps, 600);
    assert.equal(close.near, ramps[0]);
    assert.equal(texts(close)[0], 'In 400 m · 10.0% · 400 m');
    assert.ok(close.labels[0].fontSize > far.labels[0].fontSize);
    assert.equal(texts(layout(ramps, 1200))[0], '10.0% · 200 m left');
    assert.equal(texts(layout(ramps, 1395.5))[0], '10.0% · 5 m left');
});

test('a preview or unknown position marks no ramp as next', () => {
    const {next, near, labels} = layout([ramp(200, 800), ramp(1200, 1800)], null);
    assert.equal(next, null);
    assert.equal(near, null);
    assert.equal(labels.length, 2);
});

test('labels stay inside the profile and never overlap', () => {
    for (let pos = 0; pos < 2000; pos += 50) {
        for (const width of [120, 250, 400]) {
            const ramps = [ramp(300, 500), ramp(600, 900), ramp(950, 1200), ramp(1800, 2000)].filter(r => r.end > pos);
            const {labels} = layout(ramps, pos, view({width, x: d => d / 2000 * width}));
            for (const [i, {box}] of labels.entries()) {
                assert.ok(box.left >= -1e-9 && box.right <= width + 1e-9 && box.top >= 0);
                assert.ok(!labels.slice(i + 1).some(other => boxesOverlap(box, other.box)));
            }
        }
    }
});

test('a countdown too wide for the window is shortened; later ramps lose their label instead', () => {
    const v = view({width: 150, x: d => d / 2000 * 150});
    assert.deepEqual(texts(layout([ramp(400, 700), ramp(900, 1100)], 100, v)), ['In 300 m · 10.0%']);
});

test('in a zoomed view, a ramp past the part shown has a label only while it counts down', () => {
    const v = view({climb: {start: 0, end: 1000}, x: d => d / 1000 * 400});
    assert.equal(texts(layout([ramp(1200, 1500)], 900, v))[0], 'In 300 m · 10.0% · 300 m');
    assert.equal(layout([ramp(1200, 1500)], 100, v).labels.length, 0);
});
