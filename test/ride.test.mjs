import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {ClimbEffort, ClimbHistory} from '../pages/src/effort.mjs';
import {RideSession, climbKey, sameClimb} from '../pages/src/ride.mjs';

test('a late start on a long climb cannot set the best time', () => {
    const history = new ClimbHistory();
    for (const offset of [15, 16, 300]) {
        const e = new ClimbEffort({start: 100, end: 20100, length: 20000, ascent: 1000});
        e.add({t: offset / 10, pos: 100 + offset});
        assert.equal(e.live().partial, offset > 15);
        e.add({t: 2000, pos: 20100});
        history.add('long', e.summary(), e.trace);
    }
    assert.equal(history.best('long').time, 1998.5);
});

test('portal comparisons require the same road, direction and scale', () => {
    const key = id => climbKey({portal: true, key: id}, {length: 5000, segment: {name: 'Hill'}});
    const original = key('portal:10001:false:100');
    assert.ok(sameClimb(original, key('portal:10001:false:100')));
    for (const id of ['portal:10001:false:50', 'portal:10001:true:100', 'portal:10002:false:100']) {
        assert.ok(!sameClimb(original, key(id)));
    }
});

test('route memory expires and cannot follow a rider switch, world change or ride restart', () => {
    for (const [id, courseId, distance] of [[2, 1, 600], [1, 2, 600], [1, 1, 0]]) {
        const s = new RideSession();
        s.update(1, {courseId: 1, routeId: 42, distance: 500}, 0);
        const gap = {courseId: 1};
        assert.equal(s.update(1, gap, 1000), false);
        assert.equal(s.routeId(gap, 119999), 42);
        assert.equal(s.routeId(gap, 120000), null);
        s.update(id, {courseId, distance}, 1200);
        assert.equal(s.routeId(gap, 1300), null);
    }
});

