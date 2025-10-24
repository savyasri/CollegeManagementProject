// Firebase Configuration and Initialization
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js';
import { getFunctions } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-functions.js';

// Firebase configuration object
const firebaseConfig = {
  apiKey: "AIzaSyDFyK8Ku3tGIH3GLhcRq5A3LVq4IKa_mTw",
  authDomain: "login-2ab69.firebaseapp.com",
  projectId: "login-2ab69",
  storageBucket: "login-2ab69.firebasestorage.app",
  messagingSenderId: "281218894367",
  appId: "1:281218894367:web:78f85e6bd6113433d7e32a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app);

// Export initialized services for use in other modules
export {
  auth,
  db,
  storage,
  functions
};