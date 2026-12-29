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
test('watching updates handle stale loads, free ride stats and optional route displays', async t => {
    const elements = new Map();
    let panelWidth = 320;
    const ramps = [];
    const labels = [];
    const corners = [];  // summit height and distance-to-start labels
    const near = () => labels.find(l => l.attrs.class === 'ramp-label near');
    const watch = async data => {
        ramps.length = labels.length = corners.length = 0;
        await subscription(data);
    };
    function element(selector) {
        if (!elements.has(selector)) {
            const classes = new Set();
            elements.set(selector, {
                classes,
                get parentElement() { return this; }, style: {setProperty() {}}, dataset: {}, classList: {
                    toggle(name, on) { classes[on ? 'add' : 'delete'](name); }, add() {}, remove() {},
                },
                querySelector: child => element(child === '.num' ? selector + child : child), querySelectorAll: () => [], addEventListener() {},
                replaceChildren() {}, append() {}, appendChild() {}, remove() {}, setAttribute() {},
                getBoundingClientRect: () => ({width: panelWidth, height: 120}),
                getAttribute: () => '0', getComputedTextLength: () => 0,
            });
        }
        return elements.get(selector);
    }
    globalThis.document = {...element('document'), documentElement: element('html'),
        getElementById: element, createElement: element, createElementNS: (_, tag) => {
            const attrs = {};
            return { ...element(tag), attrs, getComputedTextLength() { return this.textContent.length * 6; },
                getAttribute: key => attrs[key],
                remove() {
                    for (const list of [labels, corners]) {
                        const i = list.indexOf(this);
                        if (i >= 0) list.splice(i, 1);
                    }
                },
                setAttribute(key, value) {
                    attrs[key] = value;
                    if (tag === 'polyline' && key === 'class' && value.startsWith('ramp-edge')) ramps.push(attrs);
                    if (tag === 'text' && key === 'class' && value.startsWith('ramp-label')) labels.push(this);
                    if (tag === 'text' && key === 'class' && value === 'base-label') corners.push(this);
                }
            };
        }};
    globalThis.getComputedStyle = () => ({fontSize: '12px'});
    globalThis.ResizeObserver = class { observe() {} };
    const pending = Promise.withResolvers();
    const road = id => ({id, distances: [0, 1000], elevations: [0, 80],
        curvePath: {roadPercentToOffset: p => p}});
    let subscription;
    let settings;
    let subgroup = null;
    let failRoutes = false;
    globalThis.sauce = {
        settingsStore: {
            setDefault(s) { settings = {...s, showDebug: true, liveStats: true, liveStat8: 'vsLast', climbSummary: false}; },
            get: key => key ? false : settings, addEventListener() {},
        },
        initInteractionListeners() {},
        subscribe(name, cb) { if (name === 'athlete/watching') subscription = cb; },
        getRoute: id => failRoutes ? Promise.reject(new Error('no answer')) : id === 47 ? undefined : id === 46 ?
            {distances: [0, 1000, 2000, 5000], elevations: [0, 0, 60, 0], supportedLaps: true} : id === 45 ? {distances: [0, 500, 1000], elevations: [0, 2, 4]} : id === 44 ?
            {distances: [0, 1000, 1100, 1300, 1900, 2100, 2200], elevations: [0, 0, 5, 25, 55, 75, 80]} :
            id === 43 ?
            {distances: [0, 100, 300, 900, 1100, 1200], elevations: [0, 5, 25, 55, 75, 80]} :
            ({distances: [0, 400, 600, 1000], elevations: [0, 20, 40, 60]}),
        getRoad: (_, id) => id === 1 ? pending.promise : road(id),
        getEventSubgroup: () => subgroup,
    };
    const hooks = registerHooks({
        resolve(name, context, next) {
            return name === '/pages/src/common.mjs' ?
                {shortCircuit: true, url: 'data:text/javascript,export const {settingsStore,initInteractionListeners,subscribe,getRoute,getRoad,getEventSubgroup}=globalThis.sauce'} :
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
    assert.ok(!near());
    settings.adaptiveThreshold = false;
    await ride(2, 120);
    assert.ok(near());
    settings.adaptiveThreshold = true;
    await ride(2, 130);
    assert.ok(!near());
    settings.steepWarning = false;

    const onRoute = routeDistance => watch({athleteId: 7, state: {
        courseId: 1, routeId: 42, routeDistance, routeEnd: 1000, worldTime: routeDistance * 100,
    }});
    await onRoute(150);
    for (const selector of ['.route-remaining', '.sustained']) {
        assert.equal(element(selector).hidden, true);
    }
    Object.assign(settings, {remainingScope: 'finish', showSustained: true, steepWarning: true});
    await onRoute(200);
    assert.match(element('.route-remaining').textContent, /800\s*m.*50\s*m.*1 climb$/);
    assert.match(element('.sustained').textContent, /100\s*m 10.0%.*500\s*m 7.0%.*1.00\s*km 6.0%/);
    assert.match(near().textContent, /In 200\s*m.*10\.0%.*200\s*m/);
    settings.units = 'imperial';
    await onRoute(500);
    assert.match(element('.route-remaining').textContent, /0.31\s*mi.*98\s*ft/);
    assert.match(near().textContent, /328\s*ft left/);
    settings.steepPercent = 12;
    await onRoute(510);
    assert.ok(!near());

    // With no climb to show, Hide when no climb leaves the route remaining row unless turned off.
    const onFlat = routeDistance => watch({athleteId: 7, state: {
        courseId: 1, routeId: 45, routeDistance, routeEnd: 1000, worldTime: 55000 + routeDistance * 100,
    }});
    const {classes} = element('content');
    settings.hideWhenIdle = true;
    await onFlat(100);
    assert.ok(classes.has('hide-idle') && classes.has('keep-remaining'));
    assert.equal(element('.route-remaining').hidden, false);
    assert.match(element('.route-remaining').textContent, / · no climbs left$/);
    settings.keepRemaining = false;
    await onFlat(110);
    assert.ok(classes.has('hide-idle') && !classes.has('keep-remaining'));
    Object.assign(settings, {hideWhenIdle: false, keepRemaining: true});
    await onFlat(120);
    assert.equal(element('.idle').textContent, 'No climbs on this route');
    assert.doesNotMatch(element('.route-remaining').textContent, /climb/);
    assert.ok(!classes.has('hide-idle') && !classes.has('keep-remaining'));

    Object.assign(settings, {units: 'metric', steepPercent: 8});
    const rampStyles = async routeDistance => {
        ramps.length = 0;
        await watch({athleteId: 7, state: {
            courseId: 1, routeId: 43, routeDistance, routeEnd: 1200, worldTime: 60000 + routeDistance * 100,
        }});
        return ramps.map(attrs => attrs['stroke-width']);
    };
    assert.deepEqual(await rampStyles(0), [5, 2.8]);
    assert.equal(labels.length, 2);
    assert.match(labels[1].textContent, /10.0%.*200/);
    panelWidth = 140;
    assert.deepEqual(await rampStyles(50), [5, 2.8]);
    assert.equal(labels.length, 1);  // keep the countdown and both edges in a narrow panel
    assert.match(near().textContent, /In 50/);
    panelWidth = 320;
    assert.deepEqual(await rampStyles(300), [5]);  // the next ramp is amber from any distance...
    assert.ok(!near());  // ...but still 600 m away, so no countdown
    assert.deepEqual(await rampStyles(400), [5]);
    assert.ok(near());
    assert.deepEqual(await rampStyles(1100), []);
    const approach = routeDistance => watch({athleteId: 7, state: {
        courseId: 1, routeId: 44, routeDistance, routeEnd: 2200, worldTime: 200000 + routeDistance * 100,
    }});
    await approach(100);
    assert.equal(labels.length, 2);
    assert.ok(!near());
    // Ramp labels sit lower on the profile, so the distance to the start stays in its corner.
    assert.equal(corners.length, 1);
    assert.match(corners[0].textContent, /▶/);
    await approach(900);
    assert.match(near().textContent, /In 200/);
    await approach(1100);
    assert.match(near().textContent, /200.*left/);
    settings.steepWarning = false;
    assert.deepEqual(await rampStyles(0), []);

    // Events. Sauce may not know one yet: no finish at first, then looked up again.
    const now = Date.now;
    let later = 0;
    t.mock.method(Date, 'now', () => now() + later);
    t.mock.method(console, 'error', () => {});
    const remaining = () => element('.route-remaining').textContent;
    const event = (eventSubgroupId, routeDistance, laps = 0) => watch({athleteId: 7, state: {
        courseId: 1, routeId: 46, eventSubgroupId, routeDistance, routeEnd: 5000, laps, worldTime: 900000 + routeDistance,
    }});
    Object.assign(settings, {remainingScope: 'finish', approachDistance: 0});
    await event(1, 500);
    assert.match(remaining(), /^Lap left · 4.50\s*km/);
    subgroup = {routeId: 46, laps: 3};
    await event(1, 510);
    assert.match(remaining(), /^Lap left/);
    later = 31000;
    await event(1, 520);
    assert.match(remaining(), /^To finish · 14.5\s*km.*3 climbs$/);

    // A later lap that can't be planned keeps the course there is.
    failRoutes = true;
    await event(1, 600, 1);
    assert.match(remaining(), /^To finish · 9.40\s*km/);
    failRoutes = false;

    // A set distance finishes on Zwift's distance count, not the distance along the road
    subgroup = {routeId: 46, laps: 0, distanceInMeters: 12000};
    const setDistance = (routeDistance, laps, eventDistance) => watch({athleteId: 7, state: {
        courseId: 1, routeId: 46, eventSubgroupId: 2, routeDistance, routeEnd: 5000, laps, eventDistance,
        worldTime: 950000 + eventDistance,
    }});
    await setDistance(1000, 0, 1100);
    assert.match(remaining(), /^To finish · 10.9\s*km/);
    await setDistance(1000, 1, 5700);
    assert.match(remaining(), /^To finish · 6.30\s*km/);
    await setDistance(1900, 2, 11500);
    assert.match(remaining(), /^To finish · 500\s*m/);
    subgroup = {routeId: 46, laps: 3};
    await event(1, 700, 1);

    // The next climb is on the next lap, past the approach distance: the message doesn't say none are left.
    Object.assign(settings, {remainingScope: 'lap', approachDistance: 1});
    later = 60000;
    await event(1, 2500, 1);
    assert.match(element('.idle').textContent, /^Next climb in 3.50\s*km/);
    assert.match(remaining(), /^Lap left.* · no climbs left$/);
    Object.assign(settings, {remainingScope: 'finish', approachDistance: 0});

    // Timed events have no finish line, however many laps are ridden.
    subgroup = {routeId: 46, laps: 0, distanceInMeters: 0, durationInSeconds: 3600};
    await event(2, 500);
    assert.match(remaining(), /^Lap left · 4.50\s*km.*1 climb$/);

    // Live stats stay up to the top of a climb that ends with the route, though it already counts
    // as finished a few metres before (the last ones may never be reported).
    subgroup = null;
    const toTheEnd = routeDistance => watch({athleteId: 8, state: {
        courseId: 1, routeId: 42, routeDistance, routeEnd: 1000, distance: routeDistance, worldTime: 3e6 + routeDistance * 200,
    }});
    for (let d = 0; d < 1000; d += 5) {
        await toTheEnd(d);
        assert.equal(element('.live-stats').hidden, false, `live stats at ${d} m`);
    }
    assert.equal(element('.stat[data-lstat="0"].num').textContent, '3:20');  // the whole 1 km at 5 m/s
    await toTheEnd(1000);
    assert.equal(element('.live-stats').hidden, true);

    // A route Sauce doesn't have shows the road, and stays there.
    const missing = roadTime => watch({athleteId: 7, state: {courseId: 1, routeId: 47, roadId: 5, roadTime, worldTime: 2e6 + roadTime}});
    await missing(5100);
    await missing(5200);
    assert.match(element('.debug').textContent, /course road:1:5:false/);
    later += 3600000;
    await missing(5300);
    assert.match(element('.debug').textContent, /course road:1:5:false/);
});
