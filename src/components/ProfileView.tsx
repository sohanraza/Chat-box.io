import React, { useState, useEffect } from 'react';
import { User, Post } from '../types';
import { Edit3, RefreshCw, Trash2, Shield, Eye, Flame, Award, Heart, Loader, UserPlus, UserCheck, Check, Plus } from 'lucide-react';

interface ProfileViewProps {
  currentUser: User | null;
  profileUserId?: string; // Optional: viewing a specific creator's profile
  onUpdateUser: (updated: User) => void;
  onSystemReset: () => void;
  toggleLoader: (show: boolean) => void;
}

export default function ProfileView({
  currentUser,
  profileUserId,
  onUpdateUser,
  onSystemReset,
  toggleLoader
}: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [displayedUser, setDisplayedUser] = useState<any | null>(null);
  const [displayedUserPosts, setDisplayedUserPosts] = useState<Post[]>([]);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [activeTab, setActiveTab] = useState<'pins' | 'activities'>('pins');
  const [resetFinished, setResetFinished] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [postsLoading, setPostsLoading] = useState(false);

  const isOwnProfile = !profileUserId || profileUserId === currentUser?.id;

  // Sync displayed user sequence
  const syncDisplayedUser = async () => {
    if (!currentUser) return;

    if (isOwnProfile) {
      setDisplayedUser(currentUser);
      setName(currentUser.name);
      setBio(currentUser.bio || '');
    } else {
      try {
        const res = await fetch(`/api/users/${profileUserId}`);
        if (res.ok) {
          const fetchedUser = await res.json();
          setDisplayedUser(fetchedUser);
        }
      } catch (err) {
        console.error('Cannot retrieve external user info:', err);
      }
    }
  };

  // Sync user posts sequence
  const fetchUserPosts = async () => {
    const targetId = isOwnProfile ? currentUser?.id : profileUserId;
    if (!targetId) return;

    setPostsLoading(true);
    try {
      const res = await fetch('/api/posts');
      if (res.ok) {
        const allPosts: Post[] = await res.json();
        // filter posts belonging to this creator
        const matching = allPosts.filter(p => p.userId === targetId);
        setDisplayedUserPosts(matching);
      }
    } catch (err) {
      console.error('Failed to load creator pins:', err);
    } finally {
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    syncDisplayedUser();
    fetchUserPosts();
  }, [profileUserId, currentUser]);

  if (!currentUser || !displayedUser) {
    return (
      <div className="py-20 text-center flex flex-col items-center justify-center text-gray-400">
        <Loader className="h-6 w-6 animate-spin text-rose-500 mb-2" />
        <span className="text-xs">Loading profile container...</span>
      </div>
    );
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    toggleLoader(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Data = reader.result as string;
      try {
        const response = await fetch('/api/currentUser/avatar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarData: base64Data })
        });
        
        if (response.ok) {
          const data = await response.json();
          onUpdateUser(data.user);
        } else {
          const errData = await response.json();
          alert(errData.error || 'Failed to update avatar image.');
        }
      } catch (err) {
        console.error('Avatar update failed:', err);
      } finally {
        toggleLoader(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    toggleLoader(true);

    try {
      const response = await fetch('/api/currentUser/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio })
      });

      if (response.ok) {
        const data = await response.json();
        onUpdateUser(data.user);
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Failed to change user bio card:', err);
    } finally {
      toggleLoader(false);
    }
  };

  const handleFollowToggle = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${displayedUser.id}/follow`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        // Update displayed user inline metrics
        setDisplayedUser((prev: any) => prev ? {
          ...prev,
          isFollowed: data.isFollowed,
          followersCount: data.followersCount
        } : null);
      }
    } catch (err) {
      console.error('Follow action failed:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleResetSystem = async () => {
    if (!confirm('Are you sure you want to purge custom pins and clear notification registries? This restores system structures instantly.')) {
      return;
    }

    toggleLoader(true);
    try {
      const response = await fetch('/api/system/reset', { method: 'POST' });
      if (response.ok) {
        onSystemReset();
        setResetFinished(true);
        setTimeout(() => setResetFinished(false), 2000);
      }
    } catch (err) {
      console.error('System reset request failed:', err);
    } finally {
      toggleLoader(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      
      {/* Visual profile header card */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden">
        
        {/* Subtle background decoration */}
        <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600"></div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6 pt-2">
          
          {/* Avatar frame with functional upload overlay if own profile */}
          <div className="relative group flex flex-col items-center col-span-1">
            <div className={`relative w-24 h-24 rounded-full overflow-hidden border-4 border-gray-50/50 shadow-sm bg-gray-50 ${isOwnProfile ? 'cursor-pointer' : ''}`}>
              <img
                src={displayedUser.avatar}
                alt={displayedUser.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {isOwnProfile && (
                <>
                  <label 
                    htmlFor="avatar-file-upload" 
                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity duration-200 text-white text-[10px] font-semibold text-center px-1"
                    id="avatar-hover-label"
                  >
                    Change Photo
                  </label>
                  <input
                    id="avatar-file-upload"
                    type="file"
                    name="avatar"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </>
              )}
            </div>
            
            {/* Direct Change trigger for small screens if own profile */}
            {isOwnProfile && (
              <label 
                htmlFor="avatar-file-upload-mobile" 
                className="mt-2 text-[10.5px] text-rose-500 hover:text-rose-600 font-bold tracking-wide cursor-pointer sm:hidden block animate-pulse"
                id="avatar-mobile-label"
              >
                Update Image
                <input
                  id="avatar-file-upload-mobile"
                  type="file"
                  name="avatar"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* BIO DETAILS BLOCK */}
          <div className="flex-1 space-y-3">
            {isEditing ? (
              <form onSubmit={handleUpdate} className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-100 text-left">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Display Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 animate-in slide-in-from-top-1"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">About Me / Bio</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-neutral-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-neutral-900 text-white px-4 py-1.5 rounded-lg font-semibold active:scale-95 transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                  <div className="text-left">
                    <h1 className="text-xl font-display font-bold text-gray-900">{displayedUser.name}</h1>
                    <span className="text-xs font-mono font-medium text-gray-400">@{displayedUser.username}</span>
                  </div>

                  {isOwnProfile ? (
                    <button
                      onClick={() => {
                        setName(displayedUser.name);
                        setBio(displayedUser.bio || '');
                        setIsEditing(true);
                      }}
                      className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-neutral-900 border border-gray-200 hover:bg-gray-50 px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer self-center sm:self-start shadow-2xs"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit Profile Info</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleFollowToggle}
                      className={`flex items-center gap-1.5 text-xs px-4 py-2 rounded-full font-bold transition-all cursor-pointer self-center sm:self-start shadow-sm active:scale-95 ${
                        displayedUser.isFollowed
                          ? 'bg-neutral-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                          : 'bg-rose-500 text-white hover:bg-rose-600'
                      }`}
                    >
                      {followLoading ? (
                        <Loader className="h-3.5 w-3.5 animate-spin" />
                      ) : displayedUser.isFollowed ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Connected</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>Follow Creator</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="text-gray-600 text-xs leading-relaxed max-w-xl text-left">
                  {displayedUser.bio || "No profile bio completed yet."}
                </p>
              </>
            )}

            {/* Profile Followers Network counts */}
            <div className="flex justify-center sm:justify-start gap-4 pt-2">
              <div className="text-center sm:text-left">
                <span className="block text-sm font-semibold font-mono text-gray-900">{displayedUser.followersCount.toLocaleString()}</span>
                <span className="text-[10px] text-gray-400 uppercase font-medium tracking-wide">Followers</span>
              </div>
              <div className="border-r border-gray-100"></div>
              <div className="text-center sm:text-left">
                <span className="block text-sm font-semibold font-mono text-gray-900">{displayedUser.followingCount.toLocaleString()}</span>
                <span className="text-[10px] text-gray-400 uppercase font-medium tracking-wide">Following</span>
              </div>
              <div className="border-r border-gray-100"></div>
              <div className="text-center sm:text-left">
                <span className="block text-sm font-semibold font-mono text-gray-900">{displayedUserPosts.length}</span>
                <span className="text-[10px] text-gray-400 uppercase font-medium tracking-wide">Visual Pins</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Pins Boards grid segment */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        
        {/* Left column: Creator-designed Pins Grid */}
        <div className="md:col-span-8 bg-white border border-gray-150 rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex border-b border-gray-100 pb-2">
            <button
              onClick={() => setActiveTab('pins')}
              className={`pb-1 text-xs font-semibold uppercase tracking-wider relative cursor-pointer px-1 mr-4 transition-all ${
                activeTab === 'pins' ? 'text-gray-900 border-b-2 border-rose-500' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              Published Works ({displayedUserPosts.length})
            </button>
            {isOwnProfile && (
              <button
                onClick={() => setActiveTab('activities')}
                className={`pb-1 text-xs font-semibold uppercase tracking-wider relative cursor-pointer px-1 transition-all ${
                  activeTab === 'activities' ? 'text-gray-900 border-b-2 border-rose-500' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Account Activity
              </button>
            )}
          </div>

          {activeTab === 'pins' ? (
            postsLoading ? (
              <div className="py-12 text-center text-xs text-gray-400">
                Syncing creator visual pins...
              </div>
            ) : displayedUserPosts.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                No pins created yet under this workspace.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {displayedUserPosts.map(p => (
                  <div key={p.id} className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-gray-100 group shadow-2xs">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-white text-left">
                      <p className="text-[10px] font-bold truncate">{p.title}</p>
                      <p className="text-[8px] opacity-75 font-mono">Likes: {p.likesCount}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2 text-xs text-left">
              <div className="border border-emerald-50 bg-emerald-50/20 px-3 py-2.5 rounded-xl text-emerald-800 flex items-center justify-between">
                <span>Created session account @{displayedUser.username}</span>
                <span className="font-mono text-[9px] opacity-75">12:12:04 UTC</span>
              </div>
              <div className="border border-gray-100 bg-gray-50/30 px-3 py-2.5 rounded-xl text-gray-500 flex items-center justify-between">
                <span>Registered system follow loops with webhook channel</span>
                <span className="font-mono text-[9px] opacity-75">Active</span>
              </div>
            </div>
          )}
        </div>

        {/* Right column: System Housekeeping Operations if own profile, else Creator Badges */}
        <div className="md:col-span-4 bg-white border border-gray-150 rounded-3xl p-5 md:p-6 shadow-sm space-y-4 flex flex-col justify-between">
          {isOwnProfile ? (
            <>
              <div className="space-y-1.5 text-xs text-gray-500 text-left">
                <h3 className="font-display font-semibold text-gray-900 text-sm flex items-center gap-1.5">
                  <Shield className="h-4.5 w-4.5 text-rose-500" />
                  <span>System Operations</span>
                </h3>
                <p className="text-[10px] tracking-wide text-gray-400 leading-normal">
                  Perform dynamic housekeeping overrides. Clears client database configurations immediately back to their pristine default seeded parameters.
                </p>
              </div>

              <div className="space-y-2">
                {resetFinished && (
                  <p className="text-[10px] text-emerald-600 font-medium text-center animate-pulse">
                    ✓ Cache memory cleared successfully
                  </p>
                )}

                <button
                  onClick={handleResetSystem}
                  className="w-full bg-slate-50 hover:bg-rose-50 hover:text-rose-700 text-gray-600 border border-gray-100 hover:border-rose-100 p-3 rounded-2xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Reset Database Sandbox</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-left">
              <h3 className="font-display font-bold text-gray-900 text-xs uppercase tracking-wider">Creator Certification</h3>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-rose-50/40 rounded-2xl border border-rose-100/10">
                  <div className="h-8 w-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-500 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-gray-800">Verified Original</h5>
                    <p className="text-[9px] text-gray-400">Authentic graphic layout specs compiled dynamically.</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-amber-50/40 rounded-2xl border border-amber-100/10 animate-pulse">
                  <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 font-bold text-xs">
                    ★
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-gray-800">Featured Rising Star</h5>
                    <p className="text-[9px] text-gray-400">Selected for the premium global masonry feed stream.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
