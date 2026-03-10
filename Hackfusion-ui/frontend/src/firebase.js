// firebase.js
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getDatabase, ref, push, onValue, set, update } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAdsS0VX8BAGBjeJUn3FrBSjuFoNDDM5h0",
  authDomain: "agentic-ai-499ab.firebaseapp.com",
  databaseURL: "https://agentic-ai-499ab-default-rtdb.firebaseio.com",
  projectId: "agentic-ai-499ab",
  storageBucket: "agentic-ai-499ab.firebasestorage.app",
  messagingSenderId: "699883142565",
  appId: "1:699883142565:web:8b3908eb9b1f9b01df7c4c"
};

// ── Initialize ──────────────────────────────────────────────────────────────
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db   = getFirestore(app);
export const rtdb = getDatabase(app);

// ── Auth helpers ─────────────────────────────────────────────────────────────

/** Login with email + password */
export const loginWithEmail = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

/** Logout */
export const logout = () => signOut(auth);

/**
 * Register a new pharmacist
 * Creates a Firebase Auth user AND saves full profile to Firestore
 * under /pharmacists/{uid}
 */
export const registerPharmacist = async ({
  fullName,
  email,
  password,
  mobile,
  registrationNumber,
  pharmacyName,
  drugLicenseNumber,
  gstNumber,
  address,
  city,
  state,
  pinCode,
}) => {
  // 1. Create auth user
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  // 2. Set display name
  await updateProfile(user, { displayName: fullName });

  // 3. Save profile to Firestore
  await setDoc(doc(db, "pharmacists", user.uid), {
    uid: user.uid,
    fullName,
    email,
    mobile,
    registrationNumber,
    pharmacyName,
    drugLicenseNumber,
    gstNumber: gstNumber || null,
    address,
    city,
    state,
    pinCode,
    role: "pharmacist",
    verified: false,
    createdAt: serverTimestamp(),
  });

  return user;
};

// ── Billing / Transactions helpers (Realtime Database) ──────────────────────

/**
 * Fetch all transactions from Realtime Database
 * Returns a promise that resolves with the transactions array
 */
export const fetchTransactions = () => {
  return new Promise((resolve, reject) => {
    const transactionsRef = ref(rtdb, 'transactions');
    onValue(transactionsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const transactions = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        resolve(transactions);
      } else {
        resolve([]);
      }
    }, (error) => {
      reject(error);
    });
  });
};

/**
 * Add a new transaction to Realtime Database
 */
export const addTransaction = async (transactionData) => {
  const transactionsRef = ref(rtdb, 'transactions');
  const newRef = push(transactionsRef);
  await set(newRef, {
    ...transactionData,
    createdAt: new Date().toISOString()
  });
  return newRef.key;
};

/**
 * Update an existing transaction
 */
export const updateTransaction = async (transactionId, updates) => {
  const transactionRef = ref(rtdb, `transactions/${transactionId}`);
  await update(transactionRef, updates);
};

/**
 * Mark a bill as sent
 */
export const markBillSent = async (transactionId) => {
  const sentRef = ref(rtdb, `transactions/${transactionId}/sent`);
  await set(sentRef, true);
};

/**
 * Fetch reorder/purchase data from Firebase
 */
export const fetchReorders = () => {
  return new Promise((resolve, reject) => {
    const reordersRef = ref(rtdb, 'reorders');
    onValue(reordersRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const reorders = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        resolve(reorders);
      } else {
        resolve([]);
      }
    }, (error) => {
      reject(error);
    });
  });
};

/**
 * Fetch stock data for AI alerts (low stock, expiry)
 */
export const fetchStockForAlerts = () => {
  return new Promise((resolve, reject) => {
    const stockRef = ref(rtdb, 'stock');
    onValue(stockRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const stock = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        resolve(stock);
      } else {
        resolve([]);
      }
    }, (error) => {
      reject(error);
    });
  });
};

/**
 * Fetch medicines data for AI alerts
 */
export const fetchMedicinesForAlerts = () => {
  return new Promise((resolve, reject) => {
    const medicinesRef = ref(rtdb, 'medicines');
    onValue(medicinesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const medicines = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        resolve(medicines);
      } else {
        resolve([]);
      }
    }, (error) => {
      reject(error);
    });
  });
};

export default app;
