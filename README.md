# Touchline Manager

An independent football management game for the browser. Manage a club, develop players, negotiate transfers and play through domestic and continental seasons.

[Play Touchline Manager](https://superdudep060.github.io/touchline-manager-sim/)

## Getting started

1. Open the game and sign in with Google.
2. Enter your manager name and select a club to begin a career.
3. Review your squad, tactics and inbox, then use the calendar to advance toward the next event or match.
4. Use the save controls to save locally or to the cloud. You can load a cloud save on another device using the same account.

The game uses browser storage for local careers and Firebase for Google sign-in and cloud saves. An internet connection is required for sign-in and cloud features. Cloud saves offer three slots. Export or import a career file from Save & settings to keep a separate copy.

## What you can manage

### Squad and tactics

- Browse real club squads across ten first divisions, with player profiles, estimated overall and potential ratings, attributes, traits and playstyles.
- Set formations, select your starting eleven, assign roles and instructions, choose set-piece takers and review opposition analysis.
- Manage morale, captaincy, relationships, promises and player concerns.
- Set individual development plans, including position training and plans with attribute trade-offs.

### Matches and competitions

- Play matches with a clock, commentary, substitutions, tactical changes and team talks. Use instant results when you want to move faster.
- Follow league tables, schedules, domestic cups and season awards. The Data Hub includes match statistics and shot maps when match events are available.
- Play through a 36-club Champions League simulation. Its global field draws from all ten leagues, with places recalculated using squad strength, club prestige and European honours. Europa League and Conference League draw from the European leagues.
- Follow MLS conference standings and playoffs. Domestic formats and qualification rules are simplified game models.

### Recruitment and development

- Negotiate transfer fees and wages separately, make loan offers, list players, and respond to bids and competing interest.
- Hire scouts, send them on missions and review reports. The academy receives nine generated prospects per intake.
- Move eligible players between the academy, reserves and first team. Backroom staff and facilities influence development and recovery.

### Club management

- Manage budgets, wages, sponsorships, loans, facilities and stadium projects in Finances.
- Review the club vision, board objectives, staff, medical reports, manager reputation and job opportunities.
- Advance the calendar through decisions, injuries, negotiations and other events. Daily actions have different costs against the action limit.

## Database and ratings

The database covers 200 clubs across the first divisions of England, Spain, Italy, Germany, France, Portugal, the Netherlands, Saudi Arabia, the United States and Brazil. The squad snapshot contains 5,946 FotMob-listed player entries from 28 December 2026.

Player identities, listed positions and available season statistics come from FotMob. In-game attributes, potential, traits, tactical descriptions and generated academy players are game estimates or fictional content. Some market values retain Transfermarkt references. Other values use FotMob estimates or the game’s valuation model. Values and club prestige can change during a career.

The game uses its own global Champions League qualification model, including non-European clubs. It does not reproduce UEFA’s actual eligibility rules. Lower divisions and all real registration rules are outside the current scope.

## Running locally

The game is a static site built with HTML, CSS and JavaScript. Open `index.html` through a local web server. No build step is required. Google sign-in and cloud saves depend on the configured Firebase project and an authorized hosting domain.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page entry point |
| `game.js` | Game screens, matches, tactics and transfers |
| `world.js` | Leagues, competitions, club finances and world simulation |
| `career.js` | Career progression, morale, relationships and awards |
| `development.js` | Training plans and player development |
| `data.js`, `real-teams.js` | Club and player data |
| `store.js`, `cloud.js` | Local storage, sign-in and cloud saves |
| `style.css`, `assets/` | Interface styles, club logos and flags |

## Sources

- [FotMob](https://www.fotmob.com/) for squad and season data
- [Transfermarkt](https://www.transfermarkt.com/) for referenced market values
- [UEFA club rankings](https://www.uefa.com/nationalassociations/uefarankings/club/) for historical ranking context

Touchline Manager is an unofficial fan project. Club names and marks belong to their respective owners.

## Files

| File | Contents |
|---|---|
| `index.html`, `style.css` | Page and styling |
| `cloud.js`, `store.js` | Sign-in, cloud saves, on-device saves and script loading |
| `data.js`, `real-teams.js`, `youth-data.js` | Clubs and players |
| `career.js`, `development.js`, `world.js` | Career events, training and roles, competitions |
| `market.js` | Transfers |
| `youth.js` | Academy, scouting, youth competitions and reserve leagues |
| `match.js` | Touchline shouts, player instructions and opposition changes |
| `game.js` | Screens, match engine and game flow (loads last) |
