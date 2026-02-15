
import React, { useState, useRef, useEffect } from 'react';
import { geminiService, AspectRatio, VideoResolution } from './services/geminiService';
import { ImageState, HistoryItem } from './types';

type Platform = 'Facebook' | 'Twitter' | 'Instagram' | 'YouTube';
type Mode = 'Image' | 'Video';

interface SizePreset {
  id: string;
  label: string;
  description: string;
  ratio: AspectRatio;
  dimensions: string;
}

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('Image');
  const [currentImage, setCurrentImage] = useState<ImageState | null>(null);
  const [currentVideoUrl, setCurrentVideoUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('Professional United Rugby Championship 2025/2026 motion graphics with action highlights and cinematic lighting');
  const [activePlatform, setActivePlatform] = useState<Platform>('Facebook');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('fb-cover');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Video Config
  const [videoResolution, setVideoResolution] = useState<VideoResolution>("720p");
  const [videoAspectRatio, setVideoAspectRatio] = useState<"16:9" | "9:16">("16:9");

  const presets: Record<Platform, SizePreset[]> = {
    'Facebook': [
      { id: 'fb-cover', label: 'Cover Photo', description: 'Standard Page Cover', ratio: '16:9', dimensions: '820x312' },
      { id: 'fb-group', label: 'Group Cover', description: 'Group Header', ratio: '16:9', dimensions: '1640x856' },
      { id: 'fb-post-sq', label: 'Square Post', description: '1080x1080 Feed', ratio: '1:1', dimensions: '1080x1080' },
      { id: 'fb-post-port', label: 'Portrait Post', description: 'Tall Feed Image', ratio: '3:4', dimensions: '1080x1350' },
      { id: 'fb-story', label: 'Story/Reel', description: 'Full Vertical', ratio: '9:16', dimensions: '1080x1920' },
    ],
    'Twitter': [
      { id: 'tw-header', label: 'Header Banner', description: 'Profile Header', ratio: '16:9', dimensions: '1500x500' },
      { id: 'tw-post-land', label: 'Landscape Tweet', description: 'Wide Image', ratio: '16:9', dimensions: '1600x900' },
    ],
    'Instagram': [
      { id: 'ig-post-sq', label: 'Square Post', description: 'Classic Feed', ratio: '1:1', dimensions: '1080x1080' },
      { id: 'ig-story', label: 'Story/Reel', description: 'Vertical Full', ratio: '9:16', dimensions: '1080x1920' },
    ],
    'YouTube': [
      { id: 'yt-banner', label: 'Channel Banner', description: 'Main Channel Art', ratio: '16:9', dimensions: '2560x1440' },
      { id: 'yt-thumb', label: 'Thumbnail', description: 'Video Preview', ratio: '16:9', dimensions: '1280x720' },
      { id: 'yt-shorts', label: 'Shorts/Story', description: 'Vertical Preview', ratio: '9:16', dimensions: '1080x1920' },
    ]
  };

  const currentPreset = presets[activePlatform].find(p => p.id === selectedPresetId) || presets[activePlatform][0];

  const checkVideoKey = async () => {
    // @ts-ignore
    if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
    }
  };

  const handleProcess = async (isEdit: boolean) => {
    if (!prompt.trim()) {
      setError("Please describe your creation.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setLoadingMessage(mode === 'Image' ? "Generating high-quality image..." : "Initializing Video Creation...");

    try {
      if (mode === 'Image') {
        const resultUrl = await geminiService.processImage(
          prompt,
          currentPreset.ratio,
          isEdit && currentImage ? currentImage.base64 : undefined,
          isEdit && currentImage ? currentImage.mimeType : undefined
        );
        const matches = resultUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (matches) {
          setCurrentImage({ url: resultUrl, mimeType: matches[1], base64: matches[2] });
          setHistory(prev => [{ id: Date.now().toString(), imageUrl: resultUrl, prompt: prompt, timestamp: Date.now() }, ...prev].slice(0, 10));
        }
      } else {
        await checkVideoKey();
        const videoUrl = await geminiService.generateVideo(
          prompt,
          videoAspectRatio,
          videoResolution,
          (msg) => setLoadingMessage(msg)
        );
        setCurrentVideoUrl(videoUrl);
      }
    } catch (err: any) {
      setError(err.message || "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
      setLoadingMessage("");
    }
  };

  const downloadFile = (url: string, type: 'img' | 'vid') => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `URC-Studio-${Date.now()}.${type === 'img' ? 'png' : 'mp4'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#02040a] text-slate-200">
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-white/5 p-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center font-black text-2xl text-white shadow-lg shadow-blue-900/20">U</div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-white">URC PRO STUDIO</h1>
              <p className="text-[9px] text-blue-500 font-black uppercase tracking-[0.3em]">Advanced Media AI &bull; V3.1</p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
              {(['Image', 'Video'] as Mode[]).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-6 py-2 rounded-lg text-xs font-black transition-all uppercase tracking-tighter ${
                    mode === m ? 'bg-white/10 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {mode === 'Image' && (
              <div className="hidden md:flex items-center gap-2 bg-black/40 p-1 rounded-xl border border-white/5">
                {(['Facebook', 'Twitter', 'Instagram', 'YouTube'] as Platform[]).map(p => (
                  <button
                    key={p}
                    onClick={() => { setActivePlatform(p); setSelectedPresetId(presets[p][0].id); }}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-tighter ${
                      activePlatform === p ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid lg:grid-cols-12 gap-10">
        {/* Left Control Panel */}
        <div className="lg:col-span-4 space-y-8 animate-in slide-in-from-left duration-700">
          {mode === 'Image' ? (
            <section className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">1. Select Size</h2>
                <span className="text-[9px] font-black text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full">{activePlatform}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 max-h-[350px] overflow-y-auto pr-3 custom-scrollbar">
                {presets[activePlatform].map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                      selectedPresetId === preset.id ? 'bg-blue-600/10 border-blue-500/50 text-blue-400 shadow-lg' : 'bg-black/30 border-white/5 text-slate-500 hover:border-white/20'
                    }`}
                  >
                    <div className="text-left">
                      <p className={`text-sm font-black ${selectedPresetId === preset.id ? 'text-blue-400' : 'text-slate-200'}`}>{preset.label}</p>
                      <p className="text-[10px] font-bold opacity-60 uppercase tracking-tighter">{preset.description}</p>
                    </div>
                    <div className="text-[10px] font-mono font-black px-2 py-1 bg-black/60 rounded-xl border border-white/10 text-slate-400">
                      {preset.dimensions}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 shadow-2xl">
              <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-6">1. Video Settings</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Resolution</label>
                  <div className="grid grid-cols-2 gap-2">
                    {["720p", "1080p"].map(res => (
                      <button
                        key={res}
                        onClick={() => setVideoResolution(res as VideoResolution)}
                        className={`py-3 rounded-xl text-xs font-black transition-all ${
                          videoResolution === res ? 'bg-blue-600 text-white shadow-lg' : 'bg-black/40 text-slate-500 border border-white/5'
                        }`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Aspect Ratio</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "16:9 Landscape", val: "16:9" },
                      { label: "9:16 Portrait", val: "9:16" }
                    ].map(ratio => (
                      <button
                        key={ratio.val}
                        onClick={() => setVideoAspectRatio(ratio.val as any)}
                        className={`py-3 rounded-xl text-[10px] font-black transition-all ${
                          videoAspectRatio === ratio.val ? 'bg-blue-600 text-white shadow-lg' : 'bg-black/40 text-slate-500 border border-white/5'
                        }`}
                      >
                        {ratio.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 shadow-2xl">
            <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">2. Creative Prompt</h2>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full h-40 bg-black/40 border border-white/5 rounded-2xl p-5 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500 outline-none resize-none mb-6 transition-all placeholder:text-slate-700 font-medium leading-relaxed"
              placeholder={mode === 'Image' ? "Describe your image design..." : "Describe the cinematic video scene you want to create..."}
            />
            
            <button
              onClick={() => handleProcess(false)}
              disabled={isLoading}
              className={`w-full py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 uppercase tracking-widest ${
                isLoading ? 'bg-slate-800 text-slate-600 cursor-not-allowed' : 'bg-gradient-to-r from-blue-700 to-blue-600 hover:to-blue-500 text-white shadow-2xl shadow-blue-900/30'
              }`}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-4 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                mode === 'Image' ? 'Create Design' : 'Generate Video'
              )}
            </button>

            {error && <div className="mt-6 p-4 bg-red-950/30 border border-red-500/20 rounded-2xl text-red-400 text-xs font-bold leading-relaxed">{error}</div>}
            
            <div className="mt-4 text-center">
              <p className="text-[9px] text-slate-600 font-bold uppercase tracking-widest">
                {mode === 'Video' ? "Video results are High-Quality MP4" : "Image results are High-Resolution PNG"}
              </p>
            </div>
          </section>
        </div>

        {/* Right Preview Panel */}
        <div className="lg:col-span-8 space-y-8 animate-in fade-in duration-1000">
          <div className="bg-slate-900/40 rounded-[3rem] border border-white/5 overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.8)] relative min-h-[600px] flex items-center justify-center group">
            {isLoading ? (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center gap-8 z-20">
                <div className="relative">
                  <div className="w-24 h-24 border-4 border-blue-600/10 rounded-full" />
                  <div className="w-24 h-24 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0" />
                  <div className="absolute inset-0 flex items-center justify-center text-blue-500 font-black text-xl">U</div>
                </div>
                <div className="text-center px-12">
                  <p className="text-blue-500 font-black uppercase tracking-[0.4em] text-sm mb-4 animate-pulse">
                    {loadingMessage || "Rendering Content"}
                  </p>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest max-w-sm mx-auto leading-relaxed">
                    Our AI models are working hard to create your {mode.toLowerCase()}. {mode === 'Video' ? "This typically takes 1-3 minutes due to complex rendering." : "This will be ready in a few seconds."}
                  </p>
                </div>
              </div>
            ) : null}

            {mode === 'Image' ? (
              currentImage ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8">
                  <img src={currentImage.url} alt="Result" className="max-w-full max-h-[75vh] shadow-2xl rounded-2xl border border-white/5" />
                  <button
                    onClick={() => downloadFile(currentImage.url, 'img')}
                    className="mt-6 py-4 px-12 rounded-2xl font-black bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-3 shadow-xl transition-all hover:scale-105"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    DOWNLOAD HD IMAGE
                  </button>
                </div>
              ) : (
                <EmptyState mode="Image" />
              )
            ) : (
              currentVideoUrl ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-8">
                  <video 
                    src={currentVideoUrl} 
                    controls 
                    autoPlay 
                    className="max-w-full max-h-[70vh] rounded-2xl shadow-2xl border border-white/5"
                  />
                  <button
                    onClick={() => downloadFile(currentVideoUrl, 'vid')}
                    className="mt-8 py-4 px-12 rounded-2xl font-black bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-3 shadow-xl transition-all hover:scale-105"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    DOWNLOAD 4K VIDEO
                  </button>
                </div>
              ) : (
                <EmptyState mode="Video" />
              )
            )}
          </div>

          {/* History / Recent Drafts for Images */}
          {mode === 'Image' && history.length > 0 && (
            <section className="space-y-6 animate-in fade-in slide-in-from-bottom duration-700">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.5em]">Recent Drafts</h3>
                <span className="text-[10px] text-slate-700 font-black uppercase">{history.length}/10 Slots</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {history.map(item => (
                  <div key={item.id} className="group bg-slate-900/40 border border-white/5 rounded-2xl overflow-hidden hover:border-blue-500/40 transition-all">
                    <img src={item.imageUrl} className="w-full aspect-video object-cover cursor-pointer" onClick={() => {
                      const m = item.imageUrl.match(/^data:([^;]+);base64,(.+)$/);
                      if (m) setCurrentImage({ url: item.imageUrl, mimeType: m[1], base64: m[2] });
                    }} />
                    <div className="p-3 bg-black/40 flex justify-between">
                      <span className="text-[8px] font-black text-slate-700 uppercase">{new Date(item.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="p-12 border-t border-white/5 bg-black/20 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex flex-col items-center md:items-start gap-3">
            <p className="text-[10px] uppercase font-black tracking-[0.6em] text-slate-800">URC PRO MEDIA STUDIO &bull; 2025</p>
            <div className="flex items-center gap-4 opacity-30 hover:opacity-100 transition-opacity duration-700">
               <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
               <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Cinematic Engine 3.1 Online</span>
            </div>
          </div>
          <div className="flex gap-8 text-[10px] font-black uppercase tracking-[0.3em] text-slate-700">
            <span>Powered by Gemini & Veo</span>
            <span className="hidden md:inline text-slate-900">/</span>
            <span>Created for Samrat Studio</span>
          </div>
        </div>
      </footer>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(59, 130, 246, 0.2); border-radius: 10px; }
      `}</style>
    </div>
  );
};

const EmptyState = ({ mode }: { mode: Mode }) => (
  <div className="text-center p-12 max-w-lg">
    <div className="w-32 h-32 bg-black/40 border border-white/5 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 text-slate-800 shadow-inner group-hover:text-blue-500 transition-all transform group-hover:rotate-6">
      {mode === 'Image' ? (
        <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
      ) : (
        <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
      )}
    </div>
    <h3 className="text-3xl font-black text-white mb-6 tracking-tighter uppercase">{mode} STUDIO</h3>
    <p className="text-slate-500 text-sm font-bold leading-relaxed mb-8 uppercase tracking-widest">
      {mode === 'Image' ? "প্ল্যাটফর্ম এবং সাইজ সিলেক্ট করে আপনার ডিজাইন প্রম্পট লিখুন।" : "আপনার ভিডিওর বর্ণনা লিখুন এবং 4K সিনেমাটিক আউটপুট তৈরি করুন।"}
    </p>
    <div className="flex justify-center gap-6 grayscale opacity-20">
       <div className="px-5 py-2 bg-white/5 rounded-2xl text-[10px] font-black tracking-widest">VEO 3.1 ENGINE</div>
       <div className="px-5 py-2 bg-white/5 rounded-2xl text-[10px] font-black tracking-widest">{mode === 'Video' ? "SOUND QUALITY" : "HQ RENDER"}</div>
    </div>
  </div>
);

export default App;
