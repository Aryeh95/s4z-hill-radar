// Sauce can temporarily drop routeId. Only remember explicit telemetry for this rider and world.
const routeMemoryMs = 120000;

export class RideSession {
    update(athleteId, state, now = Date.now()) {
        const reset = this.athleteId !== athleteId ||
            (Number.isFinite(state.distance) && this.distance != null && state.distance < this.distance - 100);
        if (reset || this.lastRoute?.courseId !== state.courseId) {
            this.lastRoute = null;
        }
        this.athleteId = athleteId;
        if (reset) {
            this.distance = null;
        }
        if (Number.isFinite(state.distance)) {
            this.distance = state.distance;
        }
        if (state.routeId && !state.eventSubgroupId) {
            this.lastRoute = {routeId: state.routeId, courseId: state.courseId, seen: now};
        }
        return reset;
    }

    routeId(state, now = Date.now()) {
        const last = this.lastRoute;
        return state.routeId || (last && last.courseId === state.courseId &&
            now - last.seen < routeMemoryMs ? last.routeId : null);
    }
}

// Portal course keys include road, direction and difficulty.
export function climbKey(course, c) {
    return {portalKey: course.portal ? course.key : null, courseId: course.courseId ?? null,
            segment: c.segment?.name || null,
            startElevation: c.startElevation, endElevation: c.endElevation, length: c.length};
}

export function sameClimb(a, b) {
    if (a.portalKey !== b.portalKey || a.courseId !== b.courseId || a.segment !== b.segment ||
        Math.abs(a.length - b.length) > Math.max(60, a.length * 0.05)) {
        return false;
    }
    return !!a.segment || (Math.abs(a.startElevation - b.startElevation) < 3 &&
                           Math.abs(a.endElevation - b.endElevation) < 3);
}
