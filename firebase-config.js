// firebase-config.js - COMPLETE WITH YOUR CONFIG
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// ✅ YOUR EXACT FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyCue8-yGIkLwsh1gUkdAKZVXIBRNw3basY",
  authDomain: "ajai-3da68.firebaseapp.com",
  databaseURL: "https://ajai-3da68-default-rtdb.firebaseio.com",
  projectId: "ajai-3da68",
  storageBucket: "ajai-3da68.firebasestorage.app",
  messagingSenderId: "748195860500",
  appId: "1:748195860500:web:a24ee47128c1c972ac5701",
  measurementId: "G-1VW8E5L7RH"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const storage = getStorage(app);

console.log("✅ Firebase initialized successfully with project: ajai-3da68");

export { app, analytics, db, storage };