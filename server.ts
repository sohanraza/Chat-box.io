import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import fs from "fs";

// Firebase imports for full cloud capability
import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc as rawSetDoc, 
  getDoc as rawGetDoc, 
  getDocs as rawGetDocs, 
  collection, 
  query, 
  where, 
  updateDoc as rawUpdateDoc, 
  deleteDoc as rawDeleteDoc, 
  addDoc as rawAddDoc,
  getDocFromServer
} from "firebase/firestore";

dotenv.config();

// Define Local Fallback DB path and structured in-memory model
const LOCAL_DB_PATH = path.join(process.cwd(), "uploads", "local_db.json");

interface LocalDB {
  users: Record<string, any>;
  posts: Record<string, any>;
  comments: Record<string, any>;
  notifications: Record<string, any>;
  follows: Record<string, any>;
}

let localData: LocalDB = {
  users: {},
  posts: {},
  comments: {},
  notifications: {},
  follows: {}
};

const DEFAULT_SEEDS = [
  {
    id: "seed_1",
    userId: "admin_seed",
    creatorName: "Lia Martinez",
    creatorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
    title: "Minimal Skeuomorph Layout System",
    description: "High capacity workspace details referencing physical materials, clean dial switches and warm ambient lighting specs.",
    imageUrl: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800",
    media_url: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800",
    is_video: 0,
    category: "UI Design",
    likedBy: [],
    savedBy: [],
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    aspectRatio: "aspect-[4/5]"
  },
  {
    id: "seed_2",
    userId: "admin_seed",
    creatorName: "Klaus Jaeger",
    creatorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
    title: "Vaporwave Neon Core Glow Loops",
    description: "Stretches of clean neon strips and cyber luminescent reflections designed for immersive dark visual modes.",
    imageUrl: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=800",
    media_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-neon-light-strips-on-a-wall-41662-large.mp4",
    is_video: 1,
    category: "Visual Art",
    likedBy: [],
    savedBy: [],
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    aspectRatio: "aspect-[9/16]"
  },
  {
    id: "seed_3",
    userId: "admin_seed",
    creatorName: "Elena Rostova",
    creatorAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150",
    title: "Abstract Liquid Spectrum Wave",
    description: "Digital organic photography with warm lighting angles and colorful fluid ripples.",
    imageUrl: "https://images.unsplash.com/photo-1554034483-04fda0d3507b?auto=format&fit=crop&q=80&w=800",
    media_url: "https://images.unsplash.com/photo-1554034483-04fda0d3507b?auto=format&fit=crop&q=80&w=800",
    is_video: 0,
    category: "Photography",
    likedBy: [],
    savedBy: [],
    createdAt: new Date(Date.now() - 1200000).toISOString(),
    aspectRatio: "aspect-[2/3]"
  },
  {
    id: "seed_4",
    userId: "admin_seed2",
    creatorName: "Marcus Vance",
    creatorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150",
    title: "Designer Tablet Visual Studio",
    description: "Graphic loop demonstrating standard stylus tracking speed, stroke dynamics, and physical angle layouts.",
    imageUrl: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&q=80&w=800",
    media_url: "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-designer-drawing-on-a-digital-tablet-40019-large.mp4",
    is_video: 1,
    category: "Motion Graphics",
    likedBy: [],
    savedBy: [],
    createdAt: new Date(Date.now() - 600000).toISOString(),
    aspectRatio: "aspect-[9/16]"
  }
];

function loadLocalDB() {
  try {
    const parentDir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, "utf8");
      localData = JSON.parse(raw);
    } else {
      // Seed initial posts to local fallback db on creation
      DEFAULT_SEEDS.forEach((post) => {
        localData.posts[post.id] = post;
      });
      saveLocalDB();
    }
  } catch (err) {
    console.error("[LocalDB] Error loading local DB file:", err);
  }
}

function saveLocalDB() {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(localData, null, 2), "utf8");
  } catch (err) {
    console.error("[LocalDB] Error writing local DB file:", err);
  }
}

loadLocalDB();

// Global dynamic toggle indicating whether Firestore API is healthy
let isFirestoreWorking = true;

