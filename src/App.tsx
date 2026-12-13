import React from 'react';
import {
  MessageSquare,
  Image as ImageIcon,
  Brain,
  LayoutDashboard,
  Sliders,
  LogIn,
  LogOut,
  AlertCircle,
  X,
} from 'lucide-react';
import { AlterAiProvider, useAlterAi } from './lib/store';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChatView } from './components/ChatView';
import { StudioGalleryView } from './components/StudioGalleryView';
import { MemoryBankView } from './components/MemoryBankView';
import { DashboardView } from './components/DashboardView';
import { AuthModal } from './components/AuthModal';
import { SkillsMenuModal } from './components/SkillsMenuModal';
import { VoiceChatModal } from './components/VoiceChatModal';
import { formatBytes, type AppTab } from './types';

function WorkspaceShell() {
  const {
    activeTab,
    setActiveTab,
    profile,
    firebaseUser,
    canSyncCloud,
    resendVerificationEmail,
    signOutUser,
    setAuthModalOpen,
    setSkillsModalOpen,
    toasts,
    dismissToast,
    t,
  } = useAlterAi();

  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'chat', label: t.navChat, icon: MessageSquare },
    { id: 'studio', label: t.navStudio, icon: ImageIcon },
    { id: 'memory', label: t.navMemory, icon: Brain },
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'AlterAi';

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col md:flex-row bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#090e1a] justify-between">
        <div className="p-5 space-y-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('chat');
            }}
            className="block font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap"
          >
            AlterAi
          </a>

          <nav className="space-y-1" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-500' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account & Memory Summary Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800/90 space-y-3">
          <div className="text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Memory Vault</span>
              <span className="font-mono-tabular">{formatBytes(profile.memoryBytesUsed)} / 10 MB</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-500"
                style={{ width: `${Math.min(100, (profile.memoryBytesUsed / (10 * 1024 * 1024)) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {profile.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile.subscriptionStatus === 'active'
                  ? profile.subscriptionTier === 'pro_yearly'
                    ? 'Pro Annual'
                    : 'Pro Monthly'
                  : 'Standard Access'}
              </p>
            </div>
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                title={t.signOut}
                aria-label={t.signOut}
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="p-2 rounded-lg text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer shrink-0"
                title={t.signIn}
                aria-label={t.signIn}
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Top Workspace Header */}
        <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#090e1a]/90 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden font-display text-lg font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap">
              AlterAi
            </span>
            <span className="hidden md:inline text-sm font-medium text-slate-500 dark:text-slate-400">
              AlterAi
            </span>
            <span className="hidden md:inline text-slate-300 dark:text-slate-700">/</span>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSkillsModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-cyan-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-500" />
              <span className="hidden sm:inline">{t.skillsBtn}</span>
            </button>

            {!firebaseUser ? (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t.signIn}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer whitespace-nowrap"
              >
                <span>{profile.displayName}</span>
              </button>
            )}
          </div>
        </header>

        {/* Email Verification Notice if signed in via unverified Email */}
        {firebaseUser && !canSyncCloud && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Verify your email address to enable cloud Firestore sync across devices.</span>
            </div>
            <button
              type="button"
              onClick={() => void resendVerificationEmail()}
              className="font-semibold underline cursor-pointer"
            >
              Resend Verification Email
            </button>
          </div>
        )}

        {/* Active Viewport */}
        <main className="flex-1 min-h-0 overflow-hidden">
          {activeTab === 'chat' && <ChatView />}
          {activeTab === 'studio' && <StudioGalleryView />}
          {activeTab === 'memory' && <MemoryBankView />}
          {activeTab === 'dashboard' && <DashboardView />}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          className="md:hidden shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090e1a] grid grid-cols-4"
          aria-label="Mobile Navigation"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                  isActive
                    ? 'text-cyan-600 dark:text-cyan-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-[72px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals */}
      <AuthModal />
      <SkillsMenuModal />
      <VoiceChatModal />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-16 md:bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-3.5 shadow-xl flex items-start justify-between gap-3"
            >
              <div className="space-y-0.5 text-xs">
                <p
                  className={`font-semibold ${
                    toast.variant === 'error'
                      ? 'text-rose-500'
                      : toast.variant === 'warning'
                      ? 'text-amber-500'
                      : toast.variant === 'success'
                      ? 'text-emerald-500'
                      : 'text-cyan-500'
                  }`}
                >
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-slate-600 dark:text-slate-300">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AlterAiProvider>
        <WorkspaceShell />
      </AlterAiProvider>
    </ErrorBoundary>
  );
}
