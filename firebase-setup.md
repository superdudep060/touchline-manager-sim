# Firebase account setup

Touchline Manager uses Firebase Authentication with the Email/Password provider and saves each career at `users/{uid}/saves/career` in Cloud Firestore. The rules in `firestore.rules` restrict each signed-in account to its own saves.

The `touchline-manager-sim` project is connected to the game. Its `Touchline Manager Web` app is registered, Email/Password sign-in is enabled, and the Cloud Firestore database is in `asia-south1` on the Spark plan. Owner-only rules are deployed from `firestore.rules`.

To repeat or repair the setup, make a Web app in Firebase Console, enable Authentication → Email/Password, create Firestore in production mode, place the public app settings in `firebase-config.js`, and deploy `firestore.rules`. Never use open test rules in production.

The browser SDK configuration is public; do not put a service-account JSON file or private key in this repository. Firebase libraries are loaded from Google's official CDN at version 13.5.1. Careers continue to save in the browser as well as the account's Firestore document.
