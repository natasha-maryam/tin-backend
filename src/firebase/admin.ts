// src/firebase/admin.ts
import * as admin from "firebase-admin";
import { ServiceAccount } from "firebase-admin";
import dotenv from "dotenv";
dotenv.config();

import serviceAccount from "./adminServiceKey.json";

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as ServiceAccount),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
});

const auth = admin.auth();
const db = admin.firestore();
const bucket = admin.storage().bucket();

export { admin, auth, db, bucket };
