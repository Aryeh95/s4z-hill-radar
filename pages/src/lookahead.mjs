import {elevationAt} from './climbs.mjs';
import {afterFinish, isOpenEnded, lapOf} from './course.mjs';

// Scan only the displayed climb. Both results are independent of the rider's position.
export function sustainedGrades(profile, climb) {
    const results = [];
    for (const length of [100, 500, 1000]) {
        if (climb.end - climb.start < length) {
            continue;
        }
        let grade = -Infinity;
        // On a piecewise linear profile, a maximum has at least one end on a
        // sample or a climb boundary. Include both for off-grid segment gates.
        const consider = start => {
            const rise = elevationAt(profile, start + length) - elevationAt(profile, start);
            grade = Math.max(grade, rise / length);
        };
        consider(climb.start);
        consider(climb.end - length);
        const first = Math.ceil((climb.start - profile.start) / profile.step);
        for (let d = profile.start + first * profile.step; d <= climb.end; d += profile.step) {
            if (d + length <= climb.end) {
                consider(d);
            }
            if (length % profile.step && d - length >= climb.start) {
                consider(d - length);
            }
        }
        results.push({length, grade});
    }
    return results;
}

// Use the whole climb's average, rounded to a tenth of a percent as in the
// preview. The threshold stays fixed as the rider moves and the profile zooms.
export function steepThreshold(minPercent, avgGrade, adaptive=false) {
    const minimum = Math.max(1, Math.min(30, Number(minPercent) || 8));
    if (!adaptive || !Number.isFinite(avgGrade)) {
        return minimum / 100;
    }
    return Math.max(minimum * 10, Math.round(avgGrade * 1000) + 10) / 1000;
}

// A ramp is at least 100 consecutive metres at or above the threshold.
// A short spike alone cannot trigger a warning.
export function steepSections(profile, climb, threshold) {
    const sections = [];
    let start = null;
    for (let a = climb.start; a < climb.end; a += profile.step) {
        const b = Math.min(a + profile.step, climb.end);
        const grade = (elevationAt(profile, b) - elevationAt(profile, a)) / (b - a);
        const steep = grade + 1e-9 >= threshold;
        if (steep && start == null) {
            start = a;
        }
        if (start != null && (!steep || b === climb.end)) {
            const end = steep ? b : a;
            if (end - start >= 100) {
                // Join only qualifying ramps. Include the easier terrain in the
                // average, even when the previous section already spans several ramps.
                const prev = sections.at(-1);
                if (prev && start - prev.end <= 60) {
                    const gain = elevationAt(profile, end) - elevationAt(profile, prev.start);
                    if (gain / (end - prev.start) + 1e-9 >= threshold) {
                        start = prev.start;
                        sections.pop();
                    }
                }
                const rise = elevationAt(profile, end) - elevationAt(profile, start);
                sections.push({start, end, grade: rise / (end - start)});
            }
            start = null;
        }
    }
    return sections;
}

export function nextSection(sections, pos, range) {
    return sections.find(s => pos < s.end && s.start - pos <= range) || null;
}

// Use all course samples, including short rises between climbs and the final
// fraction of a profile step. Ignore zero-distance joins between laps.
const totals = new WeakMap();
function ascentAt(course, pos) {
    const {distances: d, elevations: e} = course;
    let asc = totals.get(course);
    if (!asc) {
        asc = new Float64Array(d.length);
        for (let i = 1; i < d.length; i++) {
            asc[i] = asc[i - 1] + (d[i] > d[i - 1] ? Math.max(0, e[i] - e[i - 1]) : 0);
        }
        totals.set(course, asc);
    }
    let lo = 0;
    let hi = d.length - 1;
    if (pos <= d[lo]) {
        return 0;
    }
    if (pos >= d[hi]) {
        return asc[hi];
    }
    while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (d[mid] <= pos) {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    return asc[lo] + (asc[hi] - asc[lo]) * (pos - d[lo]) / (d[hi] - d[lo]);
}

export function routeRemaining(course, climbs, pos, lapOnly=false) {
    if (!Number.isFinite(pos) || !course || (course.mode !== 'route' && !course.video)) {
        return null;
    }
    const ridingOn = afterFinish(course, pos);
    const event = course.finish != null && !ridingOn;
    let end = event ? course.finish : course.distances.at(-1);
    let label = event ? 'To finish' : 'Route left';
    if (isOpenEnded(course) || ridingOn || (event && lapOnly)) {
        const lap = course.laps[lapOf(course, pos)];
        if (!event || lap.offset + lap.distance < end) {
            end = lap.offset + lap.distance;
            label = 'Lap left';
        }
    }
    if (pos >= end) {
        return null;
    }
    const count = climbs.filter(c => c.end > pos && c.start < end).length;
    return {label, distance: end - pos, ascent: ascentAt(course, end) - ascentAt(course, pos), count};
}
