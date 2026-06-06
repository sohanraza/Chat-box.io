import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: (import.meta as any).env.VITE_FIREBASE_API_KEY || "AIzaSyC8dQ5GfUvxcyqyqWYBvjWyYY9DDm_taiI",
  authDomain: (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN || "chat-box-84270.firebaseapp.com",
  projectId: (import.meta as any).env.VITE_FIREBASE_PROJECT_ID || "chat-box-84270",
  storageBucket: (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET || "chat-box-84270.firebasestorage.app",
  messagingSenderId: (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID || "802148371988",
  appId: (import.meta as any).env.VITE_FIREBASE_APP_ID || "1:802148371988:web:3bd6495c6b4af7c0842101"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
