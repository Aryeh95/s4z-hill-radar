import test from 'node:test';
import assert from 'node:assert/strict';
import {buildProfile, detectClimbs, DETECTION_SCORES} from '../pages/src/climbs.mjs';
import {isVideoRoad, videoRoad, videoRoadOffset, videoCourseId} from '../pages/src/video.mjs';
import {videoRoads} from '../pages/src/video-roads.mjs';


test('video roads: only on the video course', () => {
    assert.equal(videoCourseId, 18);
    assert.equal(isVideoRoad(18, 27091), true);
    assert.equal(isVideoRoad(6, 27091), false);  // same id on another course
    assert.equal(isVideoRoad(18, 10000), false);
    assert.equal(isVideoRoad(18, undefined), false);
    assert.equal(videoRoad(12345), null);
});

test('video roads: Galibier decodes to the road from Zwift', () => {
    const r = videoRoad(27091);
    assert.equal(r.name, 'Col du Galibier, Lautaret');
    assert.equal(r.distances.length, r.elevations.length);
    assert.equal(r.distances[0], 0);
    assert.ok(Math.abs(r.distances.at(-1) - 16780) < 20, `length ${r.distances.at(-1)}`);
    assert.ok(Math.abs(Math.max(...r.elevations) - 2639) < 1);
    assert.equal(r.segments.length, 1);
    // Road time spans the control points except the first and last
    assert.equal(videoRoadOffset(r, 0), 1);
    assert.equal(videoRoadOffset(r, 1), r.distances.length - 2);
});

test('video roads: every road decodes, and its KOMs are found as named climbs', () => {
    let koms = 0;
    for (const id of Object.keys(videoRoads)) {
        const r = videoRoad(Number(id));
        assert.ok(r, id);
        for (let i = 1; i < r.distances.length; i++) {
            assert.ok(r.distances[i] >= r.distances[i - 1], `${r.name}: distance goes back at ${i}`);
        }
        const total = r.distances.at(-1);
        // As Hill Radar uses them: KOMs, named as in the game
        const segments = r.segments.map(x => ({...x, name: x.name || r.name, kom: true}));
        for (const s of segments) {
            assert.ok(s.start >= 0 && s.end <= total && s.end > s.start, `${r.name}: segment ${s.start}-${s.end}`);
            assert.ok(s.name, `${r.name}: segment name`);
        }
        koms += segments.length;
        for (const minGrade of [undefined, 0.015]) {
            const climbs = detectClimbs(buildProfile(r.distances, r.elevations),
                                        {segments, minGrade, minScore: DETECTION_SCORES.small});
            // Every KOM of 2 km or more is a climb with its name (small kickers can be too small)
            for (const s of segments.filter(x => x.end - x.start >= 2000)) {
                assert.ok(climbs.some(c => c.segment && c.segment.name === s.name), `${r.name}: ${s.name}`);
            }
        }
    }
    assert.ok(koms >= 30, `KOMs: ${koms}`);
});

test('video roads: Colorado River Sunrise has River Rising, then Onion Climb near the end', () => {
    const r = videoRoad(27017);
    const segments = r.segments.map(x => ({...x, kom: true}));
    const climbs = detectClimbs(buildProfile(r.distances, r.elevations), {segments, minScore: DETECTION_SCORES.small});
    assert.deepEqual(climbs.filter(c => c.segment).map(c => c.segment.name), ['River Rising', 'Onion Climb']);
    const onion = climbs.find(c => c.segment?.name === 'Onion Climb');
    assert.ok(r.distances.at(-1) - onion.end < 1000, 'Onion Climb ends near the end');
});
