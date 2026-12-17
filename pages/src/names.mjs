// Fallback names for detected climbs that have no official segment.
// Pure module (no Sauce imports).

import {brianMudgeClimbs, extraClimbs, climbShapes} from './climb-names.mjs';
import {komProfiles, komStep} from './kom-profiles.mjs';

/**
 * Normalize a route name so small differences still match, e.g.
 * "2022 gran fondo" / "Zwift Gran Fondo 2022", "2015 uci worlds course" / "2015 Worlds Course",
 * "yorkshire double loops" / "Yorkshire Double Loop".
 */
export function routeKey(name) {
    let s = (name || '').toLowerCase();
    const year = (s.match(/\b20\d\d\b/) || [''])[0];
    s = s.replace(/\b20\d\d\b/g, '')
        .replace(/\b(zwift|uci)\b/g, '')
        .replace(/[^a-z0-9]/g, '')
        .replace(/s$/, '');
    return s + year;
}

const byRoute = new Map();
for (const [route, name, start, length] of [...extraClimbs, ...brianMudgeClimbs]) {
    const key = routeKey(route);
    if (!byRoute.has(key)) {
        byRoute.set(key, []);
    }
    byRoute.get(key).push({name, start, length});
}


/**
 * Name for `climb` ({start, end, length}) on the route `routeName`, or null.
 * `laps` is the course lap list ({lapStart}) so named climbs repeat on every lap;
 * entry starts are measured from the start of the ride (first lap).
 */
export function fallbackClimbName(routeName, climb, laps) {
    const list = byRoute.get(routeKey(routeName));
    if (!list) {
        return null;
    }
    const lapList = laps && laps.length ? laps : [{lapStart: 0}];
    const firstLapStart = lapList[0].lapStart || 0;
    let best = null;
    let bestOverlap = 0;
    for (const [i, lap] of lapList.entries()) {
        for (const x of list) {
            if (i > 0 && x.start < firstLapStart) {
                continue;  // in the lead-in, which is only ridden once
            }
            const a = i === 0 ? x.start : lap.lapStart + (x.start - firstLapStart);
            const b = a + x.length;
            const overlap = Math.min(b, climb.end) - Math.max(a, climb.start);
            if (overlap > 0 && overlap >= 0.5 * Math.min(x.length, climb.length) && overlap > bestOverlap) {
                best = x.name;
                bestOverlap = overlap;
            }
        }
    }
    return best;
}


// The same climb looks the same on every route: start and end elevation, length and the shape
// of the climb (elevation gained at each tenth). Matching that against the named climbs'
// fingerprints names a climb on routes the name list doesn't cover (e.g. new routes). Only a
// single clear match counts: two names for the same shape (the same road both ways, or names
// that differ between routes) leave the climb unnamed rather than guess.
const shapeTolerance = {elevation: 3, length: 0.10, shape: 1};

/**
 * climb: {startElevation, endElevation, length, shape: [11 elevations gained, from 0 to the top]}
 */
export function climbNameByShape(courseId, climb, shapes=climbShapes) {
    if (courseId == null || !climb || !Array.isArray(climb.shape) || climb.shape.length !== 11) {
        return null;
    }
    const names = new Set();
    for (const [course, name, start, end, length, shape] of shapes) {
        if (course !== courseId ||
            Math.abs(start - climb.startElevation) > shapeTolerance.elevation ||
            Math.abs(end - climb.endElevation) > shapeTolerance.elevation ||
            Math.abs(length - climb.length) / length > shapeTolerance.length) {
            continue;
        }
        let sq = 0;
        for (let i = 0; i < 11; i++) {
            sq += (shape[i] - climb.shape[i]) ** 2;
        }
        if (Math.sqrt(sq / 11) <= shapeTolerance.shape) {
            names.add(name);
        }
    }
    return names.size === 1 ? names.values().next().value : null;
}


// A climb that rides part of an official KOM (e.g. Mountain Mash joins the Epic KOM Reverse partway
// up, so the route doesn't list the segment; Tides and Temples takes the Epic KOM's lower 6.6 km)
// is named after it: by its elevation matching a stretch of the KOM's. The climb can run on a
// little past the KOM, but most of it (70%) must be on it. Half the KOM or more gets
// "<KOM> (partial)"; nearly all of it, the KOM's own name; less than half stays unnamed (a short
// piece of a long KOM isn't that KOM).
const komMatch = {rms: 1, firstPoint: 6, part: 0.5, whole: 0.9, onKom: 0.7};

function decodeProfile(s) {
    const out = [];
    let x = 0;
    for (const v of s.split(',')) {
        x += Number(v);
        out.push(x / 10);
    }
    return out;
}

let komCache = null;

/**
 * elevations: the climb's elevation every `step` m (komStep) from its start to its top.
 * Returns the KOM name, "<KOM> (partial)", or null. Several KOMs that fit: the closest.
 */
export function climbNameFromKom(courseId, elevations, profiles=komProfiles) {
    if (courseId == null || !Array.isArray(elevations) || elevations.length < 5) {
        return null;
    }
    if (profiles === komProfiles) {
        komCache ||= komProfiles.map(([course, name, e]) => [course, name, decodeProfile(e)]);
    }
    const list = profiles === komProfiles ? komCache : profiles;
    const n = elevations.length;
    let best = null;
    for (const [course, name, k] of list) {
        if (course !== courseId) {
            continue;
        }
        const m = k.length;
        // Climb point i is KOM point i + shift
        for (let shift = -(n - 1); shift < m; shift++) {
            const i0 = Math.max(0, -shift);
            const i1 = Math.min(n, m - shift);
            const len = i1 - i0;
            const cover = (len - 1) / (m - 1);
            if (cover < komMatch.part || len < n * komMatch.onKom ||
                Math.abs(k[i0 + shift] - elevations[i0]) > komMatch.firstPoint) {
                continue;
            }
            let sq = 0;
            for (let i = i0; i < i1; i++) {
                sq += (k[i + shift] - elevations[i]) ** 2;
            }
            const rms = Math.sqrt(sq / len);
            if (rms <= komMatch.rms && (!best || rms < best.rms)) {
                best = {name, rms, cover};
            }
        }
    }
    return best ? (best.cover >= komMatch.whole ? best.name : `${best.name} (partial)`) : null;
}

export {komStep};
