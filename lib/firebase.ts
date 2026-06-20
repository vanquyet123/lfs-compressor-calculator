// lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// ==================== FIREBASE CONFIG (Đã thay thông tin thật) ====================
const firebaseConfig = {
  apiKey: "AIzaSyDbbPpNt1-ReDilxcy5SoplWehTePlHrqc",
  authDomain: "compressor-performance.firebaseapp.com",
  projectId: "compressor-performance",
  storageBucket: "compressor-performance.firebasestorage.app",
  messagingSenderId: "374817270671",
  appId: "1:374817270671:web:70125c2d7999847c66b9fa"
  // measurementId đã bỏ vì chưa cần dùng Analytics
};
// ============================================================================

// Khởi tạo Firebase App
const app = initializeApp(firebaseConfig);

// Khởi tạo và export Firestore Database
export const db = getFirestore(app);