// Exercise the actual watching subscription with a minimal Sauce and DOM stand-in.
test('watching updates handle stale loads, free ride stats and optional route displays', async () => {
    const elements = new Map();
    const ramps = [];
    function element(selector) {
        if (!elements.has(selector)) {
            elements.set(selector, {
                get parentElement() { return this; }, style: {setProperty() {}}, dataset: {}, classList: {toggle() {}, add() {}, remove() {}},
                querySelector: child => element(child === '.num' ? selector + child : child), querySelectorAll: () => [], addEventListener() {},
                replaceChildren() {}, append() {}, appendChild() {}, remove() {}, setAttribute() {},
                getBoundingClientRect: () => ({width: 320, height: 120}),
            });
        }
        return elements.get(selector);
    }
    globalThis.document = {...element('document'), documentElement: element('html'),
        getElementById: element, createElement: element, createElementNS: (_, tag) => {
            const attrs = {};
            return { ...element(tag), setAttribute(key, value) {
                attrs[key] = value;
                if (tag === 'polyline' && key === 'stroke' && ['#ffbc50', '#54def5'].includes(value)) ramps.push(attrs);
            }};
        }};
    globalThis.getComputedStyle = () => ({fontSize: '12px'});
    globalThis.ResizeObserver = class { observe() {} };
    const pending = Promise.withResolvers();
    const road = id => ({id, distances: [0, 1000], elevations: [0, 80],
        curvePath: {roadPercentToOffset: p => p}});
    let watch;
    let settings;
    globalThis.sauce = {
        settingsStore: {
            setDefault(s) { settings = {...s, showDebug: true, liveStats: true, liveStat8: 'vsLast', climbSummary: false}; },
            get: key => key ? false : settings, addEventListener() {},
        },
        initInteractionListeners() {},
        subscribe(name, cb) { if (name === 'athlete/watching') watch = cb; },
        getRoute: id => id === 44 ?
            {distances: [0, 1000, 1100, 1300, 1900, 2100, 2200], elevations: [0, 0, 5, 25, 55, 75, 80]} :
            id === 43 ?
            {distances: [0, 100, 300, 900, 1100, 1200], elevations: [0, 5, 25, 55, 75, 80]} :
            ({distances: [0, 400, 600, 1000], elevations: [0, 20, 40, 60]}),
        getRoad: (_, id) => id === 1 ? pending.promise : road(id),
    };
    const hooks = registerHooks({
        resolve(name, context, next) {
            return name === '/pages/src/common.mjs' ?
                {shortCircuit: true, url: 'data:text/javascript,export const {settingsStore,initInteractionListeners,subscribe,getRoute,getRoad}=globalThis.sauce'} :
                next(name, context);
        },
    });
    const {main} = await import('../pages/src/hill-radar.mjs');
    hooks.deregister();
    await main();
    const ride = (roadId, distance, pos = distance) => watch({athleteId: 7, state: {
        courseId: 1, roadId, distance, roadTime: 5000 + pos * 1000, worldTime: distance * 100,
    }});
    const slow = ride(1, 0);
    await ride(2, 0);
    await ride(2, 100);
    pending.resolve(road(1));
    await slow;
    assert.match(element('.debug').textContent, /course road:1:2:false/);
    assert.equal(element('.live-stats').hidden, false);
    await ride(2, 1000);
    // A second pass on the same road in this ride should have a comparison.
    await ride(3, 1000);
    await ride(2, 1000, 0);
    await ride(2, 1100, 100);
    assert.equal(element('.stat[data-lstat="7"].num').textContent, '+0:00');
    // A ride restart on the same road must clear that comparison.
    await ride(2, 0);
    await ride(2, 100);
    assert.equal(element('.stat[data-lstat="7"].num').textContent, '-');

    // The road is a steady 8%. Toggling adaptive mode should invalidate cached ramps.
    assert.equal(settings.adaptiveThreshold, true);
    settings.steepWarning = true;
    await ride(2, 110);
    assert.equal(element('.steep-warning').hidden, true);
    settings.adaptiveThreshold = false;
    await ride(2, 120);
    assert.equal(element('.steep-warning').hidden, false);
    settings.adaptiveThreshold = true;
    await ride(2, 130);
    assert.equal(element('.steep-warning').hidden, true);
    settings.steepWarning = false;

    const onRoute = routeDistance => watch({athleteId: 7, state: {
        courseId: 1, routeId: 42, routeDistance, routeEnd: 1000, worldTime: routeDistance * 100,
    }});
    await onRoute(150);
    for (const selector of ['.route-remaining', '.sustained', '.steep-warning']) {
        assert.equal(element(selector).hidden, true);
    }
    Object.assign(settings, {remainingScope: 'finish', showSustained: true, steepWarning: true});
    await onRoute(200);
    assert.match(element('.route-remaining').textContent, /800\s*m.*50\s*m.*1 climb$/);
    assert.match(element('.sustained').textContent, /100\s*m 10.0%.*500\s*m 7.0%.*1.00\s*km 6.0%/);
    assert.match(element('.steep-warning').textContent, /In 200\s*m.*10\.0% for 200\s*m/);
    settings.units = 'imperial';
    await onRoute(500);
    assert.match(element('.route-remaining').textContent, /0.31\s*mi.*98\s*ft/);
    assert.match(element('.steep-warning').textContent, /328\s*ft left/);
    settings.steepPercent = 12;
    await onRoute(510);
    assert.equal(element('.steep-warning').hidden, true);

    Object.assign(settings, {units: 'metric', steepPercent: 8});
    const rampStyles = async routeDistance => {
        ramps.length = 0;
        await watch({athleteId: 7, state: {
            courseId: 1, routeId: 43, routeDistance, routeEnd: 1200, worldTime: 60000 + routeDistance * 100,
        }});
        for (const attrs of ramps) {
            assert.equal(attrs['stroke-dasharray'], undefined);
            assert.equal(attrs['stroke-linecap'], 'round');
        }
        return ramps.map(attrs => attrs.stroke);
    };
    assert.deepEqual(await rampStyles(0), ['#ffbc50', '#54def5']);
    assert.ok(ramps[0]['stroke-width'] > ramps[1]['stroke-width']);
    assert.deepEqual(await rampStyles(300), ['#ffbc50']);
    assert.equal(element('.steep-warning').hidden, true);  // next ramp still 600 m away
    assert.deepEqual(await rampStyles(400), ['#ffbc50']);
    assert.equal(element('.steep-warning').hidden, false);
    assert.deepEqual(await rampStyles(1100), []);
    const approach = routeDistance => watch({athleteId: 7, state: {
        courseId: 1, routeId: 44, routeDistance, routeEnd: 2200, worldTime: 200000 + routeDistance * 100,
    }});
    await approach(100);
    assert.equal(element('.ramp-key').hidden, false);
    assert.equal(element('.ramp-next').hidden, false);
    assert.equal(element('.ramp-later').hidden, false);
    assert.equal(element('.ramp-minimum').textContent, '≥ 8.0%');
    assert.equal(element('.steep-warning').hidden, true);
    await approach(900);
    assert.equal(element('.steep-warning').hidden, false);
    assert.equal(element('.ramp-key').hidden, false);
    await approach(1100);
    assert.equal(element('.ramp-key').hidden, true);
    settings.steepWarning = false;
    assert.deepEqual(await rampStyles(0), []);
});
