# Firebase account setup

Touchline Manager uses Firebase Authentication with the Email/Password provider and saves each career at `users/{uid}/saves/career` in Cloud Firestore. The rules in `firestore.rules` restrict each signed-in account to its own saves.

1. Create a Firebase project in Firebase Console and add a Web app.
2. Enable Authentication → Email/Password, then create a Cloud Firestore database.
3. Copy the web app's `apiKey`, `authDomain`, `projectId` and `appId` into `firebase-config.js`.
4. Publish the app, then deploy `firestore.rules` to the same Firebase project. Never use open test rules in production.

The browser SDK configuration is public; do not put a service-account JSON file or private key in this repository. Without a configured project, the game keeps using its local browser save and account sign-in remains unavailable. Firebase libraries are loaded from Google's official CDN at version 13.5.1.
