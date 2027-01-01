# Changelog

## Unreleased

### Climb Portal
- See the portal climb while you're still riding to the portal. Pick your climb from the list, and its profile and the distance to it show as for any climb ahead.

## 0.7.0 (2026-12-31)

### Looking ahead
- Steep section warnings, steepest sustained grades and route remaining are all off by default. Turn them on in Settings > Looking ahead.
- Steep ramps are outlined just above the profile: the next one in amber, later ones paler. Labels show grade and length, and a larger countdown shows the distance to and along the next ramp. Bottom grade labels remain independently configurable.
- Settings are organized into seven collapsible groups with separate live and summit stat layouts.
- Steep warnings adapt by default to one percentage point above the climb's average grade when that exceeds your minimum. Turn off Adaptive threshold to use a fixed grade.
- See the steepest 100 m, 500 m and 1 km on each climb, including in previews.
- Show distance, ascent and climbs remaining to the finish or the end of this lap, including small rises between climbs in the ascent total. It stays up by itself when Hide when no climb hides the rest, unless you turn off Keep route remaining when hidden.

### Live stats and comparisons
- Live stats and climb summaries now work without a selected route when Sauce can locate you on the current road.
- Climb Portal comparisons now require the same road, direction and difficulty.
- Starting more than 15 m into a climb counts as a partial effort and no longer sets a best time.
- Starting a new ride clears the previous ride's comparisons.
- A climb to an event's finish line counts to the line itself. It used to end up to 20 m before it.
- A climb that ends where the route ends counts as finished within 20 m of the top, so its summary shows even if Zwift never reports the last few metres.
- With Include gentle climbs on, Aqueduc KOM and Aqueduc KOM Reverse in France go on to the KOM line, along the flat top. They used to end about 150 m before it.
- Grades and colors are right at the very start and end of a road, such as the bottom of a Climb Portal climb. They used to show too low there.

### Route tracking
- Switching riders or worlds clears the remembered route.
- If you change routes while one is loading, the earlier route can no longer replace the current one.
- Timed events no longer show a finish after the first lap. They show the current lap, like a free ride.
- If Sauce doesn't know an event yet when you join, Hill Radar looks it up again every 30 seconds instead of leaving out the finish for the whole lap.
- On a route Sauce doesn't have yet, live stats no longer reset every 10 minutes.
- If planning the next lap fails, the climbs you're riding stay up.
- In events with a set distance, the distance to the finish follows Zwift's own distance count. It was measured along the road, which drifts from Zwift's by about 0.3% (500 m in a 160 km ride).
- When a route's lead-in rides the same road twice, you stay on the second pass. On Better Lap Than Never, Sauce's position went back 3.5 km there, so the third climb (with Include gentle climbs on) showed as the second, then lost its comparison and summary partway up.

### Climb names
- The 2 km climb up to the Leith Hill segment in London is named "Leith Hill Approach" (Greatest London Loop, Triple Loops, Surrey Hills, Leith Hill After Party).
- The climb up the elevated glass road on Hudson Hustle is named "Sky Road Climb", matching "Harlem Hill + Sky Road Climb" on routes that ride all of Harlem Hill first.
- Climbs that ride half or more of an official KOM their route doesn't list are named after it, as "<KOM> (partial)": e.g. Epic KOM Reverse (partial) on Mountain Mash, Big Loop Reverse, The Mega Pretzel and ZG25 Queen; Epic KOM (partial) on Tides and Temples and Mayan Mash; Zwift KOM (partial) at the start of Downtown Eruption. 25 climbs on 24 routes that had no name.
- Climb names from Brian Mudge's S4Z mods v0.4.6–0.4.8 for Three Step Sisters (Dirty Sorpresa Climb, Epic KOM Reverse - Start to Jungle Intersection), Urumaze (Pain Cavern Climb, Festival Harbor Climb CW) and Pacific Pursuit (Jungle to Windmill Climb, Ramp out of Desert).

## 0.6.0 (2026-12-16)

### New
- **Zoom long climbs** (off by default): on long climbs, the profile shows the next 1, 2 or 5 km (or mi) in detail, with the whole climb in a strip underneath.
- **Climb comparisons:** time vs last and best time, and avg power vs last time, against earlier times up the same climb in the ride (every lap, or repeats like the Montmartre KOM on Sacré Trois!).
- **Est. time to top** live stat, from your pace so far adjusted for the grade left.
- **Up to 8 live stats**, any slot off.
- **Video routes:** climbs named after their in-game KOMs (31 KOMs on 20 routes, e.g. River Rising and Onion Climb).