// Helper: Wrap a promise with a clean timeout
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms.`)), timeoutMs))
  ]);
}

async function safeGetDocs(colRef: any) {
  if (isFirestoreWorking) {
    try {
      return await withTimeout(rawGetDocs(colRef), 1800, "getDocs");
    } catch (err: any) {
      console.warn(`[Firebase Fallback] getDocs failed for ${colRef?.path || "collection"}. Operating in Local Fallback DB mode. Details:`, err.message || err);
      isFirestoreWorking = false;
    }
  }

  const colName = (colRef?.path || "posts") as keyof LocalDB;
  const records = Object.values(localData[colName] || {});
  
  return {
    empty: records.length === 0,
    forEach: (callback: (d: any) => void) => {
      records.forEach((rec: any) => {
        callback({
          id: rec.id,
          data: () => rec
        });
      });
    }
  };
}

async function safeGetDoc(docRef: any) {
  if (isFirestoreWorking) {
    try {
      return await withTimeout(rawGetDoc(docRef), 1800, "getDoc");
    } catch (err: any) {
      console.warn(`[Firebase Fallback] getDoc failed for ${docRef?.path || "doc"}. Operating in Local Fallback DB mode. Details:`, err.message || err);
      isFirestoreWorking = false;
    }
  }

  const pathStr = docRef?.path || "";
  const parts = pathStr.split("/");
  const colName = parts[0] as keyof LocalDB;
  const docId = parts[1];

  const col = localData[colName];
  const item = col && docId ? col[docId] : null;

  return {
    exists: () => !!item,
    data: () => item
  };
}

async function safeSetDoc(docRef: any, data: any) {
  if (isFirestoreWorking) {
    try {
      await withTimeout(rawSetDoc(docRef, data), 1800, "setDoc");
      return;
    } catch (err: any) {
      console.warn(`[Firebase Fallback] setDoc failed for ${docRef?.path || "doc"}. Operating in Local Fallback DB mode. Details:`, err.message || err);
      isFirestoreWorking = false;
    }
  }

  const pathStr = docRef?.path || "";
  const parts = pathStr.split("/");
  const colName = parts[0] as keyof LocalDB;
  const docId = parts[1];

  if (!localData[colName]) {
    localData[colName] = {};
  }
  
  localData[colName][docId] = { ...data };
  saveLocalDB();
}

async function safeUpdateDoc(docRef: any, updates: any) {
  if (isFirestoreWorking) {
    try {
      await withTimeout(rawUpdateDoc(docRef, updates), 1800, "updateDoc");
      return;
    } catch (err: any) {
      console.warn(`[Firebase Fallback] updateDoc failed for ${docRef?.path || "doc"}. Operating in Local Fallback DB mode. Details:`, err.message || err);
      isFirestoreWorking = false;
    }
  }

  const pathStr = docRef?.path || "";
  const parts = pathStr.split("/");
  const colName = parts[0] as keyof LocalDB;
  const docId = parts[1];

  if (localData[colName] && localData[colName][docId]) {
    localData[colName][docId] = { ...localData[colName][docId], ...updates };
    saveLocalDB();
  }
}

async function safeDeleteDoc(docRef: any) {
  if (isFirestoreWorking) {
    try {
      await withTimeout(rawDeleteDoc(docRef), 1800, "deleteDoc");
      return;
    } catch (err: any) {
      console.warn(`[Firebase Fallback] deleteDoc failed for ${docRef?.path || "doc"}. Operating in Local Fallback DB mode. Details:`, err.message || err);
      isFirestoreWorking = false;
    }
  }

  const pathStr = docRef?.path || "";
  const parts = pathStr.split("/");
  const colName = parts[0] as keyof LocalDB;
  const docId = parts[1];

  if (localData[colName] && localData[colName][docId]) {
    delete localData[colName][docId];
    saveLocalDB();
  }
}

// Map standard firestore calls directly to our transparent safe wrappers
const getDocs = safeGetDocs;
const getDoc = safeGetDoc;
const setDoc = safeSetDoc;
const updateDoc = safeUpdateDoc;
const deleteDoc = safeDeleteDoc;

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "150mb" }));
app.use(express.urlencoded({ limit: "150mb", extended: true }));

// Initialize real Firebase using user's custom console configuration
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || "AIzaSyC8dQ5GfUvxcyqyqWYBvjWyYY9DDm_taiI",
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || "chat-box-84270.firebaseapp.com",
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || "chat-box-84270",
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || "chat-box-84270.firebasestorage.app",
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "802148371988",
  appId: process.env.FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || "1:802148371988:web:3bd6495c6b4af7c0842101"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);

// Test connectivity on boot
async function verifyFirebaseConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    console.log("[Firebase] Successfully connected to Firestore project chat-box-84270");
  } catch (err: any) {
    if (err.message && err.message.includes("offline")) {
      console.warn("[Firebase] Client appears offline or key configuration is establishing.");
    } else {
      console.log("[Firebase] Connection check executed");
    }
  }
}
verifyFirebaseConnection();

// Global runtime active session user state (fallback to guest if empty)
let currentUser: any = null;

// Local directories for physical file uploading
const UPLOADS_DIR = path.join(process.cwd(), "uploads", "avatars");
const POSTS_DIR = path.join(process.cwd(), "uploads", "posts");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(POSTS_DIR)) {
  fs.mkdirSync(POSTS_DIR, { recursive: true });
}

// REST endpoints
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Helper: Save Base64 photos/videos stream to local disk storage
function saveBase64Asset(base64Stream: string, customPrefix: string): string | null {
  if (!base64Stream || !base64Stream.startsWith("data:")) {
    return null;
  }
  try {
    const commaIndex = base64Stream.indexOf(",");
    if (commaIndex === -1) return null;

    const metaPart = base64Stream.substring(0, commaIndex);
    const dataPart = base64Stream.substring(commaIndex + 1);

    let mimeType = "image/png";
    const mimeMatch = metaPart.match(/data:([^;]+)/);
    if (mimeMatch) {
      mimeType = mimeMatch[1];
    }

    const typeExt = mimeType.split("/")[1] || "png";
    const cleanExt = typeExt.split(";")[0] || "png";

    const buffer = Buffer.from(dataPart, "base64");
    
    const filename = `${customPrefix}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}.${cleanExt}`;
    const filepath = path.join(POSTS_DIR, filename);
    
    fs.writeFileSync(filepath, buffer);
    return `/uploads/posts/${filename}`;
  } catch (err) {
    console.error("[Storage] Failed saving base64 asset:", err);
    return null;
  }
}

// 1. Fetch all users/creators list
app.get("/api/users", async (req, res) => {
  try {
    const snap = await getDocs(collection(db, "users"));
    const results: any[] = [];
    snap.forEach((d) => {
      results.push(d.data());
    });
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Fetch specific user details (with dynamic isFollowed checking)
app.get("/api/users/:id", async (req, res) => {
  try {
    const userDocRef = doc(db, "users", req.params.id);
    const userDoc = await getDoc(userDocRef);
    if (!userDoc.exists()) {
      return res.status(404).json({ error: "User not found" });
    }
    const userData = userDoc.data();

    // Check follows collection
    let isFollowed = false;
    if (currentUser) {
      const followDocId = `${currentUser.id}_${req.params.id}`;
      const followDoc = await getDoc(doc(db, "follows", followDocId));
      isFollowed = followDoc.exists();
    }

    res.json({ ...userData, isFollowed });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Return active currentUser session
app.get("/api/currentUser", (req, res) => {
  res.json(currentUser);
});

// 4. Update currentUser details
app.post("/api/currentUser/update", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { name, bio, avatar } = req.body;

  try {
    const userDocRef = doc(db, "users", currentUser.id);
    const updates: any = {};
    if (name) updates.name = name;
    if (bio !== undefined) updates.bio = bio;
    if (avatar) updates.avatar = avatar;

    await updateDoc(userDocRef, updates);

    // Sync active session
    currentUser = { ...currentUser, ...updates };
    res.json({ success: true, user: currentUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Profile image direct file upload (avatar base64 stream)
app.post("/api/currentUser/avatar", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { avatarData } = req.body;
  if (!avatarData || !avatarData.startsWith("data:")) {
    return res.status(400).json({ error: "Missing or invalid avatar data stream" });
  }

  try {
    const commaIndex = avatarData.indexOf(",");
    if (commaIndex === -1) {
      return res.status(400).json({ error: "Invalid visual image representation" });
    }

    const metaPart = avatarData.substring(0, commaIndex);
    const dataPart = avatarData.substring(commaIndex + 1);

    let mimeType = "image/png";
    const mimeMatch = metaPart.match(/data:([^;]+)/);
    if (mimeMatch) {
      mimeType = mimeMatch[1];
    }

    const ext = mimeType.split("/")[1] || "png";
    const cleanExt = ext.split(";")[0] || "png";
    const buffer = Buffer.from(dataPart, "base64");
    
    const filename = `avatar_${currentUser.id}_${Date.now()}.${cleanExt}`;
    const filepath = path.join(UPLOADS_DIR, filename);
    
    fs.writeFileSync(filepath, buffer);
    const avatarUrl = `/uploads/avatars/${filename}`;

    // Update Firestore
    const userDocRef = doc(db, "users", currentUser.id);
    await updateDoc(userDocRef, { avatar: avatarUrl });

    // Sync session
    currentUser.avatar = avatarUrl;
    res.json({ success: true, avatarUrl, user: currentUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Real login & registration backed by Firebase Service
app.post("/api/auth/login", async (req, res) => {
  const { email, password, username, name, signup } = req.body;

  if (signup) {
    if (!email || !password || !username || !name) {
      return res.status(400).json({ error: "All account parameters are required" });
    }

    try {
      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // 2. Insert profile record in Firestore
      const userDocRef = doc(db, "users", uid);
      const avatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(name)}`;
      const userData = {
        id: uid,
        name,
        username: username.toLowerCase().replace(/\s+/g, ""),
        email,
        avatar,
        followersCount: 0,
        followingCount: 0,
        bio: "Joined Chat Box today! Exploring creative visual feeds."
      };

      await setDoc(userDocRef, userData);
      currentUser = userData;

      res.status(201).json({ success: true, user: currentUser });
    } catch (err: any) {
      console.error("[Auth] Real signup failed:", err);
      res.status(400).json({ error: err.message || "Failed to create cloud credentials" });
    }
  } else {
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    try {
      // 1. Authenticate with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // 2. Fetch profile details from Firestore
      const userDocRef = doc(db, "users", uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        currentUser = userDoc.data();
      } else {
        // Fallback or lazy auto-provision if credential exists but profile doesn't (useful for guest seeds)
        const nameSeed = email.split("@")[0];
        const avatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(nameSeed)}`;
        const fallbackUser = {
          id: uid,
          name: nameSeed,
          username: nameSeed.toLowerCase().replace(/\s+/g, ""),
          email,
          avatar,
          followersCount: 0,
          followingCount: 0,
          bio: "Curator and explorer inside Chat Box."
        };
        await setDoc(userDocRef, fallbackUser);
        currentUser = fallbackUser;
      }

      res.json({ success: true, user: currentUser });
    } catch (err: any) {
      console.error("[Auth] Real login failed:", err);
      res.status(400).json({ error: err.message || "Invalid authentication credentials" });
    }
  }
});

// 6.5. Session Synchronization and Logout endpoints
app.post("/api/auth/sync", (req, res) => {
  const { user } = req.body;
  currentUser = user;
  res.json({ success: true, user: currentUser });
});

app.post("/api/auth/logout", (req, res) => {
  currentUser = null;
  res.json({ success: true });
});

// 7. Core reset/purge mock data (and seed default Unsplash posts if Firestore collection is empty)
app.post("/api/system/reset", async (req, res) => {
  try {
    await signOut(auth);
  } catch(e) {}
  currentUser = null;
  res.json({ success: true, user: null });
});

// 8. Fetch posts (with filtering and dynamic likedByMe computation)
app.get("/api/posts", async (req, res) => {
  const { category, search, is_video } = req.query;

  try {
    const snap = await getDocs(collection(db, "posts"));
    let results: any[] = [];
    snap.forEach((d) => {
      results.push(d.data());
    });

    // Handle in-memory visual matches (highly robust, eliminates Firestore complex index errors)
    if (category && category !== "All") {
      results = results.filter(p => p.category && p.category.toLowerCase() === (category as string).toLowerCase());
    }

    if (is_video !== undefined) {
      const videoFilter = Number(is_video);
      results = results.filter(p => (p.is_video || 0) === videoFilter);
    }

    if (search) {
      const q = (search as string).toLowerCase();
      results = results.filter(p => 
        (p.title && p.title.toLowerCase().includes(q)) || 
        (p.description && p.description.toLowerCase().includes(q)) || 
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.creatorName && p.creatorName.toLowerCase().includes(q))
      );
    }

    // Dynamic relational variables computation based on logged-in currentUser
    const mappedResults = results.map(post => {
      const likedBy = post.likedBy || [];
      const savedBy = post.savedBy || [];
      const isLiked = currentUser ? likedBy.includes(currentUser.id) : false;
      const isSaved = currentUser ? savedBy.includes(currentUser.id) : false;

      return {
        ...post,
        likedByMe: isLiked,
        savedByMe: isSaved,
        likesCount: likedBy.length,
        savesCount: savedBy.length
      };
    });

    // Chronological order sorting
    mappedResults.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(mappedResults);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Create standard photo Visual Pin or vertical Video Reel
app.post("/api/posts", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { title, description, imageUrl, media_url, is_video, category } = req.body;

  if (!title || !description || !imageUrl || !category) {
    return res.status(400).json({ error: "All visual description fields are required" });
  }

  try {
    // Intercept any real Base64 image/video streams and write them to server static path!
    let finalImageUrl = imageUrl;
    let finalMediaUrl = media_url || imageUrl;

    if (imageUrl && imageUrl.startsWith("data:")) {
      const localPath = saveBase64Asset(imageUrl, "post_img");
      if (localPath) finalImageUrl = localPath;
    }

    if (media_url && media_url.startsWith("data:")) {
      const localPath = saveBase64Asset(media_url, "post_media");
      if (localPath) finalMediaUrl = localPath;
    }

    const aspects = ["aspect-[3/4]", "aspect-[2/3]", "aspect-[1/1]", "aspect-[4/5]"];
    const selectedAspect = is_video ? "aspect-[9/16]" : aspects[Math.floor(Math.random() * aspects.length)];
    const customId = "post_" + Math.random().toString(36).substr(2, 9);

    const newPost = {
      id: customId,
      userId: currentUser.id,
      creatorName: currentUser.name,
      creatorAvatar: currentUser.avatar,
      title,
      description,
      imageUrl: finalImageUrl,
      media_url: finalMediaUrl,
      is_video: Number(is_video) || 0,
      category,
      likedBy: [currentUser.id], // auto like by creator
      savedBy: [],
      createdAt: new Date().toISOString(),
      aspectRatio: selectedAspect
    };

    // Save to Firestore
    await setDoc(doc(db, "posts", customId), newPost);

    res.status(201).json({
      ...newPost,
      likedByMe: true,
      savedByMe: false,
      likesCount: 1,
      savesCount: 0
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Dynamic likes toggler (adds/removes current user from post's likedBy array list in Firestore)
app.post("/api/posts/:id/like", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { id } = req.params;

  try {
    const postDocRef = doc(db, "posts", id);
    const postDoc = await getDoc(postDocRef);
    if (!postDoc.exists()) {
      return res.status(404).json({ error: "Pin not found" });
    }

    const postData = postDoc.data();
    const likedBy = postData.likedBy || [];
    const index = likedBy.indexOf(currentUser.id);
    let likedByMe = false;

    if (index >= 0) {
      likedBy.splice(index, 1);
      likedByMe = false;
    } else {
      likedBy.push(currentUser.id);
      likedByMe = true;

      // Trigger user activity notification
      if (postData.userId !== currentUser.id) {
        const notifId = "notif_" + Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, "notifications", notifId), {
          id: notifId,
          user_id: postData.userId,
          sender_id: currentUser.id,
          sender_name: currentUser.name,
          sender_avatar: currentUser.avatar,
          type: "like",
          post_id: postData.id,
          post_title: postData.title,
          created_at: new Date().toISOString(),
          is_read: false
        });
      }
    }

    await updateDoc(postDocRef, { likedBy });

    res.json({ success: true, likesCount: likedBy.length, likedByMe });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Dynamic saved lists toggler (adds/removes user from post's savedBy list in Firestore)
app.post("/api/posts/:id/save", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { id } = req.params;

  try {
    const postDocRef = doc(db, "posts", id);
    const postDoc = await getDoc(postDocRef);
    if (!postDoc.exists()) {
      return res.status(404).json({ error: "Pin not found" });
    }

    const postData = postDoc.data();
    const savedBy = postData.savedBy || [];
    const index = savedBy.indexOf(currentUser.id);
    let savedByMe = false;

    if (index >= 0) {
      savedBy.splice(index, 1);
      savedByMe = false;
    } else {
      savedBy.push(currentUser.id);
      savedByMe = true;

      // Trigger user notification
      if (postData.userId !== currentUser.id) {
        const notifId = "notif_" + Math.random().toString(36).substr(2, 9);
        await setDoc(doc(db, "notifications", notifId), {
          id: notifId,
          user_id: postData.userId,
          sender_id: currentUser.id,
          sender_name: currentUser.name,
          sender_avatar: currentUser.avatar,
          type: "share",
          post_id: postData.id,
          post_title: postData.title,
          created_at: new Date().toISOString(),
          is_read: false
        });
      }
    }

    await updateDoc(postDocRef, { savedBy });

    res.json({ success: true, savesCount: savedBy.length, savedByMe });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Fetch Dialogues comments matching post_id
app.get("/api/posts/:id/comments", async (req, res) => {
  try {
    const snap = await getDocs(collection(db, "comments"));
    const commentsList: any[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data.post_id === req.params.id) {
        commentsList.push(data);
      }
    });

    // Sort comments chronologically
    commentsList.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    res.json(commentsList);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 13. Publish new dialogues comment
app.post("/api/posts/:id/comments", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const { id } = req.params;
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "Comment text is required" });

  try {
    const postDocRef = doc(db, "posts", id);
    const postDoc = await getDoc(postDocRef);
    if (!postDoc.exists()) {
      return res.status(404).json({ error: "Post metadata is missing" });
    }
    const postData = postDoc.data();

    const commentId = "comm_" + Math.random().toString(36).substr(2, 9);
    const newComment = {
      id: commentId,
      post_id: id,
      user_id: currentUser.id,
      user_name: currentUser.name,
      user_avatar: currentUser.avatar,
      text,
      created_at: new Date().toISOString()
    };

    // Save to Firestore
    await setDoc(doc(db, "comments", commentId), newComment);

    // Write interactive notification
    if (postData.userId !== currentUser.id) {
      const notifId = "notif_" + Math.random().toString(36).substr(2, 9);
      await setDoc(doc(db, "notifications", notifId), {
        id: notifId,
        user_id: postData.userId,
        sender_id: currentUser.id,
        sender_name: currentUser.name,
        sender_avatar: currentUser.avatar,
        type: "comment",
        post_id: postData.id,
        post_title: postData.title,
        comment_text: text,
        created_at: new Date().toISOString(),
        is_read: false
      });
    }

    res.status(201).json(newComment);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 14. Follow/Unfollow creator association
app.post("/api/users/:id/follow", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });
  const targetId = req.params.id;

  try {
    const targetDocRef = doc(db, "users", targetId);
    const targetDoc = await getDoc(targetDocRef);
    if (!targetDoc.exists()) {
      return res.status(404).json({ error: "Creator user profile not found" });
    }

    const targetData = targetDoc.data();
    const currUserDocRef = doc(db, "users", currentUser.id);

    const followDocId = `${currentUser.id}_${targetId}`;
    const followDocRef = doc(db, "follows", followDocId);
    const followDoc = await getDoc(followDocRef);

    let isFollowedNow = false;
    let followersCount = targetData.followersCount || 0;
    let followingCount = currentUser.followingCount || 0;

    if (followDoc.exists()) {
      // Unfollow
      await deleteDoc(followDocRef);
      followersCount = Math.max(0, followersCount - 1);
      followingCount = Math.max(0, followingCount - 1);
      isFollowedNow = false;
    } else {
      // Follow
      await setDoc(followDocRef, {
        followerId: currentUser.id,
        followingId: targetId
      });
      followersCount += 1;
      followingCount += 1;
      isFollowedNow = true;

      // Log notification
      const notifId = "notif_" + Math.random().toString(36).substr(2, 9);
      await setDoc(doc(db, "notifications", notifId), {
        id: notifId,
        user_id: targetId,
        sender_id: currentUser.id,
        sender_name: currentUser.name,
        sender_avatar: currentUser.avatar,
        type: "follow",
        created_at: new Date().toISOString(),
        is_read: false
      });
    }

    // Sync state counters
    await updateDoc(targetDocRef, { followersCount });
    await updateDoc(currUserDocRef, { followingCount });
    currentUser.followingCount = followingCount;

    res.json({
      success: true,
      isFollowed: isFollowedNow,
      followersCount,
      followingCount
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 15. Notifications Activity logs queue
app.get("/api/notifications", async (req, res) => {
  if (!currentUser) return res.json([]);

  try {
    const snap = await getDocs(collection(db, "notifications"));
    const results: any[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data.user_id === currentUser.id) {
        results.push(data);
      }
    });

    results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/notifications/clear", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });

  try {
    const snap = await getDocs(collection(db, "notifications"));
    const promises: Promise<any>[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data.user_id === currentUser.id) {
        promises.push(deleteDoc(doc(db, "notifications", d.id)));
      }
    });
    await Promise.all(promises);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/notifications/:id/read", async (req, res) => {
  if (!currentUser) return res.status(401).json({ error: "Unauthorized session" });

  try {
    const notifDocRef = doc(db, "notifications", req.params.id);
    await updateDoc(notifDocRef, { is_read: true });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Auto seed sample aesthetic posts on startup if db is clean
async function seedDefaultWorkspacePosts() {
  try {
    const postsSnap = await getDocs(collection(db, "posts"));
    if (postsSnap.empty) {
      console.log("[Firebase] Seeding initial graphic visual feed elements to Firestore...");
      const seeds = [
        {
          id: "seed_1",
          userId: "admin_seed",
          creatorName: "Lia Martinez",
          creatorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150",
          title: "Minimal Skeuomorph Layout System",
          description: "High capacity workspace details referencing physical materials, clean dial switches and warm ambient lighting specs.",
          imageUrl: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800",
          media_url: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800",
          is_video: 0,
          category: "UI Design",
          likedBy: [],
          savedBy: [],
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          aspectRatio: "aspect-[4/5]"
        },
        {
          id: "seed_2",
          userId: "admin_seed",
          creatorName: "Klaus Jaeger",
          creatorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150",
          title: "Vaporwave Neon Core Glow Loops",
          description: "Stretches of clean neon strips and cyber luminescent reflections designed for immersive dark visual modes.",
          imageUrl: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=800",
          media_url: "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-neon-light-strips-on-a-wall-41662-large.mp4",
          is_video: 1,
          category: "Visual Art",
          likedBy: [],
          savedBy: [],
          createdAt: new Date(Date.now() - 1800000).toISOString(),
          aspectRatio: "aspect-[9/16]"
        },
        {
          id: "seed_3",
          userId: "admin_seed",
          creatorName: "Elena Rostova",
          creatorAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150",
          title: "Abstract Liquid Spectrum Wave",
          description: "Digital organic photography with warm lighting angles and colorful fluid ripples.",
          imageUrl: "https://images.unsplash.com/photo-1554034483-04fda0d3507b?auto=format&fit=crop&q=80&w=800",
          media_url: "https://images.unsplash.com/photo-1554034483-04fda0d3507b?auto=format&fit=crop&q=80&w=800",
          is_video: 0,
          category: "Photography",
          likedBy: [],
          savedBy: [],
          createdAt: new Date(Date.now() - 1200000).toISOString(),
          aspectRatio: "aspect-[2/3]"
        },
        {
          id: "seed_4",
          userId: "admin_seed2",
          creatorName: "Marcus Vance",
          creatorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150",
          title: "Designer Tablet Visual Studio",
          description: "Graphic loop demonstrating standard stylus tracking speed, stroke dynamics, and physical angle layouts.",
          imageUrl: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&q=80&w=800",
          media_url: "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-designer-drawing-on-a-digital-tablet-40019-large.mp4",
          is_video: 1,
          category: "Motion Graphics",
          likedBy: [],
          savedBy: [],
          createdAt: new Date(Date.now() - 600000).toISOString(),
          aspectRatio: "aspect-[9/16]"
        }
      ];

      for (const s of seeds) {
        await setDoc(doc(db, "posts", s.id), s);
      }
      console.log("[Firebase] Successfully cached initial visual seed elements.");
    }
  } catch (err) {
    console.warn("[Firebase] Seeding placeholder elements was bypassed:", err);
  }
}
seedDefaultWorkspacePosts();

// Vite dev server vs Production Serve static client-side build files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Chat Box Server] active in full-stack model on port ${PORT}`);
  });
}

startServer();
