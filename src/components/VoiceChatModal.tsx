import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Radio, X } from 'lucide-react';
import { DETON_AVATAR_URL, useAlterAi } from '../lib/store';

function float32ToBase64Pcm16(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function VoiceChatModal() {
  const { voiceModalOpen, setVoiceModalOpen, memories, profile } = useAlterAi();
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [userTranscript, setUserTranscript] = useState('');
  const [detonTranscript, setDetonTranscript] = useState('');

  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const cleanup = useCallback(() => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    try {
      void inputCtxRef.current?.close();
    } catch {
      // ignore
    }
    inputCtxRef.current = null;
    try {
      void outputCtxRef.current?.close();
    } catch {
      // ignore
    }
    outputCtxRef.current = null;
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, []);

  const startSession = useCallback(async () => {
    cleanup();
    setStatus('connecting');
    setErrorMsg('');
    setUserTranscript('');
    setDetonTranscript('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'init',
            context: {
              memories: memories.map((m) => m.content),
              skills: profile.activeSkills,
              customInstructions: profile.customInstructions,
              language: profile.language,
            },
          })
        );
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data as string) as {
          type: string;
          data?: string;
          text?: string;
          message?: string;
        };

        if (msg.type === 'ready') {
          setStatus('live');
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;
          source.connect(processor);
          processor.connect(inputCtx.destination);

          processor.onaudioprocess = (e) => {
            if (mutedRef.current || ws.readyState !== WebSocket.OPEN) return;
            const pcm = float32ToBase64Pcm16(e.inputBuffer.getChannelData(0));
            ws.send(JSON.stringify({ audio: pcm }));
          };
        } else if (msg.type === 'audio' && msg.data && outputCtxRef.current) {
          const float32 = base64Pcm16ToFloat32(msg.data);
          const audioBuffer = outputCtxRef.current.createBuffer(1, float32.length, 24000);
          audioBuffer.copyToChannel(new Float32Array(float32), 0);

          const src = outputCtxRef.current.createBufferSource();
          src.buffer = audioBuffer;
          src.connect(outputCtxRef.current.destination);

          const now = outputCtxRef.current.currentTime;
          const startAt = Math.max(now, nextStartTimeRef.current);
          src.start(startAt);
          nextStartTimeRef.current = startAt + audioBuffer.duration;
          activeSourcesRef.current.push(src);
        } else if (msg.type === 'interrupted') {
          activeSourcesRef.current.forEach((s) => {
            try {
              s.stop();
            } catch {
              // ignore
            }
          });
          activeSourcesRef.current = [];
          nextStartTimeRef.current = 0;
        } else if (msg.type === 'inputTranscript' && msg.text) {
          setUserTranscript((prev) => (prev + ' ' + msg.text).trim().slice(-280));
        } else if (msg.type === 'outputTranscript' && msg.text) {
          setDetonTranscript((prev) => (prev + ' ' + msg.text).trim().slice(-380));
        } else if (msg.type === 'error') {
          setStatus('error');
          setErrorMsg(msg.message || 'Voice stream encountered an error.');
        }
      };

      ws.onerror = () => {
        setStatus('error');
        setErrorMsg('WebSocket connection to DETON 1 voice server failed.');
      };
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Microphone access is required for Voice Chat.');
    }
  }, [cleanup, memories, profile.activeSkills, profile.customInstructions, profile.language]);

  useEffect(() => {
    if (voiceModalOpen) {
      void startSession();
    } else {
      cleanup();
      setStatus('idle');
    }
    return () => cleanup();
  }, [voiceModalOpen, startSession, cleanup]);

  if (!voiceModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b111e] p-6 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Radio className={`w-4 h-4 ${status === 'live' ? 'text-cyan-400' : 'text-slate-400'}`} />
            <h2 id="voice-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              DETON 1 Live Voice
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setVoiceModalOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close voice chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center py-4 space-y-4">
          <div className="relative w-28 h-28 rounded-full overflow-hidden border-2 border-cyan-500/70 shadow-[0_0_32px_rgba(34,211,238,0.22)]">
            <img
              src={DETON_AVATAR_URL}
              alt="DETON 1 Voice Avatar"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {status === 'connecting' && 'Connecting real-time audio channel...'}
              {status === 'live' && (muted ? 'Microphone muted — DETON 1 standing by' : 'Listening live — speak naturally')}
              {status === 'error' && 'Voice channel unavailable'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Gemini Live 16kHz / 24kHz full-duplex stream
            </p>
          </div>
        </div>

        {(userTranscript || detonTranscript) && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-2 text-xs">
            {userTranscript && (
              <p className="text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">You:</span> {userTranscript}
              </p>
            )}
            {detonTranscript && (
              <p className="text-cyan-700 dark:text-cyan-300">
                <span className="font-semibold">DETON 1:</span> {detonTranscript}
              </p>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            disabled={status !== 'live'}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
              muted
                ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
            }`}
          >
            {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-cyan-500" />}
            {muted ? 'Unmute Mic' : 'Mute Mic'}
          </button>

          <button
            type="button"
            onClick={() => setVoiceModalOpen(false)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-rose-500 hover:bg-rose-400 text-white transition-colors cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            End Voice Call
          </button>
        </div>
      </div>
    </div>
  );
}
