// Climb Portal rides: the climb ahead while still riding to the portal.
//
// Sauce knows the route to the portal but not which climb was chosen, so that is picked from a list.

// Where the climb starts on Zwift's portal routes (m along the route, lead-in included), measured
// from rides up portal climbs of known length. It's a place on the route, so it holds whether
// the ride starts near the portal (free rides) or from the pens.
const portalRoutes = new Map([
    [2681889340, {worldId: 1, at: 2060}],   // Climb Portal - Volcano
    [4149936043, {worldId: 10, at: 7600}],  // Climb Portal - Mont Saint-Michel
]);

export function portalRoute(routeId) {
    return portalRoutes.get(Number(routeId)) || null;
}


/**
 * The route with the portal climb in it, as it's ridden: up the climb from `at`, back down the
 * same road, then the rest of the route. `climb` is {name, distances, elevations}, from its bottom
 * to its finish. The layout (see assembleRoute) itself is kept as `plain`, for placing riders.
 */
export function insertPortalClimb(layout, at, climb) {
    const {distances, elevations} = layout;
    const length = climb.distances.at(-1) - climb.distances[0];
    const extra = length * 2;
    const next = distances.findIndex(x => x > at);
    if (next < 1 || !(length > 0) || layout.laps.length !== 1) {
        return null;
    }
    const f = (at - distances[next - 1]) / (distances[next] - distances[next - 1]);
    const ground = elevations[next - 1] + (elevations[next] - elevations[next - 1]) * f;
    const up = climb.distances.map((x, i) => [x - climb.distances[0], ground + climb.elevations[i] - climb.elevations[0]]);
    const down = up.slice(0, -1).reverse().map(([d, e]) => [extra - d, e]);
    const before = distances[next - 1] < at ? next : next - 1;
    const points = [
        ...distances.slice(0, before).map((x, i) => [x, elevations[i]]),
        ...[...up, ...down].map(([d, e]) => [at + d, e]),
        ...distances.slice(next).map((x, i) => [x + extra, elevations[next + i]]),
    ];
    const total = points.at(-1)[0];
    const shift = x => x > at ? x + extra : x;
    let finish = layout.finish;
    if (finish != null) {
        // A set distance counts the climb too; otherwise the finish is a place on the route
        finish = layout.setDistance ? Math.min(layout.setDistance, total) : shift(finish);
    }
    return {
        ...layout,
        plain: layout,
        insert: {at, extra},
        distances: points.map(x => x[0]),
        elevations: points.map(x => x[1]),
        laps: [{...layout.laps[0], distance: total, fullDistance: total}],
        lapLength: layout.lapLength + extra,
        finish,
        segments: [
            // One that runs past the portal would have the climb inside it
            ...layout.segments.filter(x => !(x.start < at && x.end > at))
                .map(x => ({...x, start: shift(x.start), end: shift(x.end)})),
            {name: climb.name, start: at, end: at + length, always: true},
        ],
    };
}

/** A position on the plain route, on the course with the climb in it. */
export function insertedPosition(course, pos) {
    return course.insert && pos != null && pos > course.insert.at ? pos + course.insert.extra : pos;
}


// Zwift's portal schedule (PortalRoadSchedule_v1.xml): the climb of the day in Watopia and of the
// month in France. Only used to put these first in the list, so it does no harm when it runs out:
// Zwift also offers others (climb of the week, challenges), and it can't tell which was chosen.
const schedule = {
    day: {from: '2027-01-01', roads: [10039, 10022, 10041, 10037, 10013, 10005, 10004, 10032,
                                      10026, 10036, 10042, 10046, 10048, 10047, 10014, 10035,
                                      10009, 10012, 10006, 10038, 10029, 10018, 10054, 10045,
                                      10044, 10021, 10019, 10034, 10025, 10011, 10008]},
    month: {'2027-01': 10020},
};

/** The climb scheduled for a world now: {roadId, label}, or null. */
export function scheduledClimb(worldId, now = Date.now()) {
    const date = new Date(now - 4 * 3600000).toISOString();  // Zwift changes them at 04:00 UTC
    if (worldId === 10) {
        const roadId = schedule.month[date.slice(0, 7)];
        return roadId ? {roadId, label: 'Climb of the month'} : null;
    }
    const roadId = schedule.day.roads[Math.floor((Date.parse(date) - Date.parse(schedule.day.from)) / 86400000)];
    return roadId ? {roadId, label: 'Climb of the day'} : null;
}


/** The climbs to choose from, [{roadId, name, label}]: scheduled ones first, then by name. */
export function portalChoices(roads, names, worldId, now) {
    const scheduled = scheduledClimb(worldId, now);
    return (roads || []).filter(x => x && x.id >= 10000 && x.distances && x.elevations)
        .map(x => ({roadId: x.id, name: x.portalName || names[x.id]?.[0],
                    label: scheduled?.roadId === x.id ? scheduled.label : null}))
        .filter(x => x.name)
        .sort((a, b) => !!b.label - !!a.label || a.name.localeCompare(b.name));
}
