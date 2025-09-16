# Firebase Todo List

A simple Todo List web app using Firebase Authentication (Google) and Cloud Firestore with per-user access rules. Built with vanilla JS and Materialize CSS.

## Features
- Google Sign-In / Sign-Out
- Add, edit, delete tasks
- Real-time updates via Firestore `onSnapshot`
- Per-user data isolation (each user only sees their own todos)
- Basic validation, loading indicator, and toasts for feedback

## Prerequisites
- Node.js and npm installed
- Firebase project created in the Firebase console
- Firebase CLI installed
  - Install: `npm i -g firebase-tools`
  - Login: `firebase login`

## Configure Firebase
1. In the Firebase console, enable:
   - Authentication > Sign-in method > Google
   - Firestore Database > Create database (in production or test)
2. Ensure your app domain is in Authentication > Settings > Authorized domains (for local dev, `localhost` is fine).
3. Update the Firebase config in `src/index.js` if you are using your own project.

## Firestore Security Rules
This project includes Firestore rules enforcing per-user access:
- File: `firestore.rules`
- Referenced in `firebase.json` under `firestore.rules`

Deploy rules:
```
firebase deploy --only firestore:rules
```

## Run locally
This is a static site. You can open `src/index.html` directly, or use a simple static server for better local testing.

Option A: NPM scripts (recommended)

```
npm install
npm run start    # serves ./src at http://localhost:5500
```

Option B: VS Code Live Server or similar.

Option B: `http-server` (or any static server):
```
npm i -g http-server
http-server ./src -p 5500 -c-1
```
Open http://localhost:5500

## Using the app
1. Click "Sign In" and choose your Google account.
2. Add tasks. They are stored with your `ownerId` and visible only to you.
3. Click the edit icon to modify a task (modal pre-fills current title).
4. Click the delete icon to remove a task (confirmation shown).

## Notes
- If Firestore prompts for an index when filtering by `ownerId` and ordering by `createdAt`, follow the console link to create it.
- Realtime Database rules (`database.rules.json`) exist but this app uses Firestore.
- API keys for Firebase web apps are not secrets, but restrict your project by domain and rules for safety.

## Deploy (optional)
You can deploy static hosting (if you initialize Firebase Hosting):
```
firebase init hosting
firebase deploy --only hosting,firestore:rules
```

Or via npm scripts (after `firebase init hosting` has created your site):
```
npm run deploy         # deploy hosting + firestore rules
npm run deploy:hosting # deploy hosting only
npm run deploy:rules   # deploy firestore rules only