### Improved
- Climb and lap totals, e.g. "3/5 · lap 2/3".
- Riding on after an event: the rest of the lap's climbs show past the finish; a climb crossing the finish ends at the line during the event.
- Upcoming climbs list holds every climb ahead and scrolls; the setting is the rows shown.
- A near-flat approach is no longer counted before a KOM (run-up kept only where it averages 2%+).
- Hover shows distance ahead of or behind you while climbing.
- Settings for features that are off are hidden.
- **Color the grade number** reads on every Sauce theme.
- Less redrawing: the profile's terrain is drawn once per climb.

### Fixed
- Jungle CCW Climb named on other routes again.
- **Show other riders** off stops following riders' positions.
- NP's 30 s window stays exactly 30 s.

## 0.5.0 (2026-11-11)

- Zwift video routes (Zwift Plus): climbs, live climb stats, the climb summary and other riders work on video routes. Each route is one road; its main climb is named after the route (e.g. Col du Galibier, Lautaret; Sa Calobra) and other climbs are numbered. Hill Radar includes the 21 video routes released so far, so it works before Sauce has their road data. Video routes need Sauce 2.4.0-alpha.7 or newer.
- The current grade falls back to the profile's grade where Sauce doesn't give one.
- The climb summary keeps the finished climb's profile under it, in place of the climb's stats, so the window doesn't change size at the top. New setting **with the climb profile** (on by default) under the climb summary; off shows only the summary stats as before.
- The next climbs stay in the upcoming list while the summary shows (before, the next climb disappeared until the summary closed).
- **Dim completed part** now dims only the profile you've ridden, not the whole height of the profile area.
- Fixed routes where Zwift starts you partway into the route (e.g. Laps, Camera, Traction and other routes from the new Watopia start pens, near the top of a small rise): a climb mostly behind where you start is no longer shown as the current climb with a few metres left; the climbs are numbered from the first one you ride. Only applies at the start of a ride, so routes that start you at the start are unchanged.
- Free ride on a route with laps: the next lap's climbs now show once that lap starts, instead of being listed ahead while you're still on the current lap; at the end of a lap it says "No more climbs this lap". Events with several laps still show the climbs of every lap.
- Your position on the profile is now an arrow just above the line, instead of a dot on the line with a dotted line down, so the gradient color where you are stays visible (suggested by Thorsten Brandt).

## 0.4.0 (2026-10-29)

- New gradient color scheme **Barberfish**, the grade colors of the Barberfish Karoo extension: fixed bands from navy descents through flat green (-2% to 2%), yellow, orange and red to purple at 20%+.
- New setting **Color the grade number**, off by default: while climbing, the current grade is shown in the gradient color scheme's color (lightened where needed to read on a dark background).
- The climb summary's stats are now selectable: eight slots in settings, each any climb stat or off.
- New climb stats for the summary and the live row: NP (Normalized Power, from 30 s on the climb), max power, energy (kJ), distance and metres climbed.
- Settings: a preview strip under the gradient color scheme shows the selected scheme from -10% to 20%.
- Classic color scheme: descents now go from pale blue through blue to deep navy (14%+ down) instead of one blue-grey, so steeper descents stand out.
- When Sauce doesn't have the route yet (e.g. new routes before Sauce's data is updated), Hill Radar shows the climbs on the road you're on instead of nothing, marked "this road only".
- Without a route (free riding, or the fallback above), official segments on the road now name the climbs and extend them, as on routes.
- Unofficial climbs are now recognised by their shape: a climb that matches a named one from another route (same start and end elevation, length and profile) gets its name on any route, including new routes and the road fallback. For example, the Jungle to Windmill Climb on Four Foalsmen and Pacific Pursuit, the Jungle CCW Climb on Jungle Circuit Reverse Run, and Epic KOM Reverse on Miles of Isles. If two names fit, the climb stays unnamed rather than guessing.
- New climb name **Epic KOM - Last Kilometer**, for the climb from the dip after The Grade (the Epic KOM bypass) to the Epic KOM finish, on Watt Goes Up Must Come Down, Power to the Tower, Radio Rendezvous, Peak Performance and others.

