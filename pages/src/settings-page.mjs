// The settings page (hill-radar-settings.html).

import * as common from '/pages/src/common.mjs';
import {gradeColor} from './colors.mjs';
import {sauceImperial} from './settings.mjs';
import {resolveImperial} from './units.mjs';

// The stats offered in settings. 'eta' only makes sense while climbing, so not in the summary.
const STAT_OPTIONS = [
    ['time', 'Time'], ['avgPower', 'Avg power'], ['wkg', 'Avg W/kg'], ['avgHR', 'Avg HR'],
    ['maxHR', 'Max HR'], ['vam', 'VAM'], ['avgSpeed', 'Avg speed'], ['avgCadence', 'Cadence'],
    ['np', 'NP (Normalized Power)'], ['maxPower', 'Max power'], ['kj', 'Energy (kJ)'],
    ['distance', 'Distance'], ['ascent', 'Climbed'], ['eta', 'Est. time to top (live only)'],
    ['vsLast', 'Time vs last time up this climb'], ['vsBest', 'Time vs best time up this climb'],
    ['vsLastPower', 'Avg power vs last time (summary only)'],
];
const LIVE_ONLY = new Set(['eta']);
const SUMMARY_ONLY = new Set(['vsLastPower']);

function fillStatSelects() {
    for (const select of document.querySelectorAll('select[data-stat-list]')) {
        const live = select.dataset.statList === 'live';
        const options = [['off', 'Off'], ...STAT_OPTIONS.filter(([key]) => live ? !SUMMARY_ONLY.has(key) : !LIVE_ONLY.has(key))];
        select.replaceChildren(...options.map(([value, label]) => {
            const o = document.createElement('option');
            o.value = value;
            o.textContent = label;
            return o;
        }));
    }
}

export async function settingsMain() {
    common.initInteractionListeners();
    fillStatSelects();
    await common.initSettingsForm('form#options')();
    // Keep all distance labels in the selected units.
    const units = document.querySelector('select[name="units"]');
    const showUnits = () => {
        const unit = resolveImperial(units?.value || 'auto', sauceImperial()) ? 'mi' : 'km';
        for (const el of document.querySelectorAll('[data-distance-unit]')) {
            el.textContent = '(' + unit + ')';
        }
        for (const o of document.querySelectorAll('select[name="zoomProfile"] option:not([value="off"])')) {
            o.textContent = `Next ${o.value} ${unit}`;
        }
    };
    showUnits();
    units?.addEventListener('change', showUnits);
    const select = document.querySelector('select[name="colorScheme"]');
    const preview = document.querySelector('.scheme-preview');
    if (select && preview) {
        renderSchemePreview(preview, select.value);
        select.addEventListener('change', () => renderSchemePreview(preview, select.value));
    }
}

// A strip of the color scheme from -10% to 20%, with grade marks, under the scheme picker.
function renderSchemePreview(el, scheme) {
    const min = -0.10;
    const max = 0.20;
    const stops = [];
    for (let g = min; g <= max + 1e-9; g += 0.0025) {
        stops.push(`${gradeColor(g, scheme)} ${((g - min) / (max - min) * 100).toFixed(2)}%`);
    }
    el.textContent = '';
    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.style.background = `linear-gradient(to right, ${stops.join(', ')})`;
    el.appendChild(strip);
    const ticks = document.createElement('div');
    ticks.className = 'ticks';
    for (const g of [-0.10, -0.05, 0, 0.05, 0.10, 0.15, 0.20]) {
        const t = document.createElement('span');
        t.style.left = `${(g - min) / (max - min) * 100}%`;
        t.textContent = `${Math.round(g * 100)}%`;
        ticks.appendChild(t);
    }
    el.appendChild(ticks);
}
