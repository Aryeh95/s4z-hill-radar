import test from 'node:test';
import assert from 'node:assert/strict';
import {portalRoute, insertPortalClimb, insertedPosition, scheduledClimb, portalChoices} from '../pages/src/portal.mjs';
import {assembleRoute} from '../pages/src/course.mjs';
import {buildProfile, detectClimbs} from '../pages/src/climbs.mjs';
import {routeRemaining} from '../pages/src/lookahead.mjs';

const range = (n, f) => Array.from({length: n}, (_, i) => f(i));
// A flat 8 km route at 13 m, and a 4 km climb of 200 m (from 500 m up, like portal roads can be)
const route = {distances: range(801, i => i * 10), elevations: range(801, () => 13), supportedLaps: false,
               segments: [{id: 1, offset: 1000, distance: 200}, {id: 2, offset: 7700, distance: 200}, {id: 3, offset: 7000, distance: 900}]};
const names = new Map([[1, 'Before'], [2, 'After'], [3, 'Across']]);
const climb = {name: 'Test climb', distances: range(401, i => 50 + i * 10), elevations: range(401, i => 500 + i * 0.5)};
const build = options => ({mode: 'route', ...insertPortalClimb(assembleRoute(route, {segmentNames: names, ...options}), 7600, climb)});

test('the portal climb is ridden up and back down before the rest of the route', () => {
    const c = build();
    assert.ok(c.distances.every((x, i) => i === 0 || x > c.distances[i - 1]));
    assert.equal(c.distances.at(-1), 16000);
    assert.equal(Math.max(...c.elevations), 213);
    assert.equal(c.elevations.at(-1), 13);
    const climbs = detectClimbs(buildProfile(c.distances, c.elevations), {segments: c.segments});
    assert.deepEqual(climbs.map(x => [x.segment?.name, x.start, x.end, Math.round(x.ascent)]), [['Test climb', 7600, 11600, 200]]);
    assert.deepEqual(c.segments.map(x => [x.name, x.start]), [['Before', 1000], ['After', 15700], ['Test climb', 7600]]);
    const left = routeRemaining({...c, ...buildProfile(c.distances, c.elevations)}, climbs, 7000);
    assert.equal(left.distance, 9000);
    assert.equal(left.count, 1);
});

test('positions past the portal move past the climb', () => {
    const c = build();
    assert.equal(insertedPosition(c, 7000), 7000);
    assert.equal(insertedPosition(c, 7700), 15700);
    assert.equal(insertedPosition(c, null), null);
    assert.equal(insertedPosition({}, 7700), 7700);
});

test('an event finish takes the climb into account', () => {
    assert.equal(build({eventLaps: 1}).finish, 16000);
    assert.equal(build({distance: 9000}).finish, 9000);
});

test('no climb where the route has no such place', () => {
    assert.equal(insertPortalClimb(assembleRoute(route), 9000, climb), null);
    assert.equal(portalRoute(123), null);
    assert.equal(portalRoute(4149936043).worldId, 10);
});

test('scheduled climbs change at 04:00 UTC and run out quietly', () => {
    assert.equal(scheduledClimb(1, Date.parse('2027-01-02T03:59Z')).roadId, 10039);
    assert.equal(scheduledClimb(1, Date.parse('2027-01-02T04:01Z')).roadId, 10022);
    assert.equal(scheduledClimb(10, Date.parse('2027-01-15T12:00Z')).roadId, 10020);
    assert.equal(scheduledClimb(1, Date.parse('2026-12-20T12:00Z')), null);
    assert.equal(scheduledClimb(1, Date.parse('2027-03-01T12:00Z')), null);
    assert.equal(scheduledClimb(10, Date.parse('2027-03-01T12:00Z')), null);
});

test('the list has every named climb, the scheduled one first', () => {
    const road = (id, portalName) => ({id, portalName, distances: [0, 1], elevations: [0, 1]});
    const roads = [road(10039, 'Norton Summit'), road(10041), road(10099), road(10055, 'Alpha'), road(5, 'Not a portal')];
    const list = portalChoices(roads, {10041: ['Poggio']}, 1, Date.parse('2027-01-01T12:00Z'));
    assert.deepEqual(list.map(x => x.name), ['Norton Summit', 'Alpha', 'Poggio']);
    assert.equal(list[0].label, 'Climb of the day');
});
