import React, { useEffect, useRef, useState } from 'react';
import { Send, Plus, Trash2, Mic, Volume2, Brain, Sparkles, MessageSquare } from 'lucide-react';
import { DETON_AVATAR_URL, useAlterAi } from '../lib/store';

const STARTER_PROMPTS = [
  'Brainstorm a futuristic product launch story with a witty twist',
  'Help me architect a scalable real-time telemetry system',
  '@addinmemory I prefer concise, structured answers with practical examples',
  'Pitch a 10-second sci-fi video storyboard I can generate next',
];

export function ChatView() {
  const {
    conversations,
    activeConvId,
    setActiveConvId,
    messagesByConv,
    startNewConversation,
    deleteConversation,
    sendChatMessage,
    isStreamingChat,
    streamingText,
    setVoiceModalOpen,
    setActiveTab,
    profile,
    memories,
    t,
    pushToast,
  } = useAlterAi();

  const [input, setInput] = useState('');
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeMessages = activeConvId ? messagesByConv[activeConvId] || [] : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, streamingText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreamingChat) return;
    const prompt = input;
    setInput('');
    await sendChatMessage(prompt);
  };

  const handleSpeakMessage = async (msgId: string, text: string) => {
    if (playingMsgId === msgId) return;
    setPlayingMsgId(msgId);
    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = (await resp.json()) as { audioBase64?: string; error?: string };
      if (!resp.ok || !data.audioBase64) {
        throw new Error(data.error || 'Voice synthesis failed');
      }
      const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
      audio.onended = () => setPlayingMsgId(null);
      audio.onerror = () => setPlayingMsgId(null);
      await audio.play();
    } catch (err) {
      setPlayingMsgId(null);
      pushToast({
        title: 'Audio Playback Error',
        description: err instanceof Error ? err.message : 'Unable to play TTS audio.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="flex h-full min-h-0">
      {/* Thread History Panel */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#090e1a] p-3">
        <button
          type="button"
          onClick={startNewConversation}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.newChat}
        </button>

        <div className="mt-4 px-1 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{t.conversations}</span>
          <span className="font-mono-tabular">{conversations.length}</span>
        </div>

        <div className="mt-2 flex-1 overflow-y-auto space-y-1">
          {conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-500">
              No saved threads yet. Start a conversation with DETON 1.
            </p>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv.id === activeConvId;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                    isSelected
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{conv.title}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteConversation(conv.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition-opacity cursor-pointer"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Conversation Canvas */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          {activeMessages.length === 0 && !isStreamingChat ? (
            <div className="max-w-3xl mx-auto py-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-cyan-500/40 shrink-0 bg-slate-900">
                  <img
                    src={DETON_AVATAR_URL}
                    alt="DETON 1 Companion"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="space-y-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 text-balance">
                    Meet DETON 1, your creative partner in AlterAi.
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Warm, witty, and ready to brainstorm, engineer, or direct visuals. Active context:{' '}
                    <span className="text-slate-900 dark:text-slate-200 font-medium">{profile.activeSkills.length} skills</span>
                    {' · '}
                    <span className="text-slate-900 dark:text-slate-200 font-medium">{memories.length} saved memories</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendChatMessage(prompt)}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] hover:border-cyan-500/60 transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Prompt Idea</span>
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-snug">{prompt}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-5">
              {activeMessages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-lg overflow-hidden border border-cyan-500/40 shrink-0 mt-1">
                        <img
                          src={DETON_AVATAR_URL}
                          alt="DETON 1"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-cyan-500 text-slate-950 font-medium'
                          : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <div>{msg.text}</div>
                      {!isUser && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                          <span>DETON 1 · {new Date(msg.createdAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          <button
                            type="button"
                            onClick={() => void handleSpeakMessage(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{playingMsgId === msg.id ? 'Speaking...' : 'Listen'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isStreamingChat && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 rounded-lg overflow-hidden border border-cyan-500/40 shrink-0 mt-1">
                    <img
                      src={DETON_AVATAR_URL}
                      alt="DETON 1"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="max-w-[85%] rounded-xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap border border-cyan-500/40 bg-white dark:bg-[#0d1320] text-slate-800 dark:text-slate-100">
                    {streamingText || 'DETON 1 is thinking...'}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Composer Bar */}
        <div className="border-t border-slate-200 dark:border-slate-800/90 bg-white/80 dark:bg-[#090e1a]/95 px-4 sm:px-8 py-4">
          <div className="max-w-3xl mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInput((prev) => (prev.includes('@addinmemory') ? prev : `@addinmemory ${prev}`))}
                  className="inline-flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 hover:underline font-medium cursor-pointer"
                >
                  <Brain className="w-3.5 h-3.5" />
                  Insert @addinmemory
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('memory')}
                  className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  {memories.length} memories in vault
                </button>
              </div>
              <button
                type="button"
                onClick={() => setVoiceModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 font-medium transition-colors cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                {t.voiceChat}
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="flex items-end gap-2.5">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit(e);
                  }
                }}
                placeholder={t.chatPlaceholder}
                className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={isStreamingChat || !input.trim()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                {t.send}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
