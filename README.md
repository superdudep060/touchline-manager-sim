# Touchline Manager · v3.0

An independent, playable football management prototype. Choose one of 20 clubs, select a starting eleven and player roles, set tactical instructions, manage the dressing room, and play recurring seasons in a cross-league exhibition competition.

## Play

Open index.html in a modern browser or visit the GitHub Pages deployment. No installation or build step is required. Careers save to browser storage. Export and import a JSON save from Save & settings.

## Features

- Club identities and player profiles with overall, potential, individual attributes, playstyles and traits
- Formation and starting-eleven selection
- Automatic first and second-half match simulation, with pre-match, half-time and post-match talks
- A dated season calendar, weekly fixtures, league standings and seasonal rollover
- Team of the Week, Player of the Month, Ballon d’Or and awards for each playing position
- Player conversations, playing-time promises, holidays, morale and contract ultimatums
- Summer and winter transfer windows, club negotiation profiles and competing offers
- Transfer market, budgets and player movement
- Individual training plans, position retraining, fitness recovery and attribute trade-offs
- Local career saves and portable exports
- Manager accounts with email sign-in, password reset and private Firestore career sync (requires the Firebase project setup below)
- Personality-driven player press conferences, club events and expanded AI transfer activity
- AI team shapes, tactical responses and match substitutions
- Six grouped attribute panels and a mobile-friendly navigation bar
- Visible day-by-day progression to the next calendar event, with daily actions consuming the action budget

## Data and scope

The selection retains the original nine clubs and adds the next eleven unrepresented clubs in the five-season UEFA club ranking dated 17 December 2026. The exhibition league is fictional and crosses national leagues.

Squad information and available season indicators come from FotMob team pages. Existing profiles retain their earlier scouting estimates. Attributes, potential, tactical descriptions, fees and transfer budgets are game estimates. Some squad entries may be out of date. The prototype does not reproduce the full feature set or match engine of Football Manager.

Sources

- https://www.uefa.com/nationalassociations/uefarankings/club/
- https://www.euro-table.com/en/clubs/
- https://www.fotmob.com/

The individual FotMob source links are included in data.js. Club names are used for identification. This is an unofficial fan prototype.

## Account setup

Firebase Console access was unavailable during this release, so account syncing ships prepared but disabled until the owner connects a Firebase project. Follow [firebase-setup.md](firebase-setup.md), put the project's public Web app settings in `firebase-config.js`, and deploy [firestore.rules](firestore.rules). The rules let each signed-in user access only their own career document. Until then, careers continue to save locally in the browser.
