import React, { useState, useEffect, useRef } from 'react';
import { Post, User } from '../types';
import { Heart, Bookmark, MessageSquare, Send, Volume2, VolumeX, Plus, Check, Loader, Play, Pause, X, Film, Share2 } from 'lucide-react';

interface ReelsViewProps {
  currentUser: User;
  toggleLoader: (show: boolean) => void;
  onSelectCreatorProfile?: (userId: string) => void; // Route to profile view
}

// Custom Single Reel Item Component for accurate video controls
function ReelItem({
  post,
  isActive,
  currentUser,
  onLike,
  onSave,
  onSelectCreatorProfile,
  onOpenComments
}: {
  key?: any;
  post: Post;
  isActive: boolean;
  currentUser: User;
  onLike: (postId: string, liked: boolean) => void;
  onSave: (postId: string, saved: boolean) => void;
  onSelectCreatorProfile?: (userId: string) => void;
  onOpenComments: (post: Post) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFollowed, setIsFollowed] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [liked, setLiked] = useState(post.likedByMe ?? false);
  const [saved, setSaved] = useState(post.savedByMe ?? false);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [savesCount, setSavesCount] = useState(post.savesCount);
  const [showPlayOverlay, setShowPlayOverlay] = useState(false);

  // Reels interactive enhancements states
  const [showComments, setShowComments] = useState(false);
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [localCommentText, setLocalCommentText] = useState('');
  const [commentsListLoading, setCommentsListLoading] = useState(false);
  const [showCopiedAlert, setShowCopiedAlert] = useState(false);

  // Sync follow state with creator records on startup
  useEffect(() => {
    const checkFollowStatus = async () => {
      try {
        const res = await fetch(`/api/users/${post.userId}`);
        if (res.ok) {
          const profile = await res.json();
          setIsFollowed(profile.isFollowed);
        }
      } catch (err) {
        console.warn('Cannot fetch followed state:', err);
      }
    };
    checkFollowStatus();
  }, [post.userId]);

  // Sync comment details and count on mount/post change
  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await fetch(`/api/posts/${post.id}/comments`);
        if (res.ok) {
          const data = await res.json();
          setCommentsList(data);
        }
      } catch (err) {
        console.warn('Comments fetch failed:', err);
      }
    };
    fetchComments();
  }, [post.id]);

  // Sync props likes/saves
  useEffect(() => {
    setLiked(post.likedByMe ?? false);
    setSaved(post.savedByMe ?? false);
    setLikesCount(post.likesCount);
    setSavesCount(post.savesCount);
  }, [post]);

  // Video playback management based on view state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      setIsPlaying(true);
      video.currentTime = 0;
      video.play().catch(err => {
        console.log('Autoplay muted stream recovery:', err);
      });
    } else {
      video.pause();
    }
  }, [isActive]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().catch(err => console.log(err));
      setIsPlaying(true);
    }
    setShowPlayOverlay(true);
    setTimeout(() => setShowPlayOverlay(false), 500);
  };

  const handleFollowToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followLoading) return;
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${post.userId}/follow`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setIsFollowed(data.isFollowed);
      }
    } catch (err) {
      console.error('Follow toggle issue:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleLikeToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const newLikedState = !liked;
    setLiked(newLikedState);
    setLikesCount(prev => prev + (newLikedState ? 1 : -1));
    onLike(post.id, newLikedState);

    try {
      await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
    } catch (err) {
      console.error('Like error:', err);
    }
  };

  const handleSaveToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const newSavedState = !saved;
    setSaved(newSavedState);
    setSavesCount(prev => prev + (newSavedState ? 1 : -1));
    onSave(post.id, newSavedState);

    try {
      await fetch(`/api/posts/${post.id}/save`, { method: 'POST' });
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/?feed=reels&post=${post.id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setShowCopiedAlert(true);
      setTimeout(() => setShowCopiedAlert(false), 2000);
    }).catch(err => {
      console.error('Clipboard copy failed:', err);
    });
  };

  const handleAddLocalComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localCommentText.trim()) return;

    const originalCommentText = localCommentText;
    setLocalCommentText(''); // optimistic clear
    setCommentsListLoading(true);

    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: originalCommentText })
      });
      if (res.ok) {
        const fresh = await res.json();
        setCommentsList(prev => [...prev, fresh]);
      }
    } catch (err) {
      console.error('Interactive comment submission failed:', err);
    } finally {
      setCommentsListLoading(false);
    }
  };

  return (
    <div className="w-full h-full snap-start snap-always relative bg-black flex items-center justify-center overflow-hidden">
      
      {/* Native HTML5 Video Element */}
      <video
        ref={videoRef}
        src={post.media_url || post.imageUrl}
        loop
        muted={isMuted}
        playsInline
        onClick={togglePlay}
        className="absolute inset-0 w-full h-full object-cover cursor-pointer z-0"
      />

      {/* Tap Feedback Indicator Overlay */}
      {showPlayOverlay && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none transition-all duration-300">
          <div className="bg-black/50 p-4 rounded-full animate-ping">
            {isPlaying ? (
              <Play className="h-10 w-10 text-white fill-current" />
            ) : (
              <Pause className="h-10 w-10 text-white fill-current" />
            )}
          </div>
        </div>
      )}

      {/* Slide-in visual alert when shared */}
      {showCopiedAlert && (
        <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black/85 backdrop-blur-md border border-white/10 rounded-2xl px-5 py-3 flex items-center gap-2.5 z-50 animate-in zoom-in-95 duration-150 shadow-2xl">
          <Share2 className="h-4 w-4 text-emerald-400 animate-bounce" />
          <span className="text-xs font-semibold text-white font-sans tracking-wide">Link copied to clipboard!</span>
        </div>
      )}

      {/* Ambient Gradient Shade top & bottom */}
      <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/50 to-transparent z-10 pointer-events-none" />

      {/* Floating Left: Creator bio context container */}
      <div className="absolute left-4 bottom-5 right-18 z-20 text-white space-y-2 pointer-events-auto">
        
        {/* Creator Info details */}
        <div className="flex items-center gap-2">
          <div 
            onClick={() => onSelectCreatorProfile?.(post.userId)}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <img
              src={post.creatorAvatar}
              alt={post.creatorName}
              className="w-9 h-9 rounded-full border border-white/40 object-cover shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="leading-tight">
              <p className="text-xs font-semibold text-white tracking-wide flex items-center gap-1">
                <span>@{post.creatorName.toLowerCase().replace(/\s+/g, '')}</span>
              </p>
              <p className="text-[10px] text-gray-300 font-mono">Creator</p>
            </div>
          </div>

          {/* Follow toggle button */}
          {post.userId !== currentUser.id && (
            <button
              onClick={handleFollowToggle}
              className={`ml-2 px-3 py-1 rounded-full text-[10px] font-bold tracking-tight transition-all flex items-center gap-0.5 shadow-sm active:scale-95 cursor-pointer ${
                isFollowed
                  ? 'bg-white/20 text-white border border-white/20 hover:bg-white/30'
                  : 'bg-rose-500 text-white hover:bg-rose-600'
              }`}
            >
              {followLoading ? (
                <Loader className="h-2.5 w-2.5 animate-spin" />
              ) : isFollowed ? (
                <>
                  <Check className="h-2.5 w-2.5" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <Plus className="h-2.5 w-2.5" />
                  <span>Follow</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Text descriptions detail block */}
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-gray-100 font-sans tracking-wide">
            {post.title}
          </h4>
          <p className="text-[11px] text-gray-300 tracking-normal leading-relaxed line-clamp-2">
            {post.description}
          </p>
        </div>

        {/* Category Label */}
        <div className="flex items-center gap-2">
          <span className="inline-block bg-white/20 backdrop-blur-md border border-white/10 text-[9px] text-white font-semibold font-mono tracking-wider uppercase px-2.5 py-0.5 rounded-full">
            {post.category}
          </span>
        </div>

        {/* Interactive inline comment input box / toggle section directly underneath descriptions */}
        {showComments && (
          <div className="mt-2.5 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl p-3 space-y-2 max-w-[340px] animate-in slide-in-from-bottom-2 duration-150 relative z-30" id={`inline-comments-${post.id}`}>
            <div className="flex items-center justify-between border-b border-white/5 pb-1 text-[10px] font-bold tracking-wide text-rose-300">
              <span>dialogues ({commentsList.length})</span>
              <button 
                onClick={() => setShowComments(false)}
                className="text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                hide
              </button>
            </div>
            
            <div className="space-y-1.5 max-h-[80px] overflow-y-auto scrollbar-none text-left">
              {commentsListLoading ? (
                <div className="text-[9px] text-gray-400 py-1 flex items-center justify-center gap-1">
                  <Loader className="h-2.5 w-2.5 animate-spin text-rose-500" />
                  <span>Submitting...</span>
                </div>
              ) : commentsList.length === 0 ? (
                <div className="text-[9px] text-gray-400 py-1 italic">No comments yet. Write a reflection below!</div>
              ) : (
                commentsList.map(c => (
                  <div key={c.id} className="text-[10px] text-gray-300 leading-tight">
                    <span className="font-bold text-rose-200">@{c.user_name}: </span>
                    <span>{c.text}</span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddLocalComment} className="flex gap-1.5 pt-1">
              <input
                type="text"
                required
                maxLength={100}
                placeholder="Type dynamic comment reflection..."
                value={localCommentText}
                onChange={(e) => setLocalCommentText(e.target.value)}
                className="flex-1 bg-white/10 border border-white/15 hover:border-white/20 rounded-xl px-2.5 py-1.5 text-[10px] text-white placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-rose-500"
                id={`comment-input-${post.id}`}
              />
              <button 
                type="submit" 
                className="bg-rose-500 hover:bg-rose-600 px-3 rounded-xl text-[9px] font-bold text-white transition-all active:scale-95 cursor-pointer flex items-center justify-center"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>
          </div>
        )}

      </div>

      {/* Floating Right: Action Column Controls */}
      <div className="absolute right-3 bottom-6 flex flex-col items-center gap-4.5 z-20">
        
        {/* Like Button: changes beautifully to red when active */}
        <div className="flex flex-col items-center">
          <button
            onClick={handleLikeToggle}
            className={`p-3 rounded-full transition-all duration-300 shadow-md cursor-pointer ${
              liked 
                ? 'bg-red-600 text-white scale-110 border border-red-500 animate-pulse' 
                : 'bg-black/40 hover:bg-black/60 text-white border border-white/10'
            }`}
            id={`like-button-${post.id}`}
          >
            <Heart className={`h-4.5 w-4.5 ${liked ? 'fill-current text-white' : ''}`} />
          </button>
          <span className="text-[10px] text-white font-mono font-medium mt-1 drop-shadow-md">
            {likesCount}
          </span>
        </div>

        {/* Comment Button: opens clean inline input box/toggle section underneath descriptions */}
        <div className="flex flex-col items-center">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowComments(!showComments);
            }}
            className={`p-3 rounded-full transition-all duration-300 shadow-md cursor-pointer ${
              showComments 
                ? 'bg-rose-500 text-white scale-110 border border-rose-400' 
                : 'bg-black/40 hover:bg-black/60 text-white border border-white/10'
            }`}
            title="Toggle reflective dialogues drawer"
            id={`comment-toggle-${post.id}`}
          >
            <MessageSquare className="h-4.5 w-4.5" />
          </button>
          <span className="text-[10px] text-white font-mono font-medium mt-1 drop-shadow-md">
            {commentsList.length}
          </span>
        </div>

        {/* Share Button: Copies link and triggers toast style alert */}
        <div className="flex flex-col items-center">
          <button
            onClick={handleShare}
            className="p-3 bg-black/40 hover:bg-black/60 text-white border border-white/10 rounded-full transition-all shadow-md active:scale-95 cursor-pointer"
            title="Share Reel link"
            id={`share-button-${post.id}`}
          >
            <Share2 className="h-4.5 w-4.5" />
          </button>
          <span className="text-[10px] text-white font-mono font-medium mt-1 drop-shadow-md">
            Share
          </span>
        </div>

        {/* Save/Bookmark action key */}
        <div className="flex flex-col items-center">
          <button
            onClick={handleSaveToggle}
            className={`p-3 rounded-full transition-all duration-300 shadow-md cursor-pointer ${
              saved 
                ? 'bg-amber-500 text-white scale-110 border border-amber-400' 
                : 'bg-black/40 hover:bg-black/60 text-white border border-white/10'
            }`}
            id={`save-button-${post.id}`}
          >
            <Bookmark className={`h-4.5 w-4.5 ${saved ? 'fill-current' : ''}`} />
          </button>
          <span className="text-[10px] text-white font-mono font-medium mt-1 drop-shadow-md">
            {savesCount}
          </span>
        </div>

        {/* Audio Mute toggle action key */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsMuted(!isMuted);
          }}
          className="p-3 bg-black/40 hover:bg-black/60 text-white border border-white/10 rounded-full transition-all shadow-md mt-1 cursor-pointer"
          title="Toggle audio volume"
          id={`volume-button-${post.id}`}
        >
          {isMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5 text-emerald-400" />}
        </button>

      </div>

    </div>
  );
}

export default function ReelsView({ currentUser, toggleLoader, onSelectCreatorProfile }: ReelsViewProps) {
  const [reels, setReels] = useState<Post[]>([]);
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Comments Bottom drawer slide properties
  const [commentDrawerPost, setCommentDrawerPost] = useState<Post | null>(null);
  const [postComments, setPostComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);

  const fetchReels = async () => {
    try {
      const res = await fetch('/api/posts?is_video=1');
      if (res.ok) {
        const data = await res.json();
        setReels(data);
      }
    } catch (err) {
      console.error('Cannot retrieve video reels posts queue:', err);
    }
  };

  useEffect(() => {
    fetchReels();
  }, []);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;

    const scrollTop = container.scrollTop;
    const height = container.clientHeight;
    // Round to find nearest snapped video container index
    const index = Math.round(scrollTop / height);
    if (index >= 0 && index < reels.length && index !== activeReelIndex) {
      setActiveReelIndex(index);
    }
  };

  const handleLikeSynced = (postId: string, liked: boolean) => {
    setReels(prev =>
      prev.map(r => {
        if (r.id === postId) {
          const delta = liked ? 1 : -1;
          return { ...r, likedByMe: liked, likesCount: Math.max(0, r.likesCount + delta) };
        }
        return r;
      })
    );
  };

  const handleSaveSynced = (postId: string, saved: boolean) => {
    setReels(prev =>
      prev.map(r => {
        if (r.id === postId) {
          const delta = saved ? 1 : -1;
          return { ...r, savedByMe: saved, savesCount: Math.max(0, r.savesCount + delta) };
        }
        return r;
      })
    );
  };

  // Open comments bottom draw
  const handleOpenComments = async (post: Post) => {
    setCommentDrawerPost(post);
    setNewCommentText('');
    setCommentsLoading(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setPostComments(data);
      }
    } catch (err) {
      console.error('Comments fetching failed:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDrawerPost || !newCommentText.trim()) return;

    const submittingText = newCommentText;
    setNewCommentText(''); // optimistic clear
    
    try {
      const res = await fetch(`/api/posts/${commentDrawerPost.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: submittingText })
      });
      if (res.ok) {
        const freshComment = await res.json();
        setPostComments(prev => [...prev, freshComment]);
      }
    } catch (err) {
      console.error('Comment save issue:', err);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      
      {reels.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center bg-white border border-gray-100 rounded-3xl p-8 max-w-sm mx-auto shadow-sm">
          <div className="h-12 w-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 mb-3">
            <Film className="h-6 w-6 animate-pulse" />
          </div>
          <p className="text-gray-900 font-semibold text-sm">No Video Reels Published Yet</p>
          <p className="text-gray-400 text-xs mt-1">Be the first to upload an interactive vertical Video Reel in the Creator Studio!</p>
        </div>
      ) : (
        <div className="relative w-full max-w-[420px] bg-black rounded-[32px] overflow-hidden shadow-2xl border-4 border-neutral-900">
          
          {/* Header Title Accent */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
            <span className="block h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
            <span className="text-[10px] text-white font-mono font-bold uppercase tracking-widest">Chat Box Reels</span>
          </div>

          {/* Core Vertical Container (Snap-scrolling vertical lock) */}
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="w-full h-[calc(100vh-140px)] md:h-[680px] overflow-y-scroll snap-y snap-mandatory scrollbar-none relative"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {reels.map((reel, index) => (
              <ReelItem
                key={reel.id}
                post={reel}
                isActive={index === activeReelIndex && !commentDrawerPost}
                currentUser={currentUser}
                onLike={handleLikeSynced}
                onSave={handleSaveSynced}
                onSelectCreatorProfile={onSelectCreatorProfile}
                onOpenComments={handleOpenComments}
              />
            ))}
          </div>

          {/* SLIDE-UP GLASSMORPHIC COMMENTS OVERLAY SYSTEM */}
          {commentDrawerPost && (
            <div className="absolute inset-0 bg-black/60 z-35 flex flex-col justify-end transition-all duration-300">
              
              {/* Tap backdrop area to collapse */}
              <div 
                className="absolute inset-0 z-0 cursor-pointer"
                onClick={() => setCommentDrawerPost(null)}
              />

              {/* Drawer Content block */}
              <div className="relative z-10 w-full min-h-[420px] max-h-[500px] bg-neutral-900/95 backdrop-blur-xl border-t border-white/15 rounded-t-[28px] overflow-hidden flex flex-col animate-in slide-in-from-bottom-6 duration-200 text-white">
                
                {/* Header elements detail */}
                <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                  <div className="leading-tight">
                    <h5 className="text-xs font-semibold text-white">Interactive Reel Dialogues</h5>
                    <p className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[280px]">"{commentDrawerPost.title}"</p>
                  </div>
                  <button 
                    onClick={() => setCommentDrawerPost(null)}
                    className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Comment feeds section */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {commentsLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center text-gray-400">
                      <Loader className="h-5 w-5 animate-spin text-rose-500 mb-2" />
                      <span className="text-[10px]">Syncing comments stream...</span>
                    </div>
                  ) : postComments.length === 0 ? (
                    <div className="py-12 text-center text-gray-500">
                      <p className="text-xs font-bold text-gray-400">No Dialogue Yet</p>
                      <p className="text-[10px] text-gray-500 mt-1">Speak first! Type your thoughts below.</p>
                    </div>
                  ) : (
                    postComments.map((comment) => (
                      <div key={comment.id} className="flex items-start gap-3">
                        <img
                          src={comment.user_avatar}
                          alt={comment.user_name}
                          className="w-7 h-7 rounded-full object-cover border border-white/10"
                        />
                        <div className="flex-1 bg-white/5 border border-white-[0.05] p-3 rounded-2xl rounded-tl-none">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-rose-300">@{comment.user_name}</span>
                            <span className="text-[8px] font-mono text-gray-500">
                              {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-200 mt-1 leading-normal font-sans">
                            {comment.text}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Submit New Comment Stream Input Form */}
                <form 
                  onSubmit={handlePostComment}
                  className="p-4 bg-black/40 border-t border-white/10 flex gap-2"
                >
                  <input
                    type="text"
                    required
                    maxLength={140}
                    placeholder="Enter visual reflection comment..."
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    className="flex-1 bg-white/10 border border-white/10 hover:border-white/20 focus:border-rose-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-gray-500 focus:outline-none transition-all font-sans"
                  />
                  <button
                    type="submit"
                    className="bg-rose-500 hover:bg-rose-600 text-white rounded-xl px-3.5 flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                    title="Publish comment"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>

              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
