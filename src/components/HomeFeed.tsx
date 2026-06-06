import React, { useState, useEffect } from 'react';
import { Post } from '../types';
import { Heart, Bookmark, MessageSquare, Send, Search, Sparkles, X, Play, Pause, Eye, Volume2, VolumeX, Check, Plus } from 'lucide-react';
import { CATEGORIES } from '../data';

interface HomeFeedProps {
  searchQuery: string;
  onSelectCreatorProfile?: (userId: string) => void;
  toggleLoader: (show: boolean) => void;
  activeCategory: string;
  setActiveCategory: (cat: string) => void;
}

export default function HomeFeed({
  searchQuery,
  onSelectCreatorProfile,
  toggleLoader,
  activeCategory,
  setActiveCategory
}: HomeFeedProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [hoveredPostId, setHoveredPostId] = useState<string | null>(null);

  // Selected Pin Modal detail view state
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [modalComments, setModalComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [modalMuted, setModalMuted] = useState(true);

  // Fetch posts from db based on category and current search text query
  const fetchPosts = async () => {
    try {
      let url = '/api/posts';
      const params = new URLSearchParams();
      if (activeCategory !== 'All') params.append('category', activeCategory);
      if (searchQuery) params.append('search', searchQuery);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setPosts(data);
      }
    } catch (err) {
      console.error('Cannot retrieve posts database queue:', err);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [activeCategory, searchQuery]);

  const handleLike = async (postId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const response = await fetch(`/api/posts/${postId}/like`, { method: 'POST' });
      if (response.ok) {
        const data = await response.json();
        
        // Sync local stream array
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return { ...p, likedByMe: data.likedByMe, likesCount: data.likesCount };
          }
          return p;
        }));

        // Sync local modal state if active
        if (selectedPost && selectedPost.id === postId) {
          setSelectedPost(prev => prev ? { ...prev, likedByMe: data.likedByMe, likesCount: data.likesCount } : null);
        }
      }
    } catch (err) {
      console.error('Failed to register dynamic like:', err);
    }
  };

  const handleSave = async (postId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const response = await fetch(`/api/posts/${postId}/save`, { method: 'POST' });
      if (response.ok) {
        const data = await response.json();
        
        // Sync local stream array
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            return { ...p, savedByMe: data.savedByMe, savesCount: data.savesCount };
          }
          return p;
        }));

        // Sync local modal state if active
        if (selectedPost && selectedPost.id === postId) {
          setSelectedPost(prev => prev ? { ...prev, savedByMe: data.savedByMe, savesCount: data.savesCount } : null);
        }
      }
    } catch (err) {
      console.error('Failed to register saves metrics:', err);
    }
  };

  // Open detailed view modal as required
  const handleOpenDetails = async (post: Post) => {
    setSelectedPost(post);
    setNewCommentText('');
    setModalComments([]);
    setCommentsLoading(true);

    try {
      const res = await fetch(`/api/posts/${post.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setModalComments(data);
      }
    } catch (err) {
      console.error('Comments retrieval failed:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleSubmitModalComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !newCommentText.trim()) return;

    const textToSubmit = newCommentText;
    setNewCommentText(''); // optimistic clear
    
    try {
      const res = await fetch(`/api/posts/${selectedPost.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSubmit })
      });
      if (res.ok) {
        const freshComment = await res.json();
        setModalComments(prev => [...prev, freshComment]);
      }
    } catch (err) {
      console.error('Failed to publish comment:', err);
    }
  };

  return (
    <div className="w-full space-y-6">
      
      {/* Sliding Horizontal Navigation Capsules */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 sticky top-[56px] bg-white/90 backdrop-blur-md z-10 scrollbar-none -mx-4 px-4 py-2 border-b border-gray-50">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
              activeCategory === cat
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <div className="bg-gray-100 p-4 rounded-full mb-3 text-gray-400">
            <Search className="h-6 w-6" />
          </div>
          <p className="text-gray-900 font-medium font-display text-base">No items found matching</p>
          <p className="text-gray-400 text-xs max-w-sm mt-1">
            " {searchQuery || activeCategory} " hasn't been uploaded yet. Try creating a Pin in our Studio Hub!
          </p>
        </div>
      ) : (
        /* Immersive Pinterest columns rendering system */
        <div className="pinterest-masonry w-full">
          {posts.map((post) => (
            <div
              key={post.id}
              className="pinterest-card relative bg-white border border-gray-100/40 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer"
              onMouseEnter={() => setHoveredPostId(post.id)}
              onMouseLeave={() => setHoveredPostId(null)}
              onClick={() => handleOpenDetails(post)}
            >
              
              {/* Media Cell Wrapper */}
              <div className="relative overflow-hidden w-full bg-neutral-100">
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover transform scale-100 group-hover:scale-[1.03] transition-transform duration-500 rounded-t-3xl"
                  style={{ display: 'block' }}
                />

                {/* Video Indicator Capsule layout */}
                {post.is_video === 1 && (
                  <div className="absolute top-3 left-3 bg-neutral-950/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] font-bold text-white tracking-widest uppercase flex items-center gap-1.5 z-10 shadow-md">
                    <span className="block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse"></span>
                    <span>Reel</span>
                  </div>
                )}

                {/* Simulated Floating hover layer controls */}
                <div className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15 flex flex-col justify-between p-4 transition-opacity duration-200 ${
                  hoveredPostId === post.id ? 'opacity-100' : 'opacity-0'
                }`}>
                  <div className="flex justify-end">
                    <button
                      onClick={(e) => handleSave(post.id, e)}
                      className={`flex items-center gap-1 text-xs font-semibold px-4 py-2 rounded-full shadow-md transition-all active:scale-95 cursor-pointer ${
                        post.savedByMe 
                          ? 'bg-rose-500 text-white' 
                          : 'bg-white text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <Bookmark className="h-3 w-3 fill-current" />
                      <span>{post.savedByMe ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="bg-white/20 backdrop-blur-md text-[10px] text-white px-2 py-0.5 rounded-md font-mono tracking-wide uppercase">
                      {post.category}
                    </span>
                    <h3 className="text-white font-medium font-sans text-sm line-clamp-1">
                      {post.title}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Dynamic bottom details block */}
              <div className="p-3.5 space-y-2.5">
                <p className="text-gray-500 text-[11.5px] line-clamp-2 leading-relaxed">
                  {post.description}
                </p>

                {/* Split Creator Bio details / Action keys */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onSelectCreatorProfile) onSelectCreatorProfile(post.userId);
                    }}
                    className="flex items-center gap-2 hover:opacity-85 transition-all text-left"
                    title="View Artist Profile"
                  >
                    <img
                      src={post.creatorAvatar}
                      alt={post.creatorName}
                      className="w-6 h-6 rounded-full border border-gray-100 object-cover shadow-xs"
                    />
                    <div className="leading-none">
                      <span className="text-[11.5px] font-semibold text-gray-800 hover:text-rose-500 transition-colors line-clamp-1">
                        {post.creatorName}
                      </span>
                    </div>
                  </div>

                  {/* AJAX Interaction Row */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleLike(post.id, e)}
                      className={`flex items-center gap-1 p-1 rounded-lg transition-colors cursor-pointer ${
                        post.likedByMe ? 'text-rose-500 bg-rose-50' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${post.likedByMe ? 'fill-current' : ''}`} />
                      <span className="text-xs font-semibold font-mono">{post.likesCount}</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetails(post);
                      }}
                      className="p-1 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 transition-all cursor-pointer"
                      title="View Pin detail"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* FULL WIDTH HIGH RESOLUTION MEDIA ELEMENT MODAL */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          
          <div className="bg-white rounded-[32px] overflow-hidden max-w-4xl w-full flex flex-col md:flex-row shadow-2xl relative max-h-[90vh] md:max-h-[640px] animate-in zoom-in-95 duration-200 border border-gray-100">
            
            {/* Close Button overlay */}
            <button
              onClick={() => setSelectedPost(null)}
              className="absolute top-4 right-4 z-45 bg-black/60 hover:bg-black/80 text-white rounded-full p-2 transition-colors cursor-pointer"
              title="Close details modal"
            >
              <X className="h-4.5 w-4.5" />
            </button>

            {/* Left Media Column (Plays loop video or high resolution image in full width) */}
            <div className="w-full md:w-3/5 bg-black flex items-center justify-center relative min-h-[260px] md:min-h-0 border-r border-gray-50">
              
              {selectedPost.is_video === 1 ? (
                <div className="relative w-full h-full min-h-[300px] flex items-center justify-center">
                  <video
                    src={selectedPost.media_url || selectedPost.imageUrl}
                    loop
                    muted={modalMuted}
                    autoPlay
                    playsInline
                    className="w-full max-h-[640px] h-full object-contain"
                  />
                  
                  {/* Floating Sound controls inside Video */}
                  <button
                    onClick={() => setModalMuted(!modalMuted)}
                    className="absolute bottom-4 right-4 p-2.5 bg-black/65 hover:bg-black/85 text-white border border-white/10 rounded-full transition-all z-20"
                    title="Volume mute toggle"
                  >
                    {modalMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
                  </button>

                  <div className="absolute top-4 left-4 z-20 bg-neutral-950/80 px-3 py-1 rounded-full text-[9px] font-bold text-white tracking-widest uppercase flex items-center gap-1 shadow-md border border-white/10">
                    <span className="block h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                    <span>Reel Player</span>
                  </div>
                </div>
              ) : (
                <img
                  src={selectedPost.imageUrl}
                  alt={selectedPost.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[640px] h-full object-contain"
                />
              )}

            </div>

            {/* Right Pane Column: Title details, Description and Interactive Dialogue thread */}
            <div className="w-full md:w-2/5 flex flex-col h-[50vh] md:h-auto max-h-[640px] bg-white">
              
              {/* Header profile of creator */}
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <div 
                  onClick={() => {
                    setSelectedPost(null);
                    if (onSelectCreatorProfile) onSelectCreatorProfile(selectedPost.userId);
                  }}
                  className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <img
                    src={selectedPost.creatorAvatar}
                    alt={selectedPost.creatorName}
                    className="w-8 h-8 rounded-full object-cover border border-gray-100"
                  />
                  <div className="leading-tight">
                    <span className="text-xs font-semibold text-gray-900 block hover:text-rose-500">
                      {selectedPost.creatorName}
                    </span>
                    <span className="text-[9px] text-gray-400">View Creative Profile</span>
                  </div>
                </div>
              </div>

              {/* Center Scroll Details */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                
                {/* Text details content */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="bg-rose-50 text-rose-600 px-2 py-0.5 rounded-md text-[9px] font-mono tracking-widest font-bold uppercase border border-rose-100/10">
                      {selectedPost.category}
                    </span>
                    <span className="text-[9px] text-gray-400 font-mono">
                      {new Date(selectedPost.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-gray-900 font-display">
                    {selectedPost.title}
                  </h4>
                  <p className="text-[11.5px] text-gray-500 leading-relaxed font-sans">
                    {selectedPost.description}
                  </p>
                </div>

                {/* Interactions counter line */}
                <div className="flex items-center gap-3 pt-2 text-gray-400 border-t border-gray-50">
                  
                  <button
                    onClick={() => handleLike(selectedPost.id)}
                    className={`flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-full transition-colors ${
                      selectedPost.likedByMe ? 'bg-rose-50 text-rose-500 border border-rose-100' : 'hover:bg-gray-50 text-gray-600'
                    }`}
                  >
                    <Heart className={`h-3 w-3 ${selectedPost.likedByMe ? 'fill-current' : ''}`} />
                    <span>{selectedPost.likesCount} Liked</span>
                  </button>

                  <button
                    onClick={() => handleSave(selectedPost.id)}
                    className={`flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-full transition-colors ${
                      selectedPost.savedByMe ? 'bg-amber-50 text-amber-600 border border-amber-100' : 'hover:bg-gray-50 text-gray-600'
                    }`}
                  >
                    <Bookmark className={`h-3 w-3 ${selectedPost.savedByMe ? 'fill-current' : ''}`} />
                    <span>{selectedPost.savesCount} Saved</span>
                  </button>

                </div>

                {/* Dialogues list */}
                <div className="space-y-3 pt-3">
                  <h5 className="text-[11px] uppercase font-bold tracking-wider text-gray-400">Dialogue Thread</h5>
                  
                  {commentsLoading ? (
                    <div className="py-4 text-center text-xs text-gray-400">
                      Loading interactive stream...
                    </div>
                  ) : modalComments.length === 0 ? (
                    <div className="py-4 text-center text-[10.5px] text-gray-400 italic">
                      No comments yet. Start the conversation!
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {modalComments.map((comment) => (
                        <div key={comment.id} className="flex items-start gap-2.5">
                          <img
                            src={comment.user_avatar}
                            alt={comment.user_name}
                            className="w-6.5 h-6.5 rounded-full object-cover border border-gray-50"
                          />
                          <div className="flex-1 bg-gray-50 p-2.5 rounded-2xl rounded-tl-none leading-normal">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-gray-800">@{comment.user_name}</span>
                              <span className="text-[8px] font-mono text-gray-400">
                                {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-gray-600 mt-0.5 leading-relaxed">
                              {comment.text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>

              </div>

              {/* Submit Comment input block */}
              <form 
                onSubmit={handleSubmitModalComment}
                className="p-4 border-t border-gray-100 bg-gray-50/50 flex gap-2"
              >
                <input
                  type="text"
                  required
                  maxLength={140}
                  placeholder="Type interactive reflection..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="flex-1 bg-white border border-gray-200 focus:border-rose-500 rounded-xl px-4.5 py-2 text-xs text-gray-9s00 placeholder:text-gray-400 focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  className="bg-neutral-900 hover:bg-rose-500 text-white rounded-xl px-4 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                  title="Post reflections comment"
                >
                  <Send className="h-3 w-3" />
                </button>
              </form>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