## 0.3.0 (2026-10-22)

- New setting **Live climb stats**, off by default: while climbing, a second row shows the climb so far, with four stats of your choice (time, average power, average W/kg, average or max heart rate, VAM, average speed, cadence).
- New setting **Show other riders**, off by default: dots on the climb profile for riders on it, placed from each rider's own road position (so riders far up the road show too), with marked and followed riders in yellow. Hover a dot for the rider's name and gap.
- Hover the mouse over the climb profile to see the gradient at that point and how far into the climb it is.
- New setting **Show segment start/finish**, on by default: when a climb starts earlier or ends later than its official timed segment (e.g. Jarvis KOM, Mont Ventoux, the Radio Tower from the Three Sisters side), flags on the profile show where the segment starts and finishes.
- Climbs end at their real top and start at their real bottom. Before, smoothing could put the end up to 60 m past the top, showing a little descent at the end of the profile (e.g. the climb out of the desert on Sand and Sequoias).
- Fixed the position at the start of routes that start on the road they finish on (e.g. Downtown Eruption): before the first route checkpoint Hill Radar could place you at the end of the route and show its last climb (Zwift KOM) as next. It now uses the game's route checkpoint, like Sauce does.

## 0.2.0 (2026-10-08)

- Official segments named as a KOM count as climbs at any uphill grade, as long as they meet the detection size, so gentle KOMs show as one climb with their full length (Itza KOM 3.75 km at 1.98%, Zwift KOM Reverse, Jarvis KOM, Titans Grove KOM, Castle KOM, Rooftop KOM) instead of short fragments or nothing.
- Climb Portal: portal climbs are shown as one climb, named (e.g. Ski Lift Climb, Cauberg), with gradients and elevation scaled by your Climb Portal difficulty.
- Climb Portal: the climb ends at Zwift's finish gate, not on the flat run-out past it, and every portal climb is named, using the data in Sauce 2.3+ (older Sauce: ends at the top). Fixes Col de Sarenne, whose road data starts with a drop.
- Climb summary: at the top of a climb, shows your time, average power, W/kg, VAM, average and max heart rate, average speed and cadence for a few seconds (setting, on by default, 5–30 s).
- New setting **Include gentle climbs (1.5%+)**, off by default: detects climbs averaging 1.5% to 3%, such as the rise out of the desert on Sand and Sequoias.

## 0.1.1 (2026-10-07)

- Fixed mod ID (`hill-radar`), so settings and window positions are kept when updating, whatever the folder is called.
- Logo for the Sauce mod store.

## 0.1.0 (2026-10-07)

First release.

- Climb detection on the current route or road: at least 500 m long and 3% average grade, with an All / Medium and large / Only large threshold using the climb score (length x average grade).
- Climbs carry on through dips and short descents; long flat sections split them.
- Official Zwift climb segments (KOMs) name a climb and extend it to the segment's start and end, never shortening it. Official KOMs don't need the 500 m minimum length (e.g. Innsbruck's Leg Snapper), but still need 3% and the score.
- Names for well-known unofficial climbs (from Brian Mudge's S4Z mods, plus San Luca on the Bologna Time Trial).
- Remaining elevation counts all the climbing left to the top, including re-climbing dips.
- Shown numbers (gain, average and max grade, climbing left, section grades) use the unsmoothed elevation so they match the game; smoothing is only used to find climbs.
- Gradient-colored profile of the climb, colored point by point (or by sections), with rider position, section grades and summit elevation.
- Route climbs list: every climb on the route; click any climb (in the list or the upcoming climbs) to preview it.
- Upcoming climbs list.
- Climbs are numbered from the start of the ride across all laps (e.g. 4/6 · lap 2 in an event, #5 · lap 3 on a free ride), so climbs already done are counted.
- Rider position from Sauce's route distance, or by matching the rider's road position to the route, or the game's lap progress.
- Units: Auto (Sauce setting), Metric or Imperial.
- Color schemes: Classic, Sauce, Veloviewer (ish), CVD-BuRd, CVD-PRGn, CVD-Sunset.
- Theme override, solid background, font scaling, data background opacity and an optional position info line.
