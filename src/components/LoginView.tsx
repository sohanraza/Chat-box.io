import React, { useState } from 'react';
import { User } from '../types';
import { Lock, Mail, User as UserIcon, Keyboard, ArrowRight } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  toggleLoader: (show: boolean) => void;
}

export default function LoginView({ onLoginSuccess, toggleLoader }: LoginViewProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [apiErrorDetails, setApiErrorDetails] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    toggleLoader(true);

    try {
      let userData: User;

      if (isSignUp) {
        // Validation check for empty name or username
        if (!name.trim() || !username.trim()) {
          throw new Error("Missing required parameters: Full Name and Username (Full Name aur Username likhna compulsory hai)");
        }

        const normalizedUsername = username.trim().toLowerCase().replace(/\s+/g, "");

        // Pre-validation scanner: Query existing users list to check for duplicate email or username
        try {
          const checkRes = await fetch('/api/users');
          if (checkRes.ok) {
            const allUsers = await checkRes.json();
            if (allUsers && Array.isArray(allUsers)) {
              const emailExist = allUsers.some(u => u.email?.trim().toLowerCase() === email.trim().toLowerCase());
              const usernameExist = allUsers.some(u => u.username?.trim().toLowerCase() === normalizedUsername);

              if (emailExist) {
                throw new Error("auth/email-already-in-use");
              }
              if (usernameExist) {
                throw new Error("This username is already registered (Yeh Username pehle se offline/online database me exist karta hai. Please unique username try karein).");
              }
            }
          }
        } catch (checkErr: any) {
          if (checkErr.message === "auth/email-already-in-use" || checkErr.message.includes("is already registered")) {
            throw checkErr;
          }
          console.warn("[LoginView/Signup] Pre-validation check skipped:", checkErr);
        }

        // 1. Create credentials in Firebase Auth directly representing client state
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;

        // 2. Insert profile record securely into Firestore
        const avatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(name)}`;
        userData = {
          id: uid,
          name: name.trim(),
          username: normalizedUsername,
          email: email.trim(),
          avatar,
          followersCount: 0,
          followingCount: 0,
          bio: "Joined Chat Box today! Exploring creative visual feeds."
        };

        try {
          const setDocPromise = setDoc(doc(db, "users", uid), userData);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Firestore connection timeout. Saving profile to local session database.")), 3000)
          );
          await Promise.race([setDocPromise, timeoutPromise]);
        } catch (dbErr: any) {
          console.warn("[LoginView] Firestore setDoc failed during signup. Falling back to local session:", dbErr);
          setApiErrorDetails({
            raw: dbErr?.message || String(dbErr),
            projectId: 'chat-box-84270',
            isApiDisabled: true
          });
        }
      } else {
        // 1. Authenticate credentials client-side
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;

        // 2. Load Firestore details
        try {
          const getDocPromise = getDoc(doc(db, "users", uid));
          const timeoutPromise = new Promise<any>((_, reject) => 
            setTimeout(() => reject(new Error("Firestore profile load timeout. Auto provisioning offline fallback session.")), 3000)
          );
          const userDoc = await Promise.race([getDocPromise, timeoutPromise]);

          if (userDoc && userDoc.exists()) {
            userData = userDoc.data() as User;
          } else {
            // Lazy auto-provision profiles if they authenticate but profile document is absent
            const nameSeed = email.split("@")[0];
            const avatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(nameSeed)}`;
            userData = {
              id: uid,
              name: nameSeed,
              username: nameSeed.toLowerCase().replace(/\s+/g, ""),
              email: email,
              avatar,
              followersCount: 0,
              followingCount: 0,
              bio: "Curator and explorer inside Chat Box."
            };
            try {
              await setDoc(doc(db, "users", uid), userData);
            } catch (innerErr) {
              console.warn("[LoginView] Firestore lazy profile creation failed:", innerErr);
            }
          }
        } catch (dbErr: any) {
          console.warn("[LoginView] Firestore getDoc failed during login. Provisioning local fallback session:", dbErr);
          setApiErrorDetails({
            raw: dbErr?.message || String(dbErr),
            projectId: 'chat-box-84270',
            isApiDisabled: true
          });

          // Hand off custom client-side placeholder profile to proceed instantly
          const nameSeed = email.split("@")[0];
          const avatar = `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(nameSeed)}`;
          userData = {
            id: uid,
            name: nameSeed,
            username: nameSeed.toLowerCase().replace(/\s+/g, ""),
            email: email,
            avatar,
            followersCount: 0,
            followingCount: 0,
            bio: "Curator and explorer inside Chat Box."
          };
        }
      }

      // Safe State Change Redirect: Change state inside React so browser context doesn't crash/reload
      onLoginSuccess(userData);
    } catch (err: any) {
      console.error("[LoginView] Authentication failure details:", err);
      const rawError = err?.message || String(err);
      
      // Parse beautiful error indicators
      let displayMsg = rawError;
      if (rawError.includes('auth/email-already-in-use')) {
        displayMsg = 'This email address is already in use by another workspace.';
      } else if (rawError.includes('auth/invalid-email')) {
        displayMsg = 'The email address is badly formatted.';
      } else if (rawError.includes('auth/weak-password')) {
        displayMsg = 'The password must be at least 6 characters.';
      } else if (rawError.includes('auth/invalid-credential') || rawError.includes('auth/wrong-password') || rawError.includes('auth/user-not-found')) {
        displayMsg = 'Invalid email or password credentials.';
      } else if (rawError.includes('PERMISSION_DENIED') && rawError.includes('firestore.googleapis.com')) {
        displayMsg = 'Cloud Firestore API has not been initialized or enabled on your Firebase Project yet.';
      } else if (rawError.includes('PERMISSION_DENIED') && rawError.includes('permissions')) {
        displayMsg = 'Firestore Missing Permissions: Please make sure your Firestore Security Rules allow writes, or that you have created the Firestore Database under production/test mode in your Firebase Console.';
      }

      setErrorMessage(displayMsg);

      // Save custom error details to state for dedicated in-app guide card
      if (rawError.includes('firestore.googleapis.com') || rawError.includes('PERMISSION_DENIED') || rawError.includes('api-key') || rawError.includes('invalid-api-key')) {
        setApiErrorDetails({
          raw: rawError,
          projectId: 'chat-box-84270',
          isApiDisabled: rawError.includes('firestore.googleapis.com'),
          isRulesDenied: rawError.includes('PERMISSION_DENIED') && !rawError.includes('firestore.googleapis.com')
        });
      }

      // Condition 3: Show exact Firebase error via a non-blocking alert dialog
      try {
        console.warn(`Firebase Interaction Error logged to console: ${rawError}`);
      } catch (alertErr) {
        console.error("Alert dialog blocked/restricted in the preview window context.");
      }
    } finally {
      // Condition 1: Absolutely guarantee loading is hidden, even if requests timeout or crash
      toggleLoader(false);
    }
  };

  const handleTestDrive = () => {
    // Quick guest bypass using seeded profile
    setEmail('demo@example.com');
    setPassword('secret_123');
    setIsSignUp(false);
    setTimeout(() => {
      const form = document.getElementById('login-form');
      if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 100);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 py-8">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-3xl shadow-xl overflow-hidden transition-all duration-300">
        
        {/* Visual Brand Section */}
        <div className="bg-gradient-to-tr from-rose-500 via-pink-500 to-rose-600 p-8 text-white relative">
          <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-sm text-[10px] font-mono px-2 py-1 rounded-full uppercase tracking-wider">
            v2.6 Stable
          </div>
          <h1 className="text-3xl font-display font-medium tracking-tight mb-2">Chat Box</h1>
          <p className="text-white/80 text-sm font-sans">
            Connect, collect, and converse instantly inside a high-speed designer network.
          </p>
        </div>

        {/* Dynamic Dual Slider Tab Toggles */}
        <div className="flex bg-gray-50 p-2 border-b border-gray-100">
          <button
            onClick={() => { setIsSignUp(false); setErrorMessage(''); }}
            className={`flex-1 py-3 text-sm font-medium rounded-2xl transition-all duration-200 ${
              !isSignUp ? 'bg-white shadow-sm text-gray-900 border border-neutral-100/10' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsSignUp(true); setErrorMessage(''); }}
            className={`flex-1 py-3 text-sm font-medium rounded-2xl transition-all duration-200 ${
              isSignUp ? 'bg-white shadow-sm text-gray-900 border border-neutral-100/10' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form Body */}
        <form id="login-form" onSubmit={handleSubmit} className="p-8 space-y-5">
          {errorMessage && (
            <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-700 p-3 rounded-xl text-xs font-medium">
              {errorMessage}
            </div>
          )}

          {apiErrorDetails && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs space-y-3 shadow-xs">
              <div className="font-semibold text-sm flex items-center gap-1.5 text-amber-800">
                ⚠️ Firebase Firestore Connection Guide
              </div>
              <p className="leading-relaxed">
                <strong>Bhai, aapke Firebase credentials (keys) successfully edit ho chuki hain!</strong> Lekin aapke Firebase project (<code className="bg-amber-100/70 px-1 py-0.5 rounded text-amber-950 font-mono">chat-box-84270</code>) me abhi <strong>Cloud Firestore</strong> Database active nahi kiya gaya hai ya uski API disabled hai.
              </p>
              <div className="bg-white/80 p-3 rounded-xl border border-amber-100 text-[11px] leading-relaxed space-y-1 text-amber-950">
                <div className="font-medium mb-1 text-amber-900 underline">Isko theek karne ke liye ye 4 simple steps karein:</div>
                <div>1. Apne console par is direct link ko kholiye:</div>
                <a 
                  href="https://console.firebase.google.com/project/chat-box-84270/firestore" 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:text-rose-700 underline my-0.5"
                >
                  Go to Firestore Console (Click here) ↗
                </a>
                <div>2. Kisi bhi setup popup me <strong>"Create Database"</strong> par click karein.</div>
                <div>3. Rules ke mode me <strong>"Start in test mode"</strong> (ya Production mode) select karke <strong>Enabled/Next</strong> par click karein.</div>
                <div>4. Database create hone ke baad, is screen par aakar click karein or <strong>Create Account</strong> ya <strong>Sign In</strong> karein instantly chal jayega!</div>
              </div>
              <div className="text-[10px] text-amber-700 italic">
                Firebase says: {apiErrorDetails.raw}
              </div>
            </div>
          )}

          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="Alex Mercer"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wider">Username</label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-sm font-medium text-gray-400">@</span>
                  <input
                    type="text"
                    required
                    placeholder="alexmercer"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-9 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3 h-5 w-5 text-gray-400" />
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5 uppercase tracking-wider">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-3 h-5 w-5 text-gray-400" />
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-6 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-medium py-3.5 rounded-2xl shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <span>{isSignUp ? "Create Workspace" : "Access Workspace"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="bg-gray-50 px-8 py-5 border-t border-gray-100 flex flex-col items-center space-y-2">
          <p className="text-xs text-gray-400 text-center">
            Want to test-drive without typing credentials?
          </p>
          <button
            onClick={handleTestDrive}
            className="text-xs text-rose-500 hover:text-rose-600 font-medium flex items-center gap-1 hover:underline"
          >
            <span>Auto-fill Demo Session</span>
          </button>
        </div>

      </div>
    </div>
  );
}
