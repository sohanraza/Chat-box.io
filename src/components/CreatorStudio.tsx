import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Film, Link, Sparkles, CheckCircle2, VolumeX, Play } from 'lucide-react';
import { CATEGORIES } from '../data';

interface CreatorStudioProps {
  onSuccess: () => void;
  toggleLoader: (show: boolean) => void;
}

const PRESET_CREATOR_IMAGES = [
  "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800", // Retro Game Computer
  "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=800", // Cyberpunk Workspace
  "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?auto=format&fit=crop&q=80&w=800", // High fidelity gradient
  "https://images.unsplash.com/photo-1554034483-04fda0d3507b?auto=format&fit=crop&q=80&w=800", // Abstract photography
  "https://images.unsplash.com/photo-1500627869374-130d8c28d13b?auto=format&fit=crop&q=80&w=800", // Forest peak view
  "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&q=80&w=800"  // Multi colored spectrum
];

// Presets for immersive loops
const PRESET_CREATOR_VIDEOS = [
  "https://assets.mixkit.co/videos/preview/mixkit-vertical-shot-of-neon-light-strips-on-a-wall-41662-large.mp4",
  "https://assets.mixkit.co/videos/preview/mixkit-mechanical-keyboard-keys-being-pressed-39832-large.mp4",
  "https://assets.mixkit.co/videos/preview/mixkit-drone-vertical-view-of-waves-crashing-on-shore-41679-large.mp4",
  "https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-designer-drawing-on-a-digital-tablet-40019-large.mp4"
];

