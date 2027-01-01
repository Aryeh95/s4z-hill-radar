// Hill Radar's settings, shared by the overlay and its settings page.

import * as common from '/pages/src/common.mjs';
import {resolveImperial} from './units.mjs';

const defaults = {
    detection: 'small',
    gentleClimbs: false,
    units: 'auto',
    approachDistance: 0,
    steepWarning: false,
    steepPercent: 8,
    adaptiveThreshold: true,
    steepRange: 0.5,
    showSustained: false,
    remainingScope: 'off',
    hideWhenIdle: false,
    keepRemaining: true,
    upcomingCount: 2,
    colorScheme: 'classic',
    colorMode: 'smooth',
    gradientOpacity: 0.9,
    chunkLength: 'auto',
    zoomProfile: 'off',
    zoomMinLength: 3,  // km or mi
    showGradeLabels: true,
    dimCompleted: true,
    showSegmentFlags: true,
    portalHelper: false,
    showRiders: false,
    colorGradeNumber: false,
    fontScale: 1,
    solidBackground: false,
    backgroundColor: '#00ff00',
    dataTransparency: 0.7,
    showDebug: false,
    climbSummary: true,
    summarySeconds: 12,
    summaryProfile: true,
    summaryStat1: 'time',
    summaryStat2: 'avgPower',
    summaryStat3: 'wkg',
    summaryStat4: 'vam',
    summaryStat5: 'avgHR',
    summaryStat6: 'maxHR',
    summaryStat7: 'avgSpeed',
    summaryStat8: 'avgCadence',
    liveStats: false,
    liveStat1: 'time',
    liveStat2: 'avgPower',
    liveStat3: 'wkg',
    liveStat4: 'avgHR',
    liveStat5: 'off',
    liveStat6: 'off',
    liveStat7: 'off',
    liveStat8: 'off',
};

common.settingsStore.setDefault(defaults);
// Sauce applies setDefault only to new windows. Fill the missing keys on upgrades.
for (const [key, value] of Object.entries(defaults)) {
    common.settingsStore.get(key, value);
}

export const settings = () => common.settingsStore.get();

// Zoom length was in metres (beta builds); it's now in km or mi, matching the units
{
    const z = Number(settings().zoomProfile);
    if (z >= 100) {
        common.settingsStore.set('zoomProfile', String(z / 1000));
    }
}

// Sauce's own units setting
export function sauceImperial() {
    return common.settingsStore.get('/imperialUnits') ?? common.imperialUnits;
}

export function isImperial() {
    return resolveImperial(settings().units, sauceImperial());
}
