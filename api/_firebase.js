import { getApp, getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'platinum-dock-r4cnq',
  appId: '1:226849218095:web:84012c92bbdc4a442df0da',
  apiKey: 'AIzaSyDLFr7tlmnG-r4gtsnd0DmJ3P8BSvYGwBA',
  authDomain: 'platinum-dock-r4cnq.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-234d3eea-b0f5-4ab2-b539-95fad5dd6e98',
  storageBucket: 'platinum-dock-r4cnq.firebasestorage.app',
  messagingSenderId: '226849218095',
  measurementId: '',
  oAuthClientId: '226849218095-395g48krnh59doqk0fqrhhh7q36jpst3.apps.googleusercontent.com',
  recaptchaSiteKey: '',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