export default function CreatorStudio({ onSuccess, toggleLoader }: CreatorStudioProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [category, setCategory] = useState('UI Design');
  const [postType, setPostType] = useState<'image' | 'video'>('image');
  const [errorText, setErrorText] = useState('');
  const [previewOk, setPreviewOk] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validate the URL input
  const handleUrlChange = (url: string) => {
    setMediaUrl(url);
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      setPreviewOk(true);
      setErrorText('');
    } else {
      setPreviewOk(false);
    }
  };

  const handleSelectPreset = (url: string) => {
    setMediaUrl(url);
    setPreviewOk(true);
    setErrorText('');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    toggleLoader(true);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setMediaUrl(result);
      setPreviewOk(true);
      setErrorText('');
      
      // Auto-switch postType based on uploaded file type or keep user choice
      if (file.type.startsWith('video/')) {
        setPostType('video');
      } else {
        setPostType('image');
      }
      
      toggleLoader(false);
    };
    reader.onerror = () => {
      setErrorText('Failed to read the selected file. Please verify it is a valid visual asset.');
      toggleLoader(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      toggleLoader(true);
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setMediaUrl(result);
        setPreviewOk(true);
        setErrorText('');
        if (file.type.startsWith('video/')) {
          setPostType('video');
        } else {
          setPostType('image');
        }
        toggleLoader(false);
      };
      reader.onerror = () => {
        setErrorText('Failed to read dropped file.');
        toggleLoader(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');

    if (!mediaUrl) {
      setErrorText(`Please specify or select a preset ${postType} reference source to validate layout`);
      return;
    }

    toggleLoader(true);

    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          imageUrl: postType === 'image' ? mediaUrl : 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&q=80&w=800',
          media_url: mediaUrl,
          is_video: postType === 'video' ? 1 : 0,
          category
        })
      });

      const data = await response.json();
      toggleLoader(false);

      if (!response.ok) {
        setErrorText(data.error || 'Server rejected visual parameters');
      } else {
        setUploadSuccess(true);
        setTimeout(() => {
          onSuccess();
        }, 1200);
      }
    } catch (err) {
      toggleLoader(false);
      setErrorText('Network interruption. Failed to register post.');
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto py-4">
      
      <div className="bg-white border border-gray-100 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-50 pb-4 gap-3">
          <div>
            <h1 className="text-xl font-display font-semibold text-gray-900 flex items-center gap-1.5">
              <Sparkles className="h-5 w-5 text-rose-500 fill-rose-100/30" />
              <span>Creator Studio Hub</span>
            </h1>
            <p className="text-gray-400 text-xs mt-0.5">Publish high-fidelity imagery pins and looping vertical Video Reels.</p>
          </div>

          {/* Toggle Type tabs */}
          <div className="bg-gray-100 p-1 rounded-2xl flex items-center gap-1 self-stretch sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setPostType('image');
                setMediaUrl('');
                setPreviewOk(false);
              }}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                postType === 'image' 
                  ? 'bg-white text-gray-900 shadow-xs' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Standard Pin</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPostType('video');
                setMediaUrl('');
                setPreviewOk(false);
              }}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                postType === 'video' 
                  ? 'bg-white text-gray-900 shadow-xs' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-rose-500" />
              <span>Video Reel</span>
            </button>
          </div>
        </div>

        {uploadSuccess ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-3 text-center animate-in zoom-in-95">
            <div className="bg-emerald-50 p-4 rounded-full text-emerald-500 animate-bounce">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-lg font-display font-semibold text-gray-900">Successfully Compiled and Published!</h2>
            <p className="text-gray-400 text-xs max-w-sm">
              Your custom {postType} media is now active. Refreshing the core stream networks...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {errorText && (
              <div className="bg-rose-50 text-rose-700 p-3 rounded-xl text-xs font-semibold border-l-4 border-rose-500 animate-in slide-in-from-top-1">
                {errorText}
              </div>
            )}

            {/* Sandbox Media Area (Split Left Configuration options, Right Preview) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Sandbox Column: Source Selection */}
              <div className="space-y-4">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider text-left">Configure source link</label>
                
                {/* Real Drag & Drop and File Picker */}
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 hover:border-rose-500/40 hover:bg-rose-50/5 rounded-3xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[180px] bg-gray-50 focus-within:ring-2 focus-within:ring-rose-500/20"
                  title="Click to select file or drag & drop"
                  id="file-drop-container"
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,video/*"
                    className="hidden"
                    id="file-picker-input"
                  />
                  {postType === 'video' ? (
                    <Film className="h-8 w-8 text-rose-500 mb-2 animate-pulse" />
                  ) : (
                    <Upload className="h-8 w-8 text-neutral-500 mb-2 animate-pulse" />
                  )}
                  <p className="text-sm text-gray-800 font-medium font-sans">
                    {mediaUrl ? "Change selected file" : `Click to choose ${postType === 'video' ? 'video' : 'photo'}`}
                  </p>
                  <p className="text-xs text-gray-400 mt-1 max-w-[150px] mx-auto leading-tight">
                    Supports drag & drop or direct gallery selection.
                  </p>
                </div>

                {/* URL Parameter Input */}
                <div className="space-y-2 text-left">
                  <div className="relative">
                    <Link className="absolute left-4 top-3 text-gray-400 h-4.5 w-4.5" />
                    <input
                      type="url"
                      placeholder={`Paste public ${postType} URL...`}
                      value={mediaUrl}
                      onChange={(e) => handleUrlChange(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 pr-4 py-2.5 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Quick Presets matching selection */}
                <div className="space-y-1.5 text-left">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Pick from elite preset templates:</p>
                  
                  {postType === 'video' ? (
                    <div className="grid grid-cols-2 gap-2">
                      {PRESET_CREATOR_VIDEOS.map((vid, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSelectPreset(vid)}
                          className={`p-2 rounded-xl border border-gray-150 text-left hover:border-rose-500 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
                            mediaUrl === vid ? 'bg-rose-50/50 border-rose-500' : 'bg-gray-50/30'
                          }`}
                        >
                          <Play className="h-3 w-3 text-rose-500 fill-current" />
                          <span className="text-[10px] font-bold text-gray-600 font-mono truncate">Loop Reel {i + 1}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-6 gap-1.5">
                      {PRESET_CREATOR_IMAGES.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSelectPreset(img)}
                          className={`aspect-square rounded-lg overflow-hidden border border-gray-100 hover:scale-105 active:scale-95 transition-all ${
                            mediaUrl === img ? 'ring-2 ring-rose-500' : ''
                          }`}
                        >
                          <img src={img} alt="Preset visual select" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Sandbox Column: Dynamic Live Canvas Sandbox Render Preview */}
              <div className="flex flex-col text-left">
                <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Live Canvas Preview</span>
                
                <div className="flex-1 border border-gray-100 rounded-3xl overflow-hidden bg-neutral-900 flex items-center justify-center min-h-[220px] relative">
                  {previewOk && (
                    <div className="absolute inset-x-4 bottom-4 flex flex-col justify-end z-20 text-white pointer-events-none">
                      <span className="self-start text-[8px] font-mono bg-rose-500/90 text-white px-2 py-0.5 rounded uppercase tracking-wide">
                        {category}
                      </span>
                      <h4 className="text-xs font-bold mt-1 font-display truncate shadow-sm">
                        {title || "Unspecified Media Title"}
                      </h4>
                    </div>
                  )}

                  {previewOk ? (
                    postType === 'video' ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black">
                        <video
                          src={mediaUrl}
                          loop
                          muted
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover rounded-3xl"
                        />
                        <VolumeX className="absolute top-3 right-3 h-4.5 w-4.5 text-white/60 pointer-events-none" />
                      </div>
                    ) : (
                      <img
                        src={mediaUrl}
                        alt="Sandbox Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover rounded-3xl"
                      />
                    )
                  ) : (
                    <div className="text-center p-6 text-gray-400">
                      {postType === 'video' ? (
                        <Film className="h-10 w-10 mx-auto mb-2 opacity-30 text-rose-400 animate-spin" />
                      ) : (
                        <ImageIcon className="h-10 w-10 mx-auto mb-2 opacity-30 text-rose-400" />
                      )}
                      <p className="text-xs font-semibold text-gray-300">Awaiting mockup validation</p>
                      <p className="text-[10px] text-gray-500 mt-1 max-w-[150px] mx-auto">Pick a preset option or paste a URL to confirm visual alignment.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Title, Category & Description Segment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Title Designator</label>
                <input
                  required
                  type="text"
                  maxLength={50}
                  placeholder="e.g. Glassmorphism Design Specs or Keyboard Loop"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Select Topic Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                >
                  {CATEGORIES.filter(c => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider font-sans">Description Details</label>
              <textarea
                required
                rows={3}
                maxLength={200}
                placeholder="Give your layouts beautiful aesthetic context (materials, software tools, model gear components, design coordinates)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                className="bg-neutral-900 hover:bg-rose-600 text-white px-6 py-3.5 rounded-2xl text-xs font-semibold shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Publish Visual {postType === 'video' ? 'Reel' : 'Pin'}</span>
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
