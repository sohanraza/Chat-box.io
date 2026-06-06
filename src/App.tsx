import React, { useState, useEffect } from 'react';
import { User, AppNotification } from './types';
import LoginView from './components/LoginView';
import HomeFeed from './components/HomeFeed';
import CreatorStudio from './components/CreatorStudio';
import ReelsView from './components/ReelsView';
import ProfileView from './components/ProfileView';
import { Grid, Search, PlusCircle, Film, User as UserIcon, LogOut, Loader2, Sparkles, Bell } from 'lucide-react';
import { auth, db } from './lib/firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'reels' | 'upload' | 'profile'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  
  // Selected creator user ID when viewing another creator's profile
  const [selectedProfileUserId, setSelectedProfileUserId] = useState<string | null>(null);
  
  // Shared universal processing loader box
  const [isLoading, setIsLoading] = useState(false);

  // Dynamic Notifications system state
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.warn('Notifications poll offline:', err);
    }
  };

  const handleClearNotifications = async () => {
    try {
      const response = await fetch('/api/notifications/clear', { method: 'POST' });
      if (response.ok) {
        setNotifications([]);
      }
    } catch (err) {
      console.error('Failed to clear notifications:', err);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
      if (response.ok) {
        setNotifications(prev =>
          prev.map(n => n.id === id ? { ...n, is_read: true } : n)
        );
      }
    } catch (err) {
      console.error('Mark read failed:', err);
    }
  };

  // Fetch notifications dynamically
  useEffect(() => {
    if (currentUser) {
      fetchNotifications();
    }
  }, [currentUser]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        try {
          let userData: User | null = null;
          
          // Fetch from client-side Firestore
          try {
            const userDocRef = doc(db, "users", uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
              userData = userDoc.data() as User;
            }
          } catch (err) {
            console.warn("Client-side Firestore load failed on auth restore:", err);
          }

          // Fallback dynamically to auto-constructed metadata structure if not in Firestore
          if (!userData) {
            const email = firebaseUser.email || '';
            const nameSeed = email.split("@")[0] || 'User';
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

          setCurrentUser(userData);
        } catch (err) {
          console.error("Auth session restore failed:", err);
        }
      } else {
        setCurrentUser(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Native Mobile App Simulation Controls: Event overrides
  useEffect(() => {
    // 1. Completely disable right-click context menus
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // 2. Clear default double-tap visual page zooming on touch devices
    let lastTouchTime = 0;
    const handleTouchStart = (e: TouchEvent) => {
      const now = Date.now();
      if (now - lastTouchTime < 300) {
        e.preventDefault(); // blocks zoom on double-tap
      }
      lastTouchTime = now;
    };

    // Add event overrides
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('touchstart', handleTouchStart, { passive: false });

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setActiveTab('home');
  };

  const handleUpdateUser = (updated: User) => {
    setCurrentUser(updated);
  };

  const handleSystemResetCompleted = () => {
    // Clear user session and route home
    setCurrentUser(null);
    setActiveTab('home');
    setSelectedProfileUserId(null);
    setSearchQuery('');
    setActiveCategory('All');
  };

  const handleSelectCreatorProfile = (creatorId: string) => {
    setSelectedProfileUserId(creatorId);
    setActiveTab('profile');
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('Logging out failed:', err);
    }
    setCurrentUser(null);
    setSelectedProfileUserId(null);
    setActiveTab('home');
  };

  // Central toggleLoader callback
  const toggleLoader = (show: boolean) => {
    setIsLoading(show);
  };

  return (
    <div className="min-h-screen bg-gray-50/70 text-gray-900 flex flex-col font-sans select-none simulate-app-lock">
      
      {/* Universal Spinning Circle loader box */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center transition-all duration-300">
          <div className="bg-white/95 border border-gray-100 p-6 rounded-3xl shadow-2xl flex flex-col items-center space-y-3 max-w-[200px] text-center animate-in fade-in zoom-in-95 duration-150">
            <Loader2 className="h-9 w-9 text-rose-500 animate-spin" />
            <div className="leading-tight">
              <span className="text-xs font-display font-semibold text-gray-800">Processing Workspace Action</span>
              <p className="text-[10px] text-gray-400 mt-1">Simulating real-time server actions</p>
            </div>
          </div>
        </div>
      )}

      {/* STICKY HEADER VIEW (ONLY SHOW IF AUTHENTICATED) */}
      {currentUser && (
        <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-gray-100/70 z-30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            
            {/* Logo */}
            <div 
              onClick={() => { setActiveTab('home'); setSelectedProfileUserId(null); setSearchQuery(''); }}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <div className="bg-gradient-to-tr from-rose-500 to-rose-600 text-white p-2 rounded-2xl shadow-md group-hover:scale-105 transition-all">
                <Sparkles className="h-4.5 w-4.5 fill-rose-100/20" />
              </div>
              <div className="leading-tight hidden xs:block">
                <span className="text-sm font-display font-bold text-gray-900 tracking-tight">Chat Box</span>
                <p className="text-[9px] text-gray-400">Pinterest + Reels Platform</p>
              </div>
            </div>

            {/* REAL-TIME DISCOVER SEARCH SYSTEM (Sticky discovery bar) */}
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search pins, reels, artists, topics..."
                value={searchQuery}
                aria-label="Search posts"
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'home') setActiveTab('home');
                }}
                className="w-full bg-gray-100/80 border border-transparent hover:bg-gray-100 text-xs px-10 py-2.5 rounded-full text-gray-800 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-sans"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2 text-[10px] text-gray-400 hover:text-gray-900 font-bold bg-gray-200/50 hover:bg-gray-200 h-5 w-5 rounded-full flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              )}
            </div>

            {/* Right Header Navigation Profile detail */}
            <div className="flex items-center gap-2.5 relative">
              <div 
                onClick={() => { setSelectedProfileUserId(null); setActiveTab('profile'); }}
                className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity bg-gray-50 border border-gray-100 rounded-full py-1 pl-1 pr-3"
              >
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover shadow-xs"
                />
                <span className="text-xs font-semibold text-gray-800 hidden md:inline">
                  {currentUser.name}
                </span>
              </div>

              {/* Dynamic Notification Bell Container */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all cursor-pointer relative flex items-center justify-center"
                  title="Notifications System"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {notifications.filter(n => !n.is_read).length > 0 && (
                    <span id="unread-notif-dot" className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse"></span>
                  )}
                </button>

                {/* PREMIUM NOTIFICATIONS DROPDOWN BLOCK */}
                {showNotifDropdown && (
                  <div className="absolute right-[-40px] md:right-0 mt-3.5 w-76 sm:w-80 bg-white border border-gray-100 rounded-3xl shadow-2xl py-4 z-40 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-4 pb-3 border-b border-gray-50 flex items-center justify-between">
                      <span className="text-xs font-display font-semibold text-gray-900">Activity Queue</span>
                      {notifications.length > 0 && (
                        <button
                          onClick={handleClearNotifications}
                          className="text-[10px] text-rose-500 hover:text-rose-600 font-bold tracking-tight cursor-pointer"
                        >
                          Clear All
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto px-1 divide-y divide-gray-50">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-gray-400 flex flex-col items-center justify-center">
                          <Bell className="h-6 w-6 text-gray-200 mb-1.5" />
                          <p className="text-[10.5px] font-semibold text-gray-700">Clean State</p>
                          <p className="text-[9px] text-gray-400">No dynamic activities yet</p>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          return (
                            <div
                              key={notif.id}
                              onClick={() => handleMarkNotificationRead(notif.id)}
                              className={`p-3 flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-gray-50/50 ${
                                !notif.is_read ? 'bg-rose-50/20' : ''
                              }`}
                            >
                              <img
                                src={notif.sender_avatar}
                                alt={notif.sender_name}
                                className="w-8 h-8 rounded-full object-cover border border-gray-50 shadow-xs"
                              />
                              <div className="flex-1 min-w-0 leading-tight text-left">
                                <p className="text-[10.5px] text-gray-700 font-sans">
                                  <span className="font-semibold text-gray-950">@{notif.sender_name.toLowerCase().replace(/\s+/g,'')}</span>{' '}
                                  {notif.type === 'like' && 'liked your post'}
                                  {notif.type === 'comment' && 'commented on your post'}
                                  {notif.type === 'follow' && 'started following you'}
                                  {notif.type === 'share' && 'saved your visual curation'}
                                </p>
                                
                                {notif.post_title && (
                                  <span className="block text-[9.5px] text-gray-400 font-medium truncate mt-0.5 italic">
                                    "{notif.post_title}"
                                  </span>
                                )}

                                {notif.comment_text && (
                                  <p className="text-[9.5px] text-gray-500 bg-gray-50 p-1.5 rounded-lg border border-gray-100 mt-1.5 leading-tight italic">
                                    {notif.comment_text}
                                  </p>
                                )}

                                <span className="block text-[8px] font-mono text-gray-300 mt-1">
                                  {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>

                              {!notif.is_read && (
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 self-center"></span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all cursor-pointer"
                title="Log Out Session"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>

          </div>
        </header>
      )}

      {/* CENTRAL CORE VIEWPORTS PORT */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 md:py-6 pb-24">
        {!currentUser ? (
          <LoginView onLoginSuccess={handleLoginSuccess} toggleLoader={toggleLoader} />
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-250">
            {activeTab === 'home' && (
              <HomeFeed
                searchQuery={searchQuery}
                onSelectCreatorProfile={handleSelectCreatorProfile}
                toggleLoader={toggleLoader}
                activeCategory={activeCategory}
                setActiveCategory={setActiveCategory}
              />
            )}

            {activeTab === 'reels' && (
              <ReelsView
                currentUser={currentUser}
                toggleLoader={toggleLoader}
                onSelectCreatorProfile={handleSelectCreatorProfile}
              />
            )}

            {activeTab === 'upload' && (
              <CreatorStudio
                onSuccess={() => {
                  setActiveTab('home');
                  setActiveCategory('All');
                  setSearchQuery('');
                }}
                toggleLoader={toggleLoader}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                currentUser={currentUser}
                profileUserId={selectedProfileUserId || undefined}
                onUpdateUser={handleUpdateUser}
                onSystemReset={handleSystemResetCompleted}
                toggleLoader={toggleLoader}
              />
            )}
          </div>
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION TRACK TAB (ONLY SHOW IF AUTHENTICATED) */}
      {currentUser && (
        <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-100 px-4 py-2 flex justify-around items-center z-35 shadow-2xl xs:px-12 sm:px-24 md:max-w-md md:rounded-full md:bottom-4 md:mx-auto md:border">
          
          <button
            onClick={() => { setActiveTab('home'); setSelectedProfileUserId(null); setSearchQuery(''); }}
            className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'home' ? 'text-rose-500 scale-105' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Grid className="h-5 w-5" />
            <span className="text-[9px] font-medium mt-1">Feed</span>
          </button>

          <button
            onClick={() => { setActiveTab('reels'); }}
            className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'reels' ? 'text-rose-500 scale-105' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <Film className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 block h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
            </div>
            <span className="text-[9px] font-medium mt-1">Reels</span>
          </button>

          <button
            onClick={() => { setActiveTab('upload'); }}
            className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'upload' ? 'text-rose-500 scale-105' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <PlusCircle className="h-5 w-5" />
            <span className="text-[9px] font-medium mt-1">Upload</span>
          </button>

          <button
            onClick={() => { setSelectedProfileUserId(null); setActiveTab('profile'); }}
            className={`flex flex-col items-center justify-center p-2 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'profile' && !selectedProfileUserId ? 'text-rose-500 scale-105' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <UserIcon className="h-5 w-5" />
            <span className="text-[9px] font-medium mt-1">Profile</span>
          </button>

        </nav>
      )}
    </div>
  );
}
