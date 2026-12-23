// Where the steep ramps' markings and labels go on the climb profile.
// Pure module (no Sauce or DOM imports), so it can be tested in Node.

import {nextSection} from './lookahead.mjs';
import {formatDistance, formatGrade, toText, metersPerMile} from './units.mjs';

const feetPerMeter = 3.28084;

// To the metre (or foot) for the last 10 m, where formatDistance would round to 0 or 10
function countdown(meters, imperial) {
    return meters < 10 ?
        Math.ceil(imperial ? meters * feetPerMeter : meters) + (imperial ? ' ft' : ' m') :
        toText(formatDistance(meters, imperial));
}

/**
 * sections: the ramps left on the climb, in order (steepSections). pos: the rider, or null in a
 * preview or when unknown. rangeSetting: the warning distance in km or mi.
 * view: {climb: the part shown ({start, end}), points: [[distance, elevation]] of its outline,
 *        width, bottom, x(distance), y(elevation), elevation(distance), flags: [{distance}],
 *        labelSize, imperial}
 * measure({text, fontSize, near}): the text's width in px.
 *
 * Returns {next, near, labels}. next: the ramp the rider is on or comes to first. near: the same
 * ramp once it's within the warning distance, when its label counts down. labels: [{section, near,
 * text, fontSize, x (its middle), y (its baseline), box}], without those that don't fit.
 */
export function layoutRampLabels(sections, pos, rangeSetting, view, measure) {
    const {climb, points, width, bottom, x, y, elevation, flags, labelSize, imperial} = view;
    const range = Math.max(0.1, Math.min(5, Number(rangeSetting) || 0.5)) * (imperial ? metersPerMile : 1000);
    const next = pos == null ? null : nextSection(sections, pos, Infinity);
    const near = pos == null ? null : nextSection(sections, pos, range);
    const size = labelSize * 1.15;
    const labels = [];
    // In order, so the ramp being warned about gets its place first
    for (const section of sections) {
        const isNear = section === near;
        const active = isNear && pos >= section.start;
        const left = Math.max(section.start, climb.start);
        const right = Math.min(section.end, climb.end);
        const span = x(right) - x(left);
        if (!isNear && span < size * 4) {
            continue;  // too short for a label, or not in the part shown
        }
        const grade = toText(formatGrade(section.grade));
        const length = countdown(section.end - section.start, imperial);
        const toStart = isNear && !active ? `In ${countdown(section.start - pos, imperial)} · ${grade}` : null;
        const toEnd = active ? `${countdown(section.end - pos, imperial)} left` : null;
        // The countdown is the number to read at a glance: larger than the other labels
        const fontSize = isNear ? size * 1.45 : size;
        const halfWidth = text => measure({text, fontSize, near: isNear}) / 2 + 3;
        let text = active ? `${grade} · ${toEnd}` : `${toStart ?? grade} · ${length}`;
        let half = halfWidth(text);
        if (isNear && half * 2 > width) {
            text = active ? toEnd : toStart;
            half = halfWidth(text);
        }
        const middle = (x(active ? Math.max(left, pos) : left) + x(right)) / 2;
        const cx = Math.max(half, Math.min(width - half, middle));
        const a = cx - half;
        const b = cx + half;
        if (half * 2 > width || (!isNear && span < half) ||
            labels.some(({box}) => a < box.right && b > box.left)) {
            continue;
        }
        // Stay above the terrain, rider arrow and any flags under the text
        const under = (d, margin) => x(d) >= a - margin && x(d) <= b + margin;
        let baseline = bottom;
        for (const [d, e] of points) {
            if (under(d, size)) {
                baseline = Math.min(baseline, y(e) - fontSize * 0.6 - 9);  // clear of the lifted edge
            }
        }
        if (pos != null && under(pos, size)) {
            baseline = Math.min(baseline, y(elevation(pos)) - size * 0.8 - fontSize);
        }
        for (const flag of flags) {
            if (under(flag.distance, 2 * size)) {
                baseline = Math.min(baseline, y(elevation(flag.distance)) - size - fontSize);
            }
        }
        baseline = Math.max(fontSize, baseline);
        labels.push({section, near: isNear, text, fontSize, x: cx, y: baseline,
                     box: {left: a, right: b, top: baseline - fontSize, bottom: baseline + fontSize * 0.25}});
    }
    return {next, near, labels};
}

/** Whether two boxes ({left, right, top, bottom}) overlap. */
export function boxesOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
