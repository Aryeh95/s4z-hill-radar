# Changelog

## Unreleased

- A climb that starts before its KOM no longer includes a near-flat approach: the run-up before the segment is kept only while it averages 2% or more. Mostly with **Include gentle climbs** on, e.g. River Rising (Colorado River Sunrise) now starts at the KOM instead of 380 m earlier (3.5% → 5.6%), and the Zwift KOM on Big Foot Hills drops 660 m at 1% (3.6% → 5.5%). Real run-ups stay (Jarvis, Leith Hill, Ventoux, the Radio Tower from the Three Sisters).
- Video routes: climbs are now named after their KOMs, as in the game, on 20 of the 21 routes (31 KOMs; before, only the main climb of 11 routes was named, after the route). For example River Rising and Onion Climb on Colorado River Sunrise, Kiva Climb and Overlook Climb on The Hogsback, Watchtower Climb on Glen Canyon. They count at any uphill grade like Zwift's KOMs (Onion Climb averages 2.8%), and the KOM's start is flagged where the climb starts earlier.
- Live climb stats: up to 8 (was 4), each slot can be off; they fill rows of up to 4.
- Settings for a feature that's off are hidden (e.g. the summary's stats and how long it shows while the climb summary is off, the live stats while they're off, the zoom length while zoom is off).
- New setting **Zoom long climbs** (off by default): on climbs longer than a length you set (3 km or mi by default), the profile shows the next 1, 2 or 5 km (or miles, with imperial units) in detail, so short kickers and easier bits stand out, with the whole climb in the gradient colors in a strip underneath, the part shown boxed and your position marked.
- Climb comparisons: new stats **time vs last time** and **time vs best time** (live, at the same point on the climb, and in the summary) and **avg power vs last time** (summary), against your earlier times up the same climb in this ride, green when ahead and red when behind. The same climb is recognised on every lap and when a route repeats it within a lap (e.g. the Montmartre KOM three times on Sacré Trois!).
- The upcoming climbs list has every climb ahead: the setting is how many rows show (up to 10), and the list scrolls with the mouse wheel for the rest, with a fade at the bottom while there's more.
- **Color the grade number** now reads on every Sauce theme: the color keeps its hue and only gets darker (light themes) or lighter (dark ones) as needed to stand out from the panel. Before, it assumed a dark panel, so greens and yellows nearly vanished on the Light and Aqua themes, and some colors on the default and Watermelon themes.
- The climb count now shows the total, and the lap the total laps where there's a finish: "Climb 3 · 3/5 · lap 2/3". In free ride on a lapped route the total is the climbs to the end of the lap you're on.
- Riding on after an event ends: the rest of that lap's climbs show once you're past the finish, and the next lap's once it starts, like free ride. A climb that crosses the finish ends at the finish line during the event; the part after it shows as its own climb (if it's a climb by itself) only if you ride on. Before, nothing showed after the finish, and a new lap could show the event's last lap again.
- New live climb stat **Est. time to top**: your pace on the climb so far, adjusted for the grade left, so it allows for a steeper (or easier) finish.
- Live climb stat slots can be turned off; the stats shown share the row.
- While climbing, hovering the profile shows how far ahead of you (or behind) the point is, instead of the distance from the bottom.
- The profile's terrain is drawn once per climb and kept; only your position, the dimmed part and other riders are redrawn on each update (less work for Sauce's window).
- Fixed shape naming for the full Jungle CCW Climb (one route listed it as Jungle Climb, so it was left unnamed on other routes).
- Turning **Show other riders** off now stops following all riders' positions.
- NP: the 30 s rolling window stays exactly 30 s when updates arrive unevenly.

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
