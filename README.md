# Hill Radar for Sauce for Zwift

<a href="https://mods.sauce.llc"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fmod-rank.sauce.llc%2F2db0e8e9-9969-40fa-a008-545eb4e30a6d-onlyinstalls.json&query=%24&label=mod%20store%20installs&color=0f7c80" alt="Mod store installs"></a>

A [Sauce for Zwift](https://www.sauce.llc/products/sauce4zwift/) mod that finds the climbs on the route you are riding and shows the current or next climb, the same idea as a bike computer's climb feature:

- A profile of the climb colored by gradient, with your position on it
- **To top**: distance left to the top of the climb
- **Climb left**: elevation still to climb, including any dips you will have to climb back out of
- Current grade and the average grade of what is left
- Before a climb: distance to the start, length, ascent and average grade
- A list of the next climbs on the route
- Official Zwift KOMs and well-known unofficial climbs are named; climbs are numbered across laps (e.g. **4/6 · lap 2/3** in an event, **5/5 · lap 3** on a free ride)
- A **Route climbs** list (title bar button) of every climb on the route; click any climb there or in the upcoming list to preview it
- Hover the profile to see the gradient at any point
- Optional **live climb stats** while climbing, and a **climb summary** at the top (time, power, NP, W/kg, VAM, heart rate and more; you choose which)
- Optional dots for **other riders** on the climb, and flags where the official segment starts or finishes
- **Climb Portal** climbs, named and scaled to your difficulty setting

## Screenshots

| Halfway up the Epic KOM, with live climb stats and other riders | Leith Hill: steep ramps ahead, steepest sustained grades and route remaining | Alpe du Zwift with Zoom long climbs: the next 2 km |
| --- | --- | --- |
| ![Hill Radar on the Epic KOM with live climb stats and other riders](docs/screenshots/climbing-live-stats.png) | ![Leith Hill with a countdown to the next steep ramp](docs/screenshots/steep-ramps.png) | ![Alpe du Zwift zoomed in, with the whole climb in a strip underneath](docs/screenshots/zoom-long-climb.png) |

| Next climb at the start of The Uber Pretzel | Preview of a later climb | Route climbs: every climb on the route |
| --- | --- | --- |
| ![Hill Radar showing the next climb](docs/screenshots/next-climb.png) | ![Hill Radar previewing Jungle CCW Climb](docs/screenshots/climb-preview.png) | ![List of the climbs on The Uber Pretzel](docs/screenshots/route-climbs.png) |

| Jarvis KOM: the timed segment starts at the flag | Barberfish colors, colored grade and the gradient under the mouse | Climb summary at the top |
| --- | --- | --- |
| ![Jarvis KOM with the segment start flag](docs/screenshots/segment-flags.png) | ![Epic KOM in the Barberfish colors with the hover readout](docs/screenshots/barberfish-hover.png) | ![Climb summary for Jarvis KOM with the climb profile](docs/screenshots/climb-summary.png) |

Shown with Sauce's Dark theme, on real routes with a simulated rider.

- **Climbing the Epic KOM:** distance to the top, climbing left (including the dip near the summit), current grade and the average of what is left, the climb so far in the live stats row, other riders on the climb (a marked rider in yellow) and the part already climbed dimmed.
- **Leith Hill:** the next steep ramp is outlined in amber with a countdown to it, and later ramps are paler. The steepest 100 m, 500 m and 1 km show above the profile, and what's left of the lap below it.
- **Alpe du Zwift:** the profile shows the next 2 km in detail. The strip underneath shows the whole climb and which part is zoomed in on.
- **The Uber Pretzel:** the next climb and the ones after it. Clicking a climb in either list previews it; the ✕ goes back to live.
- **Jarvis KOM:** the climbing starts about 300 m before the timed segment, so a flag marks where the segment starts. At the top, the summary shows the stats you picked, with the climb's profile under them.
- **Hovering the profile** shows the gradient at that point and how far away it is (here -5.6% in the dip near the top, 3.63 km ahead).

## Climb detection

A climb has to be at least 500 m long with an average grade of at least 3%. Each climb gets a score of length (m) x average grade (%), which sets its category:

| Category | Score |
| --- | --- |
| HC | 80,000+ |
| Cat 1 | 64,000+ |
| Cat 2 | 32,000+ |
| Cat 3 | 16,000+ |
| Cat 4 | 8,000+ |
| Uncategorized | below 8,000 |

The **Climb detection** setting picks the smallest climbs shown:

- **All climbs**: score 1,500 or more
- **Medium and large climbs**: score 3,500 or more
- **Only large climbs**: score 8,000 or more

**Include gentle climbs** (off by default) lowers the minimum average grade for detected climbs from 3% to 1.5%, so long gentle drags show too (e.g. the 2.0% rise out of the desert before Titans Grove on Sand and Sequoias). It adds about 280 small climbs across all routes, so it is best combined with Medium or Only large if you want fewer.

Climbs continue through dips and short descents, so a climb with a dip in the middle shows as one climb. Flat or gentle run-ups are trimmed off the ends, and each climb starts at its real bottom and ends at its real top.

Detection works on routes and events (including multi-lap and distance-based events). When riding without a route, it uses the current road, with the road's official segments for names. Live stats and summaries work when Sauce can place you on that road. Changing roads ends tracking of an unfinished climb. The same happens on a new route that Sauce doesn't have yet (Zwift sometimes releases routes before Sauce's data is updated): the climbs on the road you're on are shown, marked "this road only", until Sauce has the route.

### Climb Portal

The portal climb is shown as one climb with its name (e.g. Ski Lift Climb, Cauberg). The gradients and elevation follow your Climb Portal difficulty setting, the same way Zwift scales them, so at 50% difficulty an 8% climb shows as 4%. Like Zwift, the climb ends at the finish gate, so the flat run-out past it isn't counted. Climb names and finish gates come from Sauce (2.3 or newer).

**On the way to the portal**, Sauce knows the route but not which climb you chose, so Hill Radar shows a list: pick your climb and it's shown ahead of you with its profile and the distance to it. The scheduled climb is at the top when known. Your pick lasts for the ride; click **change** to choose another, or ✕ to close the list. The climb is shown at 100% until you enter the portal, because your difficulty isn't known before that. Route remaining counts the climb, the way back down and the rest of the route.

**Get the portal climb from a local helper** (off by default) picks the climb for you if you run a program that reads it from Zwift's log and answers at `http://127.0.0.1:8787/gear` with `{"portal": <road id>}`. Hill Radar doesn't include one.

### Video routes

Zwift's video routes (Zwift Plus) work like the Climb Portal: each route is one road, shown with its climbs, live stats and summary as on any route. Climbs are named after the route's KOMs, as in the game (e.g. River Rising and Onion Climb on Colorado River Sunrise, Kiva Climb and Overlook Climb on The Hogsback, Coll dels Reis on Sa Calobra), and start earlier than the KOM where the climbing does, with the segment's start marked. Climbs without a KOM are numbered. A few very short KOMs (e.g. San Miguel Kicker, 357 m) are too small to count as climbs. Until Sauce has the video routes' road data, Hill Radar uses its own copy of the routes released so far (`pages/src/video-roads.mjs`); routes Zwift adds later need a Hill Radar update. Video routes need Sauce 2.4.0-alpha.7 or newer.

### Climb names and official segments

When the route has an official Zwift climb segment (a KOM), that climb uses the segment's name and covers at least the segment's official start and end (detected climbing just before or after it is kept: a run-up before the segment counts while it averages 2% or more, e.g. Jarvis starts 317 m before its KOM, while a near-flat approach is left off). The segment still has to average at least 3% and meet the detection size, so sprints, laps, whole-course segments and very gentle segments are not shown as climbs; segments Zwift names as a KOM count at any uphill grade, such as Itza KOM at 1.98%, as long as they meet the detection size. Official segments don't need the 500 m minimum length, so short KOMs such as Innsbruck's Leg Snapper (422 m at 6.9%) are included.

Climbs without an official segment are found from the elevation profile. When one of those matches a well-known unofficial climb (for example San Luca on the Bologna Time Trial, or the climbs named in Brian Mudge's S4Z mods), it gets that name. The same climb is also recognised on other routes, including new ones, by its start and end elevation, length and shape, so it keeps its name wherever it's ridden (if two names fit, it stays unnamed). A climb that rides half or more of an official KOM its route doesn't list (e.g. Mountain Mash joins the Epic KOM Reverse partway up) is named after it, as "Epic KOM Reverse (partial)". Otherwise it is shown as "Climb 1", "Climb 2" and so on.

## On the profile

- **Gradient on hover:** hover the mouse over the climb profile to see the gradient at that point and how far ahead of or behind you it is (while climbing), or how far into the climb.
- **Segment start/finish flags:** when a climb starts before or ends after its official segment (for example Jarvis KOM, whose climbing starts about 300 m before the timed segment), flags mark the segment's start (pennant) and finish (checkered). On by default; **Show segment start/finish** turns them off.
- **Other riders:** with **Show other riders** on, riders on the climb appear as dots (marked and followed riders in yellow; hover a dot for the name and gap). They're placed from each rider's own road position, so riders further up the road show too.

## Climb stats

- **Climb summary** (on by default): at the top of a climb, your stats for the climb show for a few seconds, marked "partial" if you joined partway up. There is no summary if you joined past halfway. The finished climb's profile stays under the summary (turn off **Include climb profile** for just the stats), and the next climbs stay listed below.
- **Live climb stats** (off by default): while climbing, a second row under the climb numbers shows the climb so far.

You choose the stats: eight slots for the summary and eight for the live row (in rows of up to four), each any of time, average power, NP (Normalized Power, after 30 s on the climb), max power, average W/kg, VAM, average and max heart rate, average speed, cadence, energy (kJ), distance and climbed, or off. The live row also offers **estimated time to the top**: your pace on the climb so far, adjusted for the grade left (slower if it gets steeper, faster if it eases). With slots off, the live stats shown share the row.

**Climb comparisons:** the stats **time vs last time** and **time vs best time** (live: at the same point on the climb; summary: the whole climb) and **avg power vs last time** (summary) compare you with your earlier times up the same climb in this ride, green when you're ahead and red when behind. The same climb is recognised wherever it comes: on every lap, or when a route repeats it (e.g. the Montmartre KOM three times on Sacré Trois!), by its official segment or else its start and end elevation, and a similar length either way. Comparisons allow up to 15 m of missed distance at the start. Climb Portal attempts must match the road, direction and difficulty. History clears when you close Hill Radar, watch someone else or start a new ride (detected when ride distance drops by more than 100 m).

## Looking ahead

Turn on any of these displays independently in **Settings → Looking ahead**. All three are off by default.

- **Steep section warnings** outline ramps just above the profile's edge: the next ramp in amber, later ramps in a paler, thinner amber. Each label shows grade and length. Short or crowded ramps keep their highlights when labels would overlap. Within the warning distance (default 0.5 km or 0.5 mi), the next ramp's label grows larger and counts down to the ramp. On the ramp it shows how far is left. Previews show whole ramps. The zoom overview marks all remaining ramps. The summit height and distance to the start stay in their corners unless a ramp label would overlap them.
  - Ramps must meet the threshold for at least 100 consecutive metres, measured in 20 m steps. Ramps up to 60 m apart share one warning when their combined average grade, including the gap, meets the minimum. Change **Climb profile > Grade labels along the bottom** independently of ramp labels.
  - **Adaptive threshold** (on by default when steep warnings are enabled) uses the higher of your minimum grade and the whole climb's average grade rounded to one decimal place plus one percentage point. With the default 8% minimum, an 8.3% climb uses 9.3% and a 5% climb stays at 8%. The threshold applies to the labels and profile markings and stays fixed throughout the climb.
- **Steepest sustained grades** shows the highest average grade over a continuous 100 m, 500 m and 1 km anywhere on the climb. Windows longer than the climb are omitted. The distances are fixed and shown in your units. These figures also appear when previewing climbs.
- **Route remaining** shows distance, cumulative ascent and the number of detected climbs left, including the current climb. With none left it says "no climbs left", unless the message above the row already does. Ascent includes small rises below your detection threshold. Choose **To finish** for the full event or **This lap** for the current lap, whichever ends first. Free rides on loops, timed events and rides past an event finish show the current lap. Video routes show the distance to the end of the video route. The row is hidden when only the current road is known, in the Climb Portal, or when your position is unknown. With **Hide when no climb** on, the row stays by itself when there is no climb to show; turn off **Keep route remaining when hidden** to hide it too.

## Settings

Expand any of the seven groups to edit its settings. **Live stats** and **Summit summary** have separate numbered slots in display order. Choose **Off** to skip a slot.

**Climbs & units**
- Units: Auto (follows Sauce), Metric or Imperial
- Climb detection: All, Medium and large, or Only large climbs
- Include gentle climbs (1.5%+ instead of 3%)
- Show next climb within (km or mi; 0 = always)
- Upcoming climbs list: how many rows show (0 to 10). Every climb ahead is in the list; scroll it with the mouse wheel for the rest
- Hide when no climb, with the option to keep route remaining showing

**Looking ahead**
- Steep section warnings: on/off, minimum grade, adaptive threshold and warning distance
- Steepest sustained grades
- Route remaining: Off, To finish or This lap

**Climb profile**
- Zoom long climbs: Off, or the next 1, 2 or 5 km (or mi, matching your units) in detail while you're on a climb longer than a length you set (3 km or mi by default, and longer than the part zoomed in on), with the whole climb in a strip underneath
- Grade labels along the bottom, and section length
- Dim completed part
- Show other riders
- Show segment start/finish flags

**Gradient colors**
- Color scheme: Classic, Sauce, Veloviewer (ish), CVD-BuRd, CVD-PRGn, CVD-Sunset or Barberfish, with a preview of the selected scheme
- Gradient coloring: Smooth (high resolution, colored point by point) or Sections
- Gradient color opacity
- Color the grade number with the gradient colors

**Live stats**
- Show live stats while climbing, and up to eight stats

**Summit summary**
- Show summit summary, how long it shows (5 to 30 seconds), whether it includes the climb profile, and up to eight stats

**Window & diagnostics**
- Font scaling, theme override, solid background and its color, data background opacity
- Show position info: shows where Hill Radar thinks you are and the data it used (handy when reporting a problem)

The window can be resized; everything scales with it.

## Install

**From the Sauce mod store** (recommended): Hill Radar is listed in the [Sauce mod store](https://mods.sauce.llc). Open Sauce's mod settings, find **Hill Radar** and install it; updates arrive the same way.

**Manually:**

1. Download the latest release from the [Releases page](https://github.com/Aryeh95/s4z-hill-radar/releases) (or a tag's **Source code (zip)** under [Tags](https://github.com/Aryeh95/s4z-hill-radar/tags)) and unzip it.
2. Put the folder in your Sauce mods folder (usually `Documents\SauceMods`). If you had an earlier copy, replace it.
3. Restart Sauce, enable **Hill Radar** in Sauce's mod settings, and add the **Hill Radar** window.

## Development

To release: bump `version` in `manifest.json` and `package.json`, add a `## <version>` section to `CHANGELOG.md`, and push to `main`. The Release workflow then tags `v<version>`, builds the zip and publishes a GitHub release with it, using that section as the notes. It stops if there are still changes under `## Unreleased`: move them into the version's section first.

`npm run zip` builds the release zip (`dist/hill-radar-<version>.zip`, a single `hill-radar/` folder with only the files Sauce needs), as used for the Sauce mod store.

The climb detection, course layout and rider positioning (`course.mjs`), colors and unit formatting are plain JavaScript modules in `pages/src/` with tests:

```
npm test
```

`node scripts/video-roads.mjs` regenerates `pages/src/video-roads.mjs` from Zwift's video route data, for when Zwift adds video routes.

`node scripts/kom-profiles.mjs hill-radar-export.json` regenerates `pages/src/kom-profiles.mjs`, used to name climbs that ride part of a KOM, from a Sauce route export.

## Credits

The Sauce, Veloviewer and CVD gradient color schemes follow those in [Zenmaster's S4Z mods](https://github.com/Zenmaster28/Zenmaster-s4z-mods).
Names for unofficial climbs come mostly from Brian Mudge's S4Z mods (GPL-3.0); Climb Portal climb names come from Sauce, with Zenmaster's S4Z mods' list as a fallback for older Sauce versions. The Barberfish gradient colors come from the [Barberfish](https://github.com/jpweytjens/barberfish) Karoo extension by jpweytjens (Apache-2.0).
Climb scoring follows the common climb score used by bike computers.

## License

[GPL-3.0](LICENSE)
