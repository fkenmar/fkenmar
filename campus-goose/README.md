# Campus Goose

Explore the University at Buffalo’s North Campus and nearby neighborhoods in Amherst and Tonawanda. Name and dress your goose, join a room with up to 50 players or play solo, and complete daily quests for coins and headwear. No account or microphone required.

[Play the public release](https://www.kenmar.dev/campus-goose/) or open **Campus-Goose.html** for the single-player build in this checkout. The two versions can differ between deployments.

## Your goose

Choose **Sign in** to use an account, or enter a guest name and choose **Join campus**. On a phone, tap **Feathers**, **Beak**, **Scarf** or **Gear** and rotate the preview with a drag. You can choose **Play solo** without signing in.

Returning players use their email and password. **Create account** and **Forgot password?** send an email code. The server verifies the session and assigns the account's username. A guest sharing that name receives a numbered name and stays in place. Signing in on another device moves the account to that device.

Everyone can fly while exploring, including guests and solo players. Flight is free. Use **Fly** or **F** to take off, the up arrow button or **E** to climb, and the down arrow button or **C** to descend. Choose **Land** or press **F** over open ground. The altitude limit is 28 meters. Flight is disabled during matches.

## Loading and recovery

The loading screen covers startup and campus joins until WebGL draws the first frame. Resizing keeps the previous image in place until the next render. If the graphics context is lost, the screen returns while the browser restores the scene. A **Reload game** button appears after 15 seconds or immediately when WebGL cannot start. If joining fails, you can try again or choose **Play solo** from the wardrobe.

Run `npm run test:loading` after building to check startup, the first multiplayer frame, a 320-pixel phone resize, WebGL loss and restoration, failed joins and offline fallback.

## Exploring campus and the Buffalo suburbs

Press **M** or tap the radar to see North Campus and the surrounding neighborhoods on one map. Tap a named landmark to travel. The **Fast travel** list lets you search all 27 destinations and five games. Try **UB** for campus stops or **games** for all five events. A single match centers the map so you can check the location before choosing it.

Drag to move the map. Pinch, scroll or use **+** and **−** to reveal more landmarks. Tap your location at the top to find your goose, or use the frame button to see the whole area again. On a keyboard, focus the map and use the arrow keys to pan and **Home** to zoom all the way out. You can also reach all 27 destinations on foot.

- **West** · Pass University Place, Maple Ridge and Anchor Bar on the way to North Bailey and Niagara Falls Boulevard. Explore The Boulevard, Trader Joe’s, Boulevard Mall and Wegmans, then head north to Liberty Square or Sweet Home High.
- **South** · Visit Walter Kunz Stadium, Northtown Center and Audubon Fields.
- **Northeast** · Swim in Muir Lake, follow Ellicott Creek or fly to Getzville Plaza.

Try the same route at ground level and in flight. Window trim and other residential details appear as you get close. Over a ten-minute cycle, sunlight warms toward evening and returns to daylight. Clouds drift, flocks pass overhead and the lake reflects the changing sky. Listen for tire noise as cars pass, crowd sounds near the stadium, water at the shoreline and stronger wind as you climb. **Pause → Sound** toggles game audio and nearby voices together.

## Campus Passport

Honk on the ground at the Student Union to get your first stamp. Open **Passport** or press **J** to see your level and use **Go** to visit the bonus stop. Honk again to collect the bonus. Two new stops on your first day unlock the Varsity visor. Tap a hat to preview it, then choose **Equip** once you’ve earned it.

| Activity | XP | When it counts |
| --- | ---: | --- |
| Stamp a landmark | 15 | Once at each of 27 stops. Land within 10 meters and honk outside a quest or game. |
| Stamp today’s stop | 30 | Once per Buffalo day, including return visits to a collected stop. |
| Complete a quest | 30 | Up to three quests a day. |
| Finish a game with at least one point | 30 | Once per game each day. Solo and head-to-head rounds count. |
| First XP of the day | 20 | Added automatically to the first qualifying activity. |

The featured stop changes at midnight in Buffalo. Collect its bonus to reveal tomorrow’s stop. A green check in the map list marks each stamp you have. Search for **stamps** to see the places you still need. Every seven active days earn 50 coins. Days can be weeks apart and XP never expires on a saved passport.

The Varsity visor unlocks at 50 XP, Wing chef at 180, Blizzard beanie at 450, Bison horns at 900 and Aurora crown at 1,800. Every 300 XP after the crown earns 50 more coins. These hats unlock through play and cost no coins.

## Daily quests and headwear

Open **Passport → Quests** to see five of fifteen missions. Finish up to three distinct quests per day. The board resets at midnight in Buffalo, including during daylight saving time. Follow the gold diamond on the radar or the full map. Land inside the marked circle for ground objectives. For aerial checkpoints, fly at least four meters high. Honk or poop when the objective calls for it.

You can use the map to reach the first stop. Fast travel after the first objective drops the job. Escape and heist jobs have a patrol drone. Move at least 12 meters every 16 seconds to shake it off. Timers keep running in menus. Retries are free.

Open **Passport → Shop** to try on the twelve hats for sale and five level rewards. Drag the preview to turn your goose. Coins are earned in play and have no monetary value. The shop and daily allowance are separate for each play mode.

- **Join campus** uses authoritative room movement, actions and time. Account stamps, XP, active days, coins and purchases follow the signed-in player across devices. Sign in before joining to save future progress. Guest progress stays separate. Guest wallets last for one Buffalo day on this browser. Clearing browser data, using another browser or switching accounts can reset the guest allowance. Active quests are temporary.
- **Play solo** stores progress locally when browser storage is available. Offline balances never transfer to multiplayer. Local testing without the database uses temporary room wallets.

## UB and Buffalo traditions

Tap **Games** or press **G** to open **Traditions**. Choose an event to travel to it, or tap a blue gamepad on the map. If you walk up to an event sign, tap **Play** or press **R** nearby. All five events use your goose’s usual controls. Run with **Shift** and honk with **Space**. On a phone, push the stick to its edge to sprint and tap **Honk**.

| Event | Location | How to score |
|---|---|---|
| Oozefest | Special Events Field | Honk to serve the volleyball. Run to the landing circle in the mud and honk as the ball drops. Return five shots solo or score three points in a duel. |
| Cardboard Regatta | Lake LaSalle | Steer your cardboard boat alongside the glowing buoy and honk to take its pennant. Collect all seven in order. |
| Wing Fest | Baird Point | Honk at the requested Mild, Hot or Inferno stand. Walk back to the serving counter to deliver the wings. Fill four orders. |
| Bills Kickoff | Broadview Stadium | Stand by your football. Honk when the moving marker enters the green zone between the posts. Make three field goals as the marker speeds up. |
| Homecoming Beat | Kunz Stadium | Step onto the lit drum pad and honk on beat four when the meter turns green. Hit seven notes. |

These are fan games inspired by local traditions. The locations and rules are designed for play.

Choose **Play solo** to practice, even offline. In a room, other players can see your solo round. Each location hosts one round at a time for up to a minute. For a head-to-head match, choose **Find opponent**. A player in the same room has 90 seconds to open **Games**, select your event and choose **Join opponent**. If time runs out, the higher score wins. Equal scores tie. Leaving the area or disconnecting ends a round.

To watch, tap **Watch** near an active event, choose **Live · Watch now** under **Games** or tap a red gamepad on the map. The sideline camera follows the action. You can honk from the sidelines without affecting the score. Tap **×** to return to your goose.

The map refreshes while open. Pink markers with white rims indicate other players. A number shows how many geese are grouped there. Tap a pink marker on the full map to read the names. The blue arrow marks your position.

## Nearby voice

Choose **Join campus** to hear nearby players automatically. Your microphone starts off every time. Tap **Mic off** to talk and grant microphone permission if your browser asks. Tap **Mic on** or press **V** to mute immediately and keep listening. If you deny microphone access, you can still hear other players.

The bars beside **Mic on** show how much sound your microphone picks up. A green mic and moving bars appear by each speaking goose’s name. If a nearby speaker is off camera, their name appears by the voice controls. Your own meter can't confirm whether someone else heard you.

Opening the map, pause menu, games directory, chat or player list mutes the microphone. Switching tabs or disconnecting stops voice. When you return, listening resumes with your mic off. To silence all game audio, including nearby voices, toggle **Sound** in the pause menu. Solo play and offline copies have no voice chat.

The server sends speech to listeners within 20 meters of your goose in the same room. Height counts toward that distance for voice, chat and honks. Your position on campus determines the range even in the spectator camera. Volume fades with distance. Buildings do not block sound. The four closest active speakers take priority. The **Players** menu lets you mute or block an individual. The game does not record audio or include it in reports. Other players can still record what they hear.

Microphone use requires HTTPS or localhost and browser support for Web Audio and AudioWorklet. The room relays 40 ms frames of 16 kHz mono audio over the multiplayer WebSocket. The server can read the audio. Active speech uses roughly 16 KB per second per speaker before network overhead. After building, run `npm run test:voice` to exercise the room rules and two Chromium clients with a synthetic microphone.

## Production and player counts

The portfolio serves the game at `/campus-goose/`. Vercel Fluid compute runs a Node.js WebSocket function at `/api/flock`. Each instance has an independent room. Vercel can start another room under load or during a deployment. Connections last up to 300 seconds and the game reconnects automatically. A new instance may put you back at the Student Union. The in-game player list counts visible players in your room, including you.

### Founder dashboard

In the signed-in account panel choose **View player activity**, or open `/campus-goose/stats.html`. The page fetches aggregate data through `GET /api/goose-stats`, using the founder's existing access cookie and the read-own-role policy. Sign in again if the cookie expires. The dashboard refreshes every minute and spans 30 Buffalo calendar days.

The production client records a page view, optional solo starts, activity tags and coarse source and input categories. Online starts are recorded by the WebSocket handler only after acceptance. Rejected joins don’t count. The game sends a heartbeat about every 25 seconds. Players count as live until disconnect or 65 seconds without a heartbeat. A measured browser is a proxy for a person. New tabs are separate visits. Reconnecting on the same page counts once. Returning browsers played on more than one day. The dashboard also shows next-day and day-seven returns among eligible first observations.

A visit without play after two minutes counts as a bounce. A later start updates the visit. An early exit is a closed play session shorter than 30 seconds. The duration estimate uses the first and last signals. Sessions with multiple starts on one page can include idle time. Activity counts are distinct page visits, so a repeat attempt in the same tab doesn't inflate popularity. The dashboard counts the five tradition games separately from retired events, so older plays do not inflate the new totals. Acquisition and retention are observational. Local storage resets, blockers, privacy settings, different devices and incomplete signals affect the estimates.

No name, chat content, audio, email, full referrer URL or position enters the new statistics table. The browser generates a random identifier that rotates after 30 days. The server stores hashes and short labels. The database prunes old rows on the next activity insert after 31 days. Global Privacy Control and Do Not Track disable measurement. The gameplay wallet is separate from analytics.

### Server setup for the next release

Apply `deployment/progress.sql` to the intended Supabase project after the account and role migrations. It creates the wallet, activity and cleanup tables, with direct access denied to ordinary users. The `goose-storage` Supabase Edge Function accepts signed wallet reads, conditional saves, activity records and report pages. Deploy `deployment/goose-storage/index.ts` with its sibling handler and platform JWT verification disabled. The function verifies a P-256 signature over each request, with a 45-second expiry. Only the public verification key (base64 SPKI) belongs in the entrypoint. Its paired private key (base64 PKCS8) belongs in the sensitive Vercel production variable `GOOSE_STORAGE_SIGNING_KEY` alongside the existing `GOOSE_SUPABASE_URL` and `GOOSE_SUPABASE_PUBLISHABLE_KEY`. Keep Supabase admin credentials inside the Edge runtime. Never put secrets into client files, Git or Vite environment variables. The server uses conditional revision updates to prevent concurrent spends. A storage failure lets people explore while disabling online rewards until they rejoin. Metrics start after deployment and cannot recover historical joins. Production metrics require Vercel's `VERCEL_ENV=production`. Use isolated database credentials when testing outside production.

### Existing counters

In the portfolio project, open **Observability → Vercel Functions** and select `/api/goose-player`. Successful POSTs (HTTP 204) estimate daily players. The first successful online or solo start per browser each UTC day sends one empty request. Opening the wardrobe alone, rejected joins and automatic reconnects do not trigger the count. Only the date is stored for counting, with no tracking ID. Multiple devices, disabled storage, blocked requests or cleared browser data can affect the estimate. Adding daily totals gives player-days. The metric cannot identify returning people across days.

The production client also includes Vercel Web Analytics for page visitors. Enable Web Analytics for the portfolio project and redeploy if prompted. Filter Pages to `/campus-goose/`. Visitors include people who leave before playing. Neither count sends game names, messages, positions or outfits. Offline builds and preview hosts skip both measurements.

To build the deployable files, run `npm ci`, then `npm run release` from this folder. The resulting `release/` contains the static game, the account, player count, founder dashboard and multiplayer functions and their dependencies under `lib/`. Run `node deployment/export.mjs /path/to/portfolio` after building to copy just those files into the portfolio checkout. The portfolio contains the account migrations and provider configuration notes in its docs folder. Update the source in this folder and regenerate the assets before updating the portfolio. The portfolio pins `ws` and configures Fluid compute and the socket timeout in `vercel.json`.

## Play on one computer

Open **Campus-Goose-Playtest.html** in a desktop browser with WebGL 2 enabled. If you downloaded a ZIP, extract it first. Choose a name and outfit and press **Join campus**. Click **+ Add player** to create a second goose. Click either view to give it keyboard control. To test spectating, start a solo game on one side. On the other side, open **Games** and choose the live round.

This version runs entirely on your device. It needs no server or sign-in. Other computers cannot join, and reporting is unavailable. Reloading ends the room. To rebuild the file after installing dependencies, run `npm run portable`. Run `npm run test:portable` to test the generated page with the browser offline.

Run `npm run test:arcade` after building to check guest matchmaking, scoring, spectating, mobile taps and the map in two Chromium sessions. The crowd test also checks map clusters as geese travel.

## Run the game locally

Use Node.js 22.12 or newer. From the folder containing this README, run the following commands.

```sh
npm ci
npm run dev
```

Open the printed local URL in two separate tabs. Enter different names, pick outfits and press **Join campus**. Both geese appear at the Student Union. Drag the model or use the arrows to see the outfit from different angles. The dice randomizes the outfit and leaves the name alone. **Play solo** works without joining a room. If a tab pauses when it goes into the background, press Esc to resume.

- **Poop** with P or tap Poop next to Honk. On the ground your goose squats and leaves a dropping behind it. In flight it falls from the tail, carrying forward speed. A longer fall makes a wider splat. Roofs, awnings and walls can catch it, and water makes a splash. Drag the camera down to watch it land. The cooldown lasts four seconds. Droppings on land disappear 30 seconds after release or when their owner leaves. They never block a path.
- **Nearby chat** opens with Enter or the Chat button. Press Enter or tap the send icon to speak. Other players within 20 meters at send time see a bubble above the goose and a message in the chat panel. Distance includes altitude. Buildings do not block chat. Names use up to 16 characters and messages up to 140.
- **Players** shows the other guests and their distance. Mute silences their voice and hides their messages, honks and droppings. Block hides both players from each other, including their positions. The same panel can undo both actions. Report opens a reason selector and requires confirmation before saving anything.
- **Change outfits** with **Pause → Change outfit**. Save to show other players the new outfit without leaving your spot. Cancel restores your old outfit. **Leave campus** returns to the start screen. The guest name and outfit are stored in this browser.
- **Quick test** Send a message at the Student Union, then open the map and travel to Ellicott. A goose at the Student Union should no longer receive chat or honks. Travel to the same landmark on both clients to meet again.

![Two players talking at the Student Union](Playtest.jpg)

## How the room works

Vite attaches a Node.js WebSocket server at `/api/flock` in both development and preview mode. To test the bundled version run `npm run build` followed by `npm run preview`. The browser derives the socket URL from its own origin. A private reverse proxy must forward WebSocket upgrades and the Host header. If it rewrites Host, set `PLAYTEST_ORIGIN` to the exact browser origin and allow the preview hostname in Vite.

Players move immediately on their own screen. The server checks map bounds, movement speed, named travel destinations and room membership. It batches changes 15 times a second. Other browsers smoothly interpolate position and heading and animate swimming from the shared shoreline geometry. Pink dots on the map mark other players. The server restricts both chat and honks by distance, mute and block settings. It places droppings using each goose’s last accepted position and heading, enforces the cooldown and includes unexpired droppings for late arrivals.

**Privacy and limits.** A random tab key supports reconnecting for up to ten minutes on the same running instance. Guest identities are temporary. A new browser session can bypass a guest block. The server rate-limits messages and keeps the latest 30 received messages per player in memory for reporting. Confirming a report saves the chosen reason, pseudonymous IDs, the reported name and up to five messages from that player delivered to the reporter in the preceding 90 seconds. Production sends confirmed reports to private Vercel function logs under `goose_report`, subject to the project’s log retention. Local development writes them to a private temporary directory printed by the server. There is no automated moderation service.

The game checks detailed building collisions on the client. A static HTML host alone cannot run the networked room.

## Verification

Run `npm run test:all` to build and test. After building, `npm run test:passport` checks mobile stamping, bonus travel, reward previews, equipping and a return visit after a missed day. `npm run test:quests` plays a quest and buys an item in a real browser. After export, `node test/stats.mjs` checks the founder-only API with simulated requests. Run `npm run test:identity` after a build to check the sign-in, wardrobe, flight and session transitions in two local browsers. This uses a simulated account on loopback and sends no email. The browser tests expect Chromium at `/usr/bin/chromium`. The offline test opens a second player, exchanges nearby chat and checks that both views work without network requests. The room suite uses 50 WebSocket clients and checks admission, movement, rate limits, distance, blocking and reports. Run `npm run test:crowd` after building for a full room with a rendered browser and 49 moving guests. It checks chat, name placement and the mobile layout. The multiplayer browser suite uses two independent Chromium contexts with desktop and mobile controls. The campus tests check all 1,350 landmark arrival slots, the original walking routes, quest checkpoints and structures.

## Offline single-player game

Open **Campus-Goose.html** in a WebGL 2 browser to play offline. This file opens directly on campus with the default goose. It includes the map, quests, shop, all five solo events, fonts and synthesized sounds. For the wardrobe or a second player on the same device, use **Campus-Goose-Playtest.html**. Hardware acceleration is recommended.

Use WASD to walk, Shift to run, and drag or press the left and right arrows to look around. Space honks and P poops. M opens a searchable map with 27 destinations. G opens the five tradition games. Esc pauses. On a touchscreen, move the virtual stick and swipe to look. Walk into the water to swim. Press J to open your passport, find quests and browse the shop.

## Scale and sources

The game uses a local plane centered at 43° N, 78.785° W. One unit represents about one meter. East is +X and south is +Z. Each degree of longitude converts to 81,540 meters and each degree of latitude to 111,090 meters. The playable area spans 5,100 m east to west by 3,650 m north to south, about 18.62 square kilometers. The [movement limits](src/spots.js) run from −3,260 to 1,840 on X and −1,670 to 1,980 on Z. The dashed border on the overview marks the movement limits.

- [UB Facilities North Campus map](https://www.buffalo.edu/content/dam/www/administrative-services/facilities/Campus-Maps/North%20Campus%20Map.pdf) provided the campus layout reference.
- [OpenStreetMap North Campus](https://www.openstreetmap.org/#map=16/43.0029/-78.7869) supplied building outlines, lake rings, paths, parking areas, roads, bridges, trees and campus furniture. © OpenStreetMap contributors. The adapted database [src/north.json](src/north.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [attribution and license](https://www.openstreetmap.org/copyright).
- To regenerate the map from current data, save the [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=-78.795,42.997,-78.775,43.012) as north.osm. With Shapely 2.1 installed, run `python tools/prepare.py north.osm`. The script converts coordinates, simplifies outlines, buffers paths and roads, and fills pedestrian plazas and path gaps. The game also adds decorative pavement and points of interest.

The model includes six Ellicott quadrangles, the Evans courtyard, raised links at Governors, and the covered walks along Baldy and Lockwood. Capen Hall and Norton Hall share a continuous exterior, collision boundary and map outline. One World Café is inside Capen. The clock and glazed wall face the plaza.

### Amherst and Tonawanda data

The [inner map](src/amherst.json), [outer map](src/district.json), [inner roof profiles](src/amherst-roofs.json), [outer roof profiles](src/district-roofs.json) and [commercial and roadside features](src/boulevard.json) use data © OpenStreetMap contributors under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Roof and tree estimates use the [2019 USGS 3DEP New York Three County survey](https://usgs-lidar-public.s3.amazonaws.com/NY_3County_2019/ept.json).

| Map layer outside North Campus | Inner area | Outer area |
|---|---:|---:|
| Building footprints | 877 | 1,482 |
| Initial LiDAR height estimates | 552 | 1,031 |
| Fitted pitched roofs | 592 | 1,024 |
| Refined flat roofs | 128 | 202 |
| Buildings split into roof levels | 18 | 0 |
| Roofs with modeled equipment | 47 | 115 |
| Tree clusters | 8,111 | 11,547 |

The initial pass estimates a dominant roof height above nearby ground. A higher-density pass supersedes those estimates where possible, so the rows overlap. It estimates eaves and peaks, builds hips, valleys and ridges from the footprint, and places rooftop equipment at clusters of elevated returns. The Northtown rink has a fitted ridge profile. Other buildings use mapped floor counts or estimates by building type. Each tree cluster can span several trunks.

The game uses mapped shop locations and nearby parking areas to choose storefront walls. Signs, windows, finishes and shop layouts are interpretations. A business label does not establish an entrance. The survey predates recent construction, and level ground simplifies highway interchanges and bridge crossings.

### Regenerating the wider map

The game ships processed data. To rebuild it, start with the matching `src/north.json` and save all eleven OpenStreetMap XML extracts below in one directory. The four compass files cover the inner area. The expanded pass also reads the seven west, south and east files.

| File | OSM bounding box |
|---|---|
| northwest.osm | [−78.808, 43.000 to −78.785, 43.016](https://api.openstreetmap.org/api/0.6/map?bbox=-78.808,43.000,-78.785,43.016) |
| northeast.osm | [−78.785, 43.000 to −78.766, 43.016](https://api.openstreetmap.org/api/0.6/map?bbox=-78.785,43.000,-78.766,43.016) |
| southwest.osm | [−78.808, 42.984 to −78.785, 43.000](https://api.openstreetmap.org/api/0.6/map?bbox=-78.808,42.984,-78.785,43.000) |
| southeast.osm | [−78.785, 42.984 to −78.766, 43.000](https://api.openstreetmap.org/api/0.6/map?bbox=-78.785,42.984,-78.766,43.000) |
| w1.osm | [−78.826, 42.991 to −78.807, 43.004](https://api.openstreetmap.org/api/0.6/map?bbox=-78.826,42.991,-78.807,43.004) |
| w2.osm | [−78.826, 43.003 to −78.807, 43.016](https://api.openstreetmap.org/api/0.6/map?bbox=-78.826,43.003,-78.807,43.016) |
| w3.osm | [−78.826, 42.981 to −78.807, 42.992](https://api.openstreetmap.org/api/0.6/map?bbox=-78.826,42.981,-78.807,42.992) |
| s1.osm | [−78.808, 42.981 to −78.785, 42.988](https://api.openstreetmap.org/api/0.6/map?bbox=-78.808,42.981,-78.785,42.988) |
| s2.osm | [−78.785, 42.981 to −78.761, 42.988](https://api.openstreetmap.org/api/0.6/map?bbox=-78.785,42.981,-78.761,42.988) |
| e1.osm | [−78.767, 42.987 to −78.761, 43.001](https://api.openstreetmap.org/api/0.6/map?bbox=-78.767,42.987,-78.761,43.001) |
| e2.osm | [−78.767, 43.000 to −78.761, 43.016](https://api.openstreetmap.org/api/0.6/map?bbox=-78.767,43.000,-78.761,43.016) |

Install NumPy, SciPy, Shapely 2.1 or newer, `laspy[lazrs]` and `py_straight_skeleton==0.1.0`. Run the commands below from the game directory, replacing `/path/to/extracts` with the XML directory. The first run downloads USGS tiles to a shared cache. If the footprints or survey change, use a fresh cache or clear the affected intermediate `amherst-roofs.npz` and `district-roofs.npz` files before refitting the roofs.

```sh
python3 tools/amherst.py /path/to/extracts /tmp/ub-lidar
python3 tools/amherst_roofs.py /tmp/ub-lidar
python3 tools/amherst.py /path/to/extracts /tmp/ub-lidar --expand
python3 tools/amherst_roofs.py /tmp/ub-lidar --expand
python3 tools/streetscape.py /path/to/extracts --expand
python3 tools/district.py /path/to/extracts
python3 tools/traffic.py /path/to/extracts
```

Current extracts can change building outlines, road IDs and route relations. Recheck wall indices, creek banks, traffic paths and stop positions before using refreshed data. Run `npm run build`, `node geometry.mjs`, `npm run test:area` and `npm run test:room` to check the result.

### Moving traffic

Coaches and cars circulate on seven loops. Watch the Shuttle at Student Union or follow the Red Line under Ellicott. Flint, Maplemere and Audubon cover the inner area. The Boulevard and Ridge Lea loops serve the western shopping district along Niagara Falls Boulevard, North Bailey Avenue, Maple Road and Ridge Lea Road. Buses pause at stops. Drivers yield to geese on the road and resume when the lane is clear. Geese can fly over vehicles.

One simulation runs per multiplayer room. Only nearby vehicle positions are sent to each player. Solo play runs the same simulation locally. Routes follow mapped streets, with the Red Line based on [OSM relation 17641274](https://www.openstreetmap.org/relation/17641274). The other loops, fleet sizes, signal timing and schedules are illustrative. There is no live transit feed.

The [driving paths](shared/lanes.js) and [Ellicott passage](src/passage.json) are © OpenStreetMap contributors, available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

### Streets and landmarks

The [streetscape data](src/streetscape.json) is © OpenStreetMap contributors, available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It includes marked crossings, flagged bus shelters, bike parking, flagpoles, the running track rings and the Agrusa Hall construction boundary. The construction site is clipped to leave room at Lee Loop. The generator derives curbs and 26,516 parking spaces from mapped surfaces and aisles. Lane counts and centerlines guide the stripes on divided roads. Stall spacing, occupancy, temporary screening, building materials, buses, bikes, signs and plantings are illustrative. Cars in marked parking bays stay parked.

The buffalo and UB hedge sit on a raised bed inside the circular path south of the Center for the Arts. The stadium's south terraces follow the five segments of the mapped stand. Their individual heights, the eight running lanes and the field markings are approximations. The rest of the walking surface remains level. Transparent labels and the overhead map do not add building entrances.

### Roof heights from LiDAR

On North Campus, the [USGS 3DEP New York Three County 2019 point cloud](https://usgs-lidar-public.s3.amazonaws.com/NY_3County_2019/ept.json) provides estimates for nine main roofs. The [measurements in meters](src/roof-heights.json) drive the wall heights and collision geometry for Alfiero, Baird, Bell, Bonner, Furnas, Jarvis, Ketter, Slee and Talbert. A roof measurement is the median elevation within a two-meter inset of its footprint minus the median ground elevation within ten meters outside. The script checks sample counts and requires a majority of returns near a common roof level.

To reproduce the estimates, install `numpy`, `laspy[lazrs]` and `shapely>=2`, then run `python3 tools/roof_heights.py /tmp/ub-lidar`. The first run downloads the selected tiles. The game ships only the resulting heights. The survey predates recent construction. Complex roof setbacks, materials, windows and entrances still require independent references.

A second pass uses [35 measurements across 17 buildings](src/roof-profiles.json), including the raised core between Cooke and Hochstetter. Run `python3 tools/roof_profiles.py /tmp/ub-lidar` with the same dependencies and cache. Each measurement takes the median of a hand-selected roof patch relative to ground returns on the same part of campus. The script rejects sparse or inconsistent samples. The Union roof follows the curved façade with a swept cross section. Terraces at Capen and the stage volumes at the Center for the Arts use distinct elevations. Roof edges, vents, roof pitches and setbacks are modeled interpretations of the samples. The survey does not establish the current appearance of every building.

Run `node geometry.mjs` to compare rendered roof heights with collision boundaries, check the transit and stadium geometry, and verify walking routes and arrival points after a map change.

## Exterior doors

Only the three locations below have modeled exterior doors. Each location is tied to a particular wall visible in an exterior photograph. The width and number of panels are approximate. The game omits entrances on unconfirmed walls. Map points and building names do not generate doors.

| Building | Location | Photo |
| --- | --- | --- |
| Student Union | Under the Lee Road skybridge on the curved façade | [Architectural Resources](https://www.archres.com/wp-content/uploads/2025/12/AR_SU-11N2-1503x700.webp) |
| Center for the Arts | South side between the white columns | [UB College of Arts and Sciences](https://arts-sciences.buffalo.edu/content/arts-sciences/art/research/_jcr_content/par/image_2136259322.img.680.auto.jpg/1640280954601.jpg) |
| Broadview Arena | West side under the blue marquee | [UB Athletics](https://images.sidearmdev.com/resize?url=https%3A%2F%2Fdxbhsrqyrr690.cloudfront.net%2Fsidearm.nextgen.sites%2Fubbulls.com%2Fimages%2F2022%2F1%2F20%2FALUMNI_ARENA_ENTRANCE_20211004_0055_web.jpg&height=300&type=webp) |

The architecture is a stylized reconstruction. Floor counts come from map data when available. Heights, tower setbacks, exterior details, materials, door dimensions, path widths, trees and furniture are approximate. The data uses separate two-dimensional outlines for the stepped Ellicott towers, estimated from the aerial views. Terrain is mostly flat. Buildings are exterior models. Distant buildings use simpler facades until you approach. Construction changes may not be reflected. This game is not a navigation aid.

## Selected visual references

These photographs informed the original geometry and material designs. They are not embedded in the game.

- [Student Union and Commons from the lake](https://www.buffalo.edu/content/shared/www/eub/visiting-ub/hero-slidedeck/place-1/_jcr_content/module.img.1920.612.jpg/1713555923821.jpg)
- [Aerial view of Lake LaSalle](https://photos.smugmug.com/Years/2018/180316-North-Campus-Baird-Point-Blue-Hour/i-K6LPfwf/1/Kkjrs8BGj7SDBbBHptQX9hsghPPgkswN7mFNrVwxG/L/DJI_0180-Pano-L.jpg)
- [Baird Point](https://stepoutbuffalo.com/wp-content/uploads/2015/04/University-of-Buffalo-Baird-Point-1024x1024.jpg)
- [Davis Hall](https://upload.wikimedia.org/wikipedia/commons/8/84/Barbara_and_Jack_Davis_Hall.jpg?utm_source=en.wikipedia.org&utm_campaign=index&utm_content=original)
- [Clemens Hall](https://www.buffalo.edu/content/dam/www/facilities/Buildingphotos/clemens/clemens-2DSCF4789.jpg)
- [Knox Lecture Hall](https://hhlarchitects.com/wp-content/uploads/suny-university-at-buffalo-knox-lecture-hall-1-2048x1536.jpg)
- [Baldy Hall](https://www.buffalo.edu/content/dam/www/facilities/Buildingphotos/baldy/3X5A4823.jpg)
- [Capen Hall](https://photos.smugmug.com/Years/2023/230343-Campus-Views-Drone-Aerial-North-Campus/i-4XHh7Gx/0/33fe5b8b/XL/PANO_0001-Pano.1-XL.jpg)
- [Furnas Hall](https://www.buffalo.edu/content/dam/www/facilities/Buildingphotos/furnas/1524579163465.png)
- [UB buffalo and topiary opposite the Center for the Arts](https://bnmc.org/wp-content/uploads/2022/01/university-at-buffalo-938x625.jpg)
- [Arena](https://ubbulls.com/common/controls/image_handler.aspx?thumb_id=0&image_path=/images/2019/6/28/alumniarena.jpg)
- [Ellicott Complex from above](https://adflegal.org/wp-content/uploads/2025/10/university-at-buffalo-aerial-shot-1.jpg)
- [Ellicott entrance](https://ed.buffalo.edu/content/shared/university/news/ub-reporter-articles/stories/2023/03/ellicott-front-door/_jcr_content/teaser.img.512.auto.jpg/1680030581772.jpg)
- [Baldy colonnade](https://upload.wikimedia.org/wikipedia/commons/c/cc/Baldy_Hall_colonnade%2C_University_at_Buffalo_North_Campus%2C_Amherst%2C_New_York_-_20221016.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original)
- [Bell Hall](https://upload.wikimedia.org/wikipedia/commons/b/bc/UB_NORTH_CAMPUS_BELL_HALL.jpg?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=original)
- [Greiner Hall](https://www.stantec.com/content/dam/stantec/images/projects/0118/suny-buffalo-greiner-hall.jpg)
- [South Lake Village](https://www.buffalo.edu/content/www/campusliving/find-your-home/where-can-i-live/apartments/south-lake-village-apartments/jcr%3Acontent/image.img.449.262.jpg/1761162725025.jpg)
- [One World Café](https://media.bizj.us/view/img/12545366/oneworld2*1200xx1702-1702-424-0.jpg)
- [Alfiero Center](https://management.buffalo.edu/content/mgt/career-resource-center/employers/visitor-information/jcr:content/root/maincontent/par/image.img.500.auto.jpg/1428413538958.jpg)
- [O’Brian Hall](https://www.law.buffalo.edu/content/law/beyond/clinics/jcr:content/root/maincontent/par/image_1385938316.img.500.auto.png/1786649690979.png)

## Development

Use Node.js 22.12 or newer. Install with `npm ci`, run `npm run dev` for development, and `npm run build` to generate both the static site in dist and the standalone HTML. Run `npm test` with Chromium at /usr/bin/chromium after building. To inspect individual destinations, `node check.mjs 0 1 2` captures views of Student Union, Baird Point and the Center for the Arts under /tmp.

Run `node geometry.mjs` for the geometry and access checks alone. This test checks the five play areas, regatta buoys and all multiplayer arrival positions. It checks the location and orientation of each photographed entrance, checks the shared Capen–Norton perimeter and plaza, compares triangulated cap areas and wall orientation with each footprint, casts rays up through elevated links after batching, checks clearance under arcades, and tests connectivity from the Student Union to all travel stops, quest checkpoints and games on a half-meter grid. It checks model integrity and route access. It cannot establish that a building looks exactly like its real counterpart.

Three.js and Vercel Analytics are MIT licensed. Fredoka and Nunito are provided under the SIL Open Font License. Notices are embedded in the standalone build.
