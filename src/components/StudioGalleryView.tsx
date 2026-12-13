import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, Video, Download, Trash2, Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { formatBytes } from '../types';
import { SHOWCASE_GALLERY_ITEMS, useAlterAi } from '../lib/store';

export function StudioGalleryView() {
  const { mediaAssets, registerMediaAsset, deleteMediaAsset, t, pushToast } = useAlterAi();

  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [quality, setQuality] = useState<'standard' | 'high'>('standard');
  const [duration, setDuration] = useState('5s');
  const [generating, setGenerating] = useState(false);
  const [apiNotice, setApiNotice] = useState('');
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'image' | 'video'>('all');
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const combinedGallery = useMemo(() => {
    const all = [...mediaAssets, ...SHOWCASE_GALLERY_ITEMS];
    if (galleryFilter === 'all') return all;
    return all.filter((item) => item.mediaType === galleryFilter);
  }, [mediaAssets, galleryFilter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || generating) return;

    setGenerating(true);
    setApiNotice('');

    try {
      if (mode === 'image') {
        const resp = await fetch('/api/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, aspectRatio, quality }),
        });
        const data = (await resp.json()) as {
          url?: string;
          byteSize?: number;
          model?: string;
          error?: string;
          requiresPaidKey?: boolean;
        };
        if (!resp.ok || !data.url) {
          if (data.requiresPaidKey) {
            setApiNotice(data.error || 'A billing-enabled Gemini API key is required in Settings > Secrets.');
          }
          throw new Error(data.error || 'Image generation failed');
        }
        await registerMediaAsset({
          title: prompt.trim().slice(0, 64),
          prompt: prompt.trim(),
          mediaType: 'image',
          aspectRatio,
          duration: '',
          model: data.model || 'gemini-3.1-flash-lite-image',
          url: data.url,
          byteSize: data.byteSize || 0,
        });
        setPrompt('');
        pushToast({ title: 'Image added to Gallery', variant: 'success' });
      } else {
        const resp = await fetch('/api/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
            duration,
            resolution: '720p',
          }),
        });
        const data = (await resp.json()) as {
          url?: string;
          byteSize?: number;
          model?: string;
          error?: string;
          requiresPaidKey?: boolean;
        };
        if (!resp.ok || !data.url) {
          if (data.requiresPaidKey) {
            setApiNotice(data.error || 'A billing-enabled Gemini API key is required in Settings > Secrets.');
          }
          throw new Error(data.error || 'Video generation failed');
        }
        await registerMediaAsset({
          title: prompt.trim().slice(0, 64),
          prompt: prompt.trim(),
          mediaType: 'video',
          aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
          duration,
          model: data.model || 'gemini-omni-1.2-flash',
          url: data.url,
          byteSize: data.byteSize || 0,
        });
        setPrompt('');
        pushToast({ title: 'Video added to Gallery', variant: 'success' });
      }
    } catch (err) {
      pushToast({
        title: mode === 'image' ? 'Image Generation Failed' : 'Video Generation Failed',
        description: err instanceof Error ? err.message : 'Unable to generate media.',
        variant: 'error',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadAsset = async (url: string, title: string, mediaType: 'image' | 'video') => {
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const ext = mediaType === 'video' ? 'mp4' : url.endsWith('.jpg') ? 'jpg' : 'png';
      const safeTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40) || 'alterai_media';
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${safeTitle}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      pushToast({ title: 'Download failed', variant: 'error' });
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {t.studioTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.studioSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            <button
              type="button"
              onClick={() => setMode('image')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'image'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-500" />
              {t.generateImage}
            </button>
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'video'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-indigo-500" />
              {t.generateVideo}
            </button>
          </div>
        </div>

        {/* Generation Studio Form */}
        <form
          onSubmit={(e) => void handleGenerate(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5 space-y-4"
        >
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mode === 'image'
                ? 'Describe the image you want DETON 1 to render (subject, lighting, lens, mood)...'
                : 'Describe the motion scene you want Omni Flash to direct (camera move, action, atmosphere)...'
            }
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <span>Aspect Ratio</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="16:9">16:9 Landscape</option>
                  <option value="9:16">9:16 Portrait</option>
                  {mode === 'image' && <option value="1:1">1:1 Square</option>}
                  {mode === 'image' && <option value="4:3">4:3 Editorial</option>}
                </select>
              </label>

              {mode === 'image' ? (
                <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <span>Quality</span>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as 'standard' | 'high')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="standard">Standard (Fast)</option>
                    <option value="high">High 1K (Nano Banana 3)</option>
                  </select>
                </label>
              ) : (
                <label className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <span>Duration</span>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="5s">5 seconds</option>
                    <option value="10s">10 seconds</option>
                  </select>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={generating || !prompt.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === 'image' ? 'Rendering Image...' : 'Directing Video...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {mode === 'image' ? t.generateImage : t.generateVideo}
                </>
              )}
            </button>
          </div>

          {apiNotice && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiNotice}</span>
            </div>
          )}
        </form>

        {/* Gallery Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.galleryTitle}
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {(['all', 'image', 'video'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setGalleryFilter(filter)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    galleryFilter === filter
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {filter === 'all' ? 'All Media' : filter === 'image' ? 'Images' : 'Videos'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {combinedGallery.map((item) => {
              const isShowcase = item.ownerId === 'showcase';
              const isBroken = brokenIds[item.id];
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-slate-900 relative overflow-hidden">
                    {item.mediaType === 'video' ? (
                      <video
                        src={item.url}
                        controls
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : isBroken ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4 text-center">
                        <ImageIcon className="w-7 h-7 text-cyan-400 mb-2" />
                        <span className="text-xs font-medium text-slate-200">{item.title}</span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenIds((prev) => ({ ...prev, [item.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.mediaType === 'video' ? 'Video' : 'Image'} · {item.aspectRatio}
                        {item.duration ? ` · ${item.duration}` : ''} · {formatBytes(item.byteSize)}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 pt-1">
                        {item.prompt}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => void handleDownloadAsset(item.url, item.title, item.mediaType)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {t.downloadMedia}
                      </button>

                      {!isShowcase ? (
                        <button
                          type="button"
                          onClick={() => void deleteMediaAsset(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          aria-label="Delete media asset"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Studio Sample</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
