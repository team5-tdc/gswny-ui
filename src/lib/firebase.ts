import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.projectId) {
  throw new Error(
    "Missing Firebase config. Copy .env.example to .env.local and fill in your project's values " +
    "(or set VITE_USE_FIREBASE_EMULATOR=true to run against the local emulator)."
  );
}

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// A module-level flag guards against re-connecting to the emulator on Vite's
// HMR re-imports of this module, which would otherwise throw.
let emulatorConnected = false;
if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === "true" && !emulatorConnected) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  emulatorConnected = true;
}
