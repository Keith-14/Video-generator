'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Video {
  id: string;
  originalPrompt: string;
  enhancedPrompt: string | null;
  s3Url: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GENERATION_STAGES = [
  'Enhancing your prompt with AI...',
  'Generating video...',
  'Uploading to storage...',
  'Saving to database...',
];

const STAGE_DURATION_MS = 4000;   // time per stage
const POLL_INTERVAL_MS = 3000;   // poll every 3 seconds
const POLL_TIMEOUT_MS = 120000; // stop polling after 2 minutes

// ─── Utilities ────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
  processing: 'bg-blue-100   text-blue-800   border border-blue-300',
  completed: 'bg-green-100  text-green-800  border border-green-300',
  failed: 'bg-red-100    text-red-800    border border-red-300',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  );
}

// ─── Spinner ─────────────────────────────────────────────────────────────────

function Spinner({ size = 'sm', color = 'white' }: { size?: 'sm' | 'xs'; color?: string }) {
  const dim = size === 'xs' ? 'h-3.5 w-3.5' : 'h-5 w-5';
  return (
    <svg className={`animate-spin ${dim} text-${color}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

// ─── Step-by-step Progress Bar ───────────────────────────────────────────────

function GenerationProgress({ currentStage }: { currentStage: number }) {
  return (
    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-2.5">
      <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wider mb-3">Processing your video</p>
      {GENERATION_STAGES.map((stage, i) => {
        const isPast = i < currentStage;
        const isCurrent = i === currentStage;
        const isFuture = i > currentStage;
        return (
          <div key={stage} className={`flex items-center gap-3 text-sm transition-all duration-300 ${isFuture ? 'opacity-35' : 'opacity-100'}`}>
            <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
              {isPast && <span className="text-green-500 text-base">✓</span>}
              {isCurrent && <Spinner size="xs" color="indigo-500" />}
              {isFuture && <span className="w-2 h-2 rounded-full bg-gray-300 block mx-auto" />}
            </div>
            <span className={`${isPast ? 'text-gray-400 line-through' : isCurrent ? 'text-indigo-700 font-medium' : 'text-gray-400'}`}>
              {stage}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Skeleton Card ────────────────────────────────────────────────────────────

function VideoSkeleton() {
  return (
    <div className="animate-pulse bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
      <div className="flex justify-between">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-5 bg-gray-100 rounded-full w-16" />
      </div>
      <div className="h-3 bg-gray-100 rounded w-full" />
      <div className="h-3 bg-gray-100 rounded w-5/6" />
      <div className="h-36 bg-gray-200 rounded-lg w-full mt-2" />
    </div>
  );
}

// ─── Video Card ───────────────────────────────────────────────────────────────

function VideoCard({ video }: { video: Video }) {
  const formattedDate = new Date(video.createdAt).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const isLive = video.status === 'pending' || video.status === 'processing';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3 transition hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold text-gray-800 text-sm leading-snug line-clamp-2">
          {video.originalPrompt}
        </p>
        <StatusBadge status={video.status} />
      </div>

      {/* Enhanced prompt */}
      {video.enhancedPrompt && (
        <p className="text-xs text-gray-400 leading-relaxed italic line-clamp-3">
          ✨ {video.enhancedPrompt}
        </p>
      )}

      {/* Video player */}
      {video.status === 'completed' && video.s3Url && (
        <video src={video.s3Url} controls className="w-full rounded-lg mt-1 bg-black max-h-56 object-contain" />
      )}

      {/* Live polling indicator */}
      {isLive && (
        <div className="flex items-center gap-2 text-blue-500 text-xs">
          <Spinner size="xs" color="blue-500" />
          <span>Processing — checking for updates every 3s…</span>
        </div>
      )}

      {/* Failed */}
      {video.status === 'failed' && (
        <p className="text-xs text-red-400">Generation failed. Please try again.</p>
      )}

      {/* Footer */}
      <p className="text-xs text-gray-300 pt-1 border-t border-gray-50">{formattedDate}</p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [prompt, setPrompt] = useState('');
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentStage, setCurrentStage] = useState(0);

  // Refs to track polling timers per video id
  const pollingTimers = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const pollingTimeout = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // ── Polling logic ──────────────────────────────────────────────────────────

  const stopPolling = useCallback((id: string) => {
    if (pollingTimers.current[id]) {
      clearInterval(pollingTimers.current[id]);
      delete pollingTimers.current[id];
    }
    if (pollingTimeout.current[id]) {
      clearTimeout(pollingTimeout.current[id]);
      delete pollingTimeout.current[id];
    }
  }, []);

  const startPolling = useCallback((id: string) => {
    // Don't start duplicate pollers
    if (pollingTimers.current[id]) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/videos/${id}`);
        if (!res.ok) return;
        const updated: Video = await res.json();

        setVideos(prev => prev.map(v => v.id === id ? updated : v));

        if (updated.status === 'completed' || updated.status === 'failed') {
          stopPolling(id);
        }
      } catch {
        // Network hiccup — keep trying until timeout
      }
    }, POLL_INTERVAL_MS);

    pollingTimers.current[id] = interval;

    // Safety timeout: stop after 2 minutes no matter what
    pollingTimeout.current[id] = setTimeout(() => stopPolling(id), POLL_TIMEOUT_MS);
  }, [stopPolling]);

  // Cleanup all pollers on unmount
  useEffect(() => {
    return () => {
      Object.keys(pollingTimers.current).forEach(stopPolling);
    };
  }, [stopPolling]);

  // ── Initial load ───────────────────────────────────────────────────────────

  useEffect(() => {
    async function fetchVideos() {
      try {
        const res = await fetch('/api/videos');
        if (!res.ok) throw new Error('Failed to load videos.');
        const data: Video[] = await res.json();
        setVideos(data);
        // Start polling for any that are still in progress
        data.forEach(v => {
          if (v.status === 'pending' || v.status === 'processing') {
            startPolling(v.id);
          }
        });
      } catch (e: any) {
        setError(e.message);
      } finally {
        setIsFetching(false);
      }
    }
    fetchVideos();
  }, [startPolling]);

  // ── Stage ticker ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isLoading) {
      setCurrentStage(0);
      return;
    }
    setCurrentStage(0);
    let stage = 0;
    const ticker = setInterval(() => {
      stage = Math.min(stage + 1, GENERATION_STAGES.length - 1);
      setCurrentStage(stage);
    }, STAGE_DURATION_MS);
    return () => clearInterval(ticker);
  }, [isLoading]);

  // ── Generate handler ──────────────────────────────────────────────────────

  async function handleGenerate() {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data: Video = await res.json();
      if (!res.ok) throw new Error((data as any).error || 'Generation failed.');

      setVideos(prev => [data, ...prev]);
      setPrompt('');

      // If the returned status is not yet completed, start polling
      if (data.status === 'pending' || data.status === 'processing') {
        startPolling(data.id);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }

  const isButtonDisabled = isLoading || !prompt.trim();

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-10">

        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">🎬 AI Video Generator</h1>
          <p className="text-gray-500 text-sm">
            Describe your scene and we'll enhance it with Gemini and generate a video for you.
          </p>
        </div>

        {/* Input card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <label htmlFor="prompt" className="block text-sm font-medium text-gray-700">
            Your video idea
          </label>
          <textarea
            id="prompt"
            rows={4}
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="e.g. a dog running on a beach at sunset…"
            disabled={isLoading}
            className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:opacity-50 transition"
          />

          {/* Error message */}
          {error && (
            <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              ⚠️ {error}
            </p>
          )}

          {/* Step-by-step progress */}
          {isLoading && <GenerationProgress currentStage={currentStage} />}

          <button
            id="generate-btn"
            onClick={handleGenerate}
            disabled={isButtonDisabled}
            className="w-full py-3 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Spinner />
                Generating…
              </>
            ) : (
              'Generate Video'
            )}
          </button>
        </div>

        {/* Video list */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
            Previously Generated
          </h2>

          {isFetching ? (
            <div className="space-y-4">
              <VideoSkeleton />
              <VideoSkeleton />
            </div>
          ) : videos.length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-16">
              No videos yet. Generate your first one above!
            </div>
          ) : (
            <div className="space-y-4">
              {videos.map(video => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
