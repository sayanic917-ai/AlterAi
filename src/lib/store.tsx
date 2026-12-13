import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  appleProvider,
  auth,
  db,
  githubProvider,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  MEMORY_LIMIT_BYTES,
  utf8ByteLength,
  type AppTab,
  type ChatMessage,
  type Conversation,
  type LanguageCode,
  type MediaAsset,
  type MemoryEntry,
  type PaymentRecord,
  type SubscriptionTier,
  type ThemeMode,
  type ToastItem,
  type UserProfile,
} from '../types';
import { TRANSLATIONS, type TranslationBundle } from '../i18n/translations';

const GUEST_STORAGE_KEY = 'alterai_workspace_guest_v1';

export const DETON_AVATAR_URL = '/src/assets/images/deton_mentor_avatar_1797179410680.jpg';
export const SHOWCASE_GALLERY_ITEMS: MediaAsset[] = [
  {
    id: 'showcase_orbital_1',
    ownerId: 'showcase',
    title: 'Twilight Orbital Observatory',
    prompt: 'Cinematic architectural photograph of a serene futuristic glass and dark titanium research observatory suspended above twilight mist',
    mediaType: 'image',
    aspectRatio: '16:9',
    duration: '',
    model: 'Studio Preset',
    url: '/src/assets/images/showcase_orbital_habitat_1797179410360.jpg',
    byteSize: 284120,
    createdAtIso: '2026-12-10T14:20:00.000Z',
  },
  {
    id: 'showcase_synth_2',
    ownerId: 'showcase',
    title: 'Obsidian Acoustic Studio',
    prompt: 'Minimalist dark obsidian creative studio workspace with sculptural acoustic panels and a glowing cyan waveform display',
    mediaType: 'image',
    aspectRatio: '4:3',
    duration: '',
    model: 'Studio Preset',
    url: '/src/assets/images/showcase_synth_studio_1797179410709.jpg',
    byteSize: 241890,
    createdAtIso: '2026-12-11T09:15:00.000Z',
  },
];

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toIsoString(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function createDefaultProfile(uid: string, displayName: string, email: string): UserProfile {
  return {
    uid,
    displayName: displayName || 'Explorer',
    email: email || 'guest@alterai.local',
    language: 'en',
    theme: 'dark',
    activeSkills: ['strategic_mentor', 'creative_director'],
    customInstructions: '',
    memoryBytesUsed: 0,
    pushRemindersEnabled: false,
    subscriptionTier: 'free',
    subscriptionStatus: 'none',
    currentPeriodEnd: '',
  };
}

interface GuestSnapshot {
  profile: UserProfile;
  memories: MemoryEntry[];
  conversations: Conversation[];
  messagesByConv: Record<string, ChatMessage[]>;
  media: MediaAsset[];
  payments: PaymentRecord[];
}

function loadGuestSnapshot(): GuestSnapshot {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuestSnapshot;
      if (parsed && parsed.profile) return parsed;
    }
  } catch {
    // ignore corrupt localStorage
  }
  return {
    profile: createDefaultProfile('guest', 'Guest Explorer', 'guest@alterai.local'),
    memories: [],
    conversations: [],
    messagesByConv: {},
    media: [],
    payments: [],
  };
}

interface AlterAiContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  canSyncCloud: boolean;
  isLoadingData: boolean;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  profile: UserProfile;
  t: TranslationBundle;
  memories: MemoryEntry[];
  conversations: Conversation[];
  activeConvId: string | null;
  setActiveConvId: (id: string | null) => void;
  messagesByConv: Record<string, ChatMessage[]>;
  mediaAssets: MediaAsset[];
  payments: PaymentRecord[];
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  skillsModalOpen: boolean;
  setSkillsModalOpen: (open: boolean) => void;
  voiceModalOpen: boolean;
  setVoiceModalOpen: (open: boolean) => void;
  signInWithProvider: (provider: 'google' | 'github' | 'apple') => Promise<{ ok: boolean; error?: string; setupHint?: string }>;
  signInWithEmail: (email: string, password: string, isSignUp: boolean, displayName?: string) => Promise<{ ok: boolean; error?: string; setupHint?: string }>;
  resendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updatePreferences: (patch: Partial<Pick<UserProfile, 'displayName' | 'language' | 'theme' | 'activeSkills' | 'customInstructions' | 'pushRemindersEnabled'>>) => Promise<void>;
  addMemory: (content: string, source: 'manual' | 'addinmemory' | 'imported', tag?: string) => Promise<{ ok: boolean; reason?: string }>;
  deleteMemory: (memoryId: string) => Promise<void>;
  clearAllMemories: () => Promise<void>;
  sendChatMessage: (rawPrompt: string) => Promise<void>;
  startNewConversation: () => void;
  deleteConversation: (convId: string) => Promise<void>;
  isStreamingChat: boolean;
  streamingText: string;
  registerMediaAsset: (asset: Omit<MediaAsset, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<MediaAsset>;
  deleteMediaAsset: (mediaId: string) => Promise<void>;
  completeDemoSubscription: (planId: 'pro_monthly' | 'pro_yearly', cardLast4: string) => Promise<PaymentRecord>;
  cancelSubscriptionRenewal: () => Promise<void>;
  triggerRenewalPushNotification: (isTest?: boolean) => Promise<void>;
}

const AlterAiContext = createContext<AlterAiContextValue | null>(null);

export function AlterAiProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const initialGuest = useMemo(() => loadGuestSnapshot(), []);
  const [profile, setProfile] = useState<UserProfile>(initialGuest.profile);
  const [memories, setMemories] = useState<MemoryEntry[]>(initialGuest.memories);
  const [conversations, setConversations] = useState<Conversation[]>(initialGuest.conversations);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialGuest.conversations[0]?.id ?? null);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>(initialGuest.messagesByConv);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(initialGuest.media);
  const [payments, setPayments] = useState<PaymentRecord[]>(initialGuest.payments);

  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [isStreamingChat, setIsStreamingChat] = useState(false);
  const [streamingText, setStreamingText] = useState('');

  const canSyncCloud = Boolean(firebaseUser && firebaseUser.emailVerified);
  const t = TRANSLATIONS[profile.language] || TRANSLATIONS.en;

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  // Persist guest snapshot when not syncing to cloud
  useEffect(() => {
    if (!canSyncCloud) {
      const snap: GuestSnapshot = {
        profile,
        memories,
        conversations,
        messagesByConv,
        media: mediaAssets,
        payments,
      };
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snap));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [canSyncCloud, profile, memories, conversations, messagesByConv, mediaAssets, payments]);

  // Load user data from Firestore when verified user signs in
  const loadCloudWorkspace = useCallback(async (user: User) => {
    const uid = user.uid;
    setIsLoadingData(true);
    try {
      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      let loadedProfile: UserProfile;
      if (!userSnap.exists()) {
        loadedProfile = createDefaultProfile(
          uid,
          user.displayName || user.email?.split('@')[0] || 'Explorer',
          user.email || 'user@alterai.local'
        );
        try {
          await setDoc(userRef, {
            ...loadedProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      } else {
        const d = userSnap.data();
        loadedProfile = {
          uid: String(d.uid || uid),
          displayName: String(d.displayName || user.displayName || 'Explorer'),
          email: String(d.email || user.email || ''),
          language: (d.language as LanguageCode) || 'en',
          theme: (d.theme as ThemeMode) || 'dark',
          activeSkills: Array.isArray(d.activeSkills) ? d.activeSkills : [],
          customInstructions: String(d.customInstructions || ''),
          memoryBytesUsed: Number(d.memoryBytesUsed || 0),
          pushRemindersEnabled: Boolean(d.pushRemindersEnabled),
          subscriptionTier: (d.subscriptionTier as SubscriptionTier) || 'free',
          subscriptionStatus: d.subscriptionStatus || 'none',
          currentPeriodEnd: String(d.currentPeriodEnd || ''),
        };
      }

      // Load memories (bounded with limit 50)
      const memPath = `users/${uid}/memories`;
      let loadedMemories: MemoryEntry[] = [];
      try {
        const memQ = query(
          collection(db, memPath),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        const memDocs = await getDocs(memQ);
        loadedMemories = memDocs.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId),
            content: String(d.content),
            source: (d.source as MemoryEntry['source']) || 'manual',
            tag: String(d.tag || 'General'),
            byteSize: Number(d.byteSize || 0),
            createdAtIso: toIsoString(d.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, memPath);
      }

      // Load conversations
      const convPath = `users/${uid}/conversations`;
      let loadedConvs: Conversation[] = [];
      try {
        const convQ = query(
          collection(db, convPath),
          where('ownerId', '==', uid),
          orderBy('updatedAt', 'desc'),
          limit(30)
        );
        const convDocs = await getDocs(convQ);
        loadedConvs = convDocs.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId),
            title: String(d.title || 'Conversation'),
            messageCount: Number(d.messageCount || 0),
            byteSize: Number(d.byteSize || 0),
            createdAtIso: toIsoString(d.createdAt),
            updatedAtIso: toIsoString(d.updatedAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, convPath);
      }

      // Load messages for the most recent 10 conversations
      const msgMap: Record<string, ChatMessage[]> = {};
      for (const conv of loadedConvs.slice(0, 10)) {
        const msgPath = `users/${uid}/conversations/${conv.id}/messages`;
        try {
          const msgQ = query(
            collection(db, msgPath),
            where('ownerId', '==', uid),
            orderBy('createdAt', 'asc'),
            limit(50)
          );
          const msgDocs = await getDocs(msgQ);
          msgMap[conv.id] = msgDocs.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              ownerId: String(d.ownerId),
              convId: String(d.convId),
              role: d.role === 'assistant' ? 'assistant' : 'user',
              text: String(d.text),
              mediaType: d.mediaType || 'none',
              mediaId: String(d.mediaId || ''),
              byteSize: Number(d.byteSize || 0),
              createdAtIso: toIsoString(d.createdAt),
            };
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, msgPath);
        }
      }

      // Load media metadata
      const mediaPath = `users/${uid}/media`;
      let loadedMedia: MediaAsset[] = [];
      try {
        const mediaQ = query(
          collection(db, mediaPath),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        const mediaDocs = await getDocs(mediaQ);
        loadedMedia = mediaDocs.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId),
            title: String(d.title),
            prompt: String(d.prompt),
            mediaType: d.mediaType === 'video' ? 'video' : 'image',
            aspectRatio: String(d.aspectRatio || '1:1'),
            duration: String(d.duration || ''),
            model: String(d.model || ''),
            url: String(d.url || ''),
            byteSize: Number(d.byteSize || 0),
            createdAtIso: toIsoString(d.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, mediaPath);
      }

      // Load payment history
      const payPath = `users/${uid}/payments`;
      let loadedPayments: PaymentRecord[] = [];
      try {
        const payQ = query(
          collection(db, payPath),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        const payDocs = await getDocs(payQ);
        loadedPayments = payDocs.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId),
            planId: d.planId === 'pro_yearly' ? 'pro_yearly' : 'pro_monthly',
            planLabel: String(d.planLabel),
            amountUsd: Number(d.amountUsd),
            currency: 'USD',
            status: 'paid',
            cardLast4: String(d.cardLast4),
            invoiceNumber: String(d.invoiceNumber),
            createdAtIso: toIsoString(d.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, payPath);
      }

      // Recompute exact memoryBytesUsed from loaded memories
      const exactMemBytes = loadedMemories.reduce((acc, m) => acc + m.byteSize, 0);
      loadedProfile.memoryBytesUsed = exactMemBytes;

      setProfile(loadedProfile);
      setMemories(loadedMemories);
      setConversations(loadedConvs);
      setMessagesByConv(msgMap);
      setActiveConvId(loadedConvs[0]?.id ?? null);
      setMediaAssets(loadedMedia);
      setPayments(loadedPayments);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        void loadCloudWorkspace(user);
      } else if (!user) {
        const guest = loadGuestSnapshot();
        setProfile(guest.profile);
        setMemories(guest.memories);
        setConversations(guest.conversations);
        setMessagesByConv(guest.messagesByConv);
        setActiveConvId(guest.conversations[0]?.id ?? null);
        setMediaAssets(guest.media);
        setPayments(guest.payments);
      }
    });
    return unsub;
  }, [loadCloudWorkspace]);

  const signInWithProvider = useCallback(
    async (providerType: 'google' | 'github' | 'apple'): Promise<{ ok: boolean; error?: string; setupHint?: string }> => {
      try {
        const provider =
          providerType === 'google'
            ? googleProvider
            : providerType === 'github'
            ? githubProvider
            : appleProvider;
        const res = await signInWithPopup(auth, provider);
        setAuthModalOpen(false);
        pushToast({
          title: `Welcome, ${res.user.displayName || res.user.email || 'Explorer'}`,
          description: res.user.emailVerified
            ? 'Your AlterAi workspace is synced to cloud storage.'
            : 'Signed in! Verify your email to enable Firestore cloud sync.',
          variant: 'success',
        });
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        const msg = err instanceof Error ? err.message : String(err);
        if (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain') {
          return {
            ok: false,
            error: `${providerType.toUpperCase()} provider is not enabled yet in Firebase Authentication.`,
            setupHint: `Open Firebase Console -> Authentication -> Sign-in method and enable the ${providerType} provider with your OAuth client credentials.`,
          };
        }
        return { ok: false, error: msg };
      }
    },
    [pushToast]
  );

  const signInWithEmail = useCallback(
    async (
      email: string,
      password: string,
      isSignUp: boolean,
      displayName?: string
    ): Promise<{ ok: boolean; error?: string; setupHint?: string }> => {
      try {
        if (isSignUp) {
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          if (displayName?.trim()) {
            await updateProfile(cred.user, { displayName: displayName.trim() });
          }
          await sendEmailVerification(cred.user);
          setAuthModalOpen(false);
          pushToast({
            title: 'Account created — verification sent',
            description: 'Check your inbox to verify your email and unlock cloud database sync.',
            variant: 'info',
          });
        } else {
          await signInWithEmailAndPassword(auth, email.trim(), password);
          setAuthModalOpen(false);
          pushToast({
            title: 'Signed in to AlterAi',
            variant: 'success',
          });
        }
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        const msg = err instanceof Error ? err.message : String(err);
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error: 'Email/Password sign-in is not enabled yet in Firebase Console.',
            setupHint: 'Open Firebase Console -> Authentication -> Sign-in method and toggle on Email/Password.',
          };
        }
        return { ok: false, error: msg };
      }
    },
    [pushToast]
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      pushToast({
        title: 'Verification email sent',
        description: `Sent to ${firebaseUser.email}. Refresh after clicking the link.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Could not send verification email',
        description: err instanceof Error ? err.message : 'Try again shortly.',
        variant: 'error',
      });
    }
  }, [firebaseUser, pushToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    pushToast({ title: 'Signed out', variant: 'info' });
  }, [pushToast]);

  const updatePreferences = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          'displayName' | 'language' | 'theme' | 'activeSkills' | 'customInstructions' | 'pushRemindersEnabled'
        >
      >
    ) => {
      const next: UserProfile = {
        ...profile,
        ...patch,
        activeSkills: (patch.activeSkills ?? profile.activeSkills).slice(0, 10),
        customInstructions: (patch.customInstructions ?? profile.customInstructions).slice(0, 12000),
      };
      setProfile(next);

      if (canSyncCloud && firebaseUser) {
        const path = `users/${firebaseUser.uid}`;
        try {
          await updateDoc(doc(db, path), {
            displayName: next.displayName,
            language: next.language,
            theme: next.theme,
            activeSkills: next.activeSkills,
            customInstructions: next.customInstructions,
            pushRemindersEnabled: next.pushRemindersEnabled,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [canSyncCloud, firebaseUser, profile]
  );

  const addMemory = useCallback(
    async (
      rawContent: string,
      source: 'manual' | 'addinmemory' | 'imported',
      tag = 'Preference'
    ): Promise<{ ok: boolean; reason?: string }> => {
      const content = rawContent.trim().slice(0, 32000);
      if (!content) return { ok: false, reason: 'Memory cannot be empty.' };

      const byteSize = Math.max(1, utf8ByteLength(content));
      if (byteSize > 65536) {
        return { ok: false, reason: 'Single memory entry cannot exceed 64 KB.' };
      }

      const currentBytes = memories.reduce((sum, m) => sum + m.byteSize, 0);
      if (currentBytes + byteSize > MEMORY_LIMIT_BYTES) {
        pushToast({
          title: '10 MB Memory Bank Limit Reached',
          description: 'Delete older memories in the Memory Bank tab to free space.',
          variant: 'warning',
        });
        return { ok: false, reason: '10 MB per-user memory quota exceeded.' };
      }

      const memId = makeId('mem');
      const ownerId = canSyncCloud && firebaseUser ? firebaseUser.uid : profile.uid;
      const newEntry: MemoryEntry = {
        id: memId,
        ownerId,
        content,
        source,
        tag: tag.slice(0, 64) || 'Preference',
        byteSize,
        createdAtIso: new Date().toISOString(),
      };

      const nextBytes = currentBytes + byteSize;
      setMemories((prev) => [newEntry, ...prev]);
      setProfile((prev) => ({ ...prev, memoryBytesUsed: nextBytes }));

      if (canSyncCloud && firebaseUser) {
        const memPath = `users/${firebaseUser.uid}/memories/${memId}`;
        try {
          await setDoc(doc(db, memPath), {
            ownerId: firebaseUser.uid,
            content: newEntry.content,
            source: newEntry.source,
            tag: newEntry.tag,
            byteSize: newEntry.byteSize,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            memoryBytesUsed: nextBytes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, memPath);
        }
      }

      return { ok: true };
    },
    [canSyncCloud, firebaseUser, memories, profile.uid, pushToast]
  );

  const deleteMemory = useCallback(
    async (memoryId: string) => {
      const target = memories.find((m) => m.id === memoryId);
      if (!target) return;
      const nextList = memories.filter((m) => m.id !== memoryId);
      const nextBytes = nextList.reduce((sum, m) => sum + m.byteSize, 0);

      setMemories(nextList);
      setProfile((prev) => ({ ...prev, memoryBytesUsed: nextBytes }));

      if (canSyncCloud && firebaseUser) {
        const memPath = `users/${firebaseUser.uid}/memories/${memoryId}`;
        try {
          await deleteDoc(doc(db, memPath));
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            memoryBytesUsed: nextBytes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, memPath);
        }
      }
      pushToast({ title: 'Memory removed', variant: 'info' });
    },
    [canSyncCloud, firebaseUser, memories, pushToast]
  );

  const clearAllMemories = useCallback(async () => {
    const existingIds = memories.map((m) => m.id);
    setMemories([]);
    setProfile((prev) => ({ ...prev, memoryBytesUsed: 0 }));

    if (canSyncCloud && firebaseUser) {
      for (const id of existingIds) {
        const memPath = `users/${firebaseUser.uid}/memories/${id}`;
        try {
          await deleteDoc(doc(db, memPath));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, memPath);
        }
      }
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          memoryBytesUsed: 0,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
    pushToast({ title: 'Memory Bank cleared', variant: 'info' });
  }, [canSyncCloud, firebaseUser, memories, pushToast]);

  const startNewConversation = useCallback(() => {
    setActiveConvId(null);
  }, []);

  const deleteConversation = useCallback(
    async (convId: string) => {
      const msgs = messagesByConv[convId] || [];
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      setMessagesByConv((prev) => {
        const copy = { ...prev };
        delete copy[convId];
        return copy;
      });
      if (activeConvId === convId) {
        setActiveConvId(null);
      }

      if (canSyncCloud && firebaseUser) {
        for (const m of msgs) {
          const msgPath = `users/${firebaseUser.uid}/conversations/${convId}/messages/${m.id}`;
          try {
            await deleteDoc(doc(db, msgPath));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, msgPath);
          }
        }
        const convPath = `users/${firebaseUser.uid}/conversations/${convId}`;
        try {
          await deleteDoc(doc(db, convPath));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, convPath);
        }
      }
    },
    [activeConvId, canSyncCloud, firebaseUser, messagesByConv]
  );

  const activeConvIdRef = useRef(activeConvId);
  activeConvIdRef.current = activeConvId;

  const sendChatMessage = useCallback(
    async (rawPrompt: string) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed || isStreamingChat) return;

      // Detect @addinmemory directive anywhere in prompt
      let addedMemoryNotice: string | undefined;
      const memMatch = trimmed.match(/@addinmemory\s+([\s\S]+)/i);
      if (memMatch && memMatch[1]) {
        const memoryContent = memMatch[1].trim();
        if (memoryContent) {
          const saved = await addMemory(memoryContent, 'addinmemory', 'DETON Retention');
          if (saved.ok) {
            addedMemoryNotice = memoryContent;
            pushToast({
              title: 'Added to Memory Bank',
              description: memoryContent.slice(0, 80),
              variant: 'success',
            });
          }
        }
      }

      const ownerId = canSyncCloud && firebaseUser ? firebaseUser.uid : profile.uid;
      let convId = activeConvIdRef.current;
      const nowIso = new Date().toISOString();
      const userBytes = utf8ByteLength(trimmed);

      if (!convId) {
        convId = makeId('conv');
        const newConv: Conversation = {
          id: convId,
          ownerId,
          title: trimmed.replace(/@addinmemory/gi, '').trim().slice(0, 64) || 'New Conversation',
          messageCount: 0,
          byteSize: 0,
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConvId(convId);

        if (canSyncCloud && firebaseUser) {
          const convPath = `users/${firebaseUser.uid}/conversations/${convId}`;
          try {
            await setDoc(doc(db, convPath), {
              ownerId: firebaseUser.uid,
              title: newConv.title,
              messageCount: 0,
              byteSize: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, convPath);
          }
        }
      }

      const userMsg: ChatMessage = {
        id: makeId('msg'),
        ownerId,
        convId,
        role: 'user',
        text: trimmed,
        mediaType: 'none',
        mediaId: '',
        byteSize: userBytes,
        createdAtIso: nowIso,
      };

      const prevHistory = messagesByConv[convId] || [];
      const nextHistory = [...prevHistory, userMsg];
      setMessagesByConv((prev) => ({ ...prev, [convId!]: nextHistory }));

      if (canSyncCloud && firebaseUser) {
        const msgPath = `users/${firebaseUser.uid}/conversations/${convId}/messages/${userMsg.id}`;
        try {
          await setDoc(doc(db, msgPath), {
            ownerId: firebaseUser.uid,
            convId,
            role: 'user',
            text: userMsg.text,
            mediaType: 'none',
            mediaId: '',
            byteSize: userMsg.byteSize,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, msgPath);
        }
      }

      setIsStreamingChat(true);
      setStreamingText('');
      let accumulated = '';

      try {
        const resp = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            memories: memories.map((m) => m.content),
            skills: profile.activeSkills,
            customInstructions: profile.customInstructions,
            language: profile.language,
            addedMemoryNotice,
          }),
        });

        if (!resp.ok || !resp.body) {
          throw new Error(`Chat server returned ${resp.status}`);
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const jsonText = line.slice(5).trim();
            if (!jsonText) continue;
            const payload = JSON.parse(jsonText) as { chunk?: string; error?: string; done?: boolean };
            if (payload.error) {
              throw new Error(payload.error);
            }
            if (payload.chunk) {
              accumulated += payload.chunk;
              setStreamingText(accumulated);
            }
          }
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Unable to reach DETON 1.';
        pushToast({ title: 'DETON 1 Error', description: errMsg, variant: 'error' });
        accumulated = accumulated || `I ran into an API issue: ${errMsg}`;
      } finally {
        setIsStreamingChat(false);
        setStreamingText('');
      }

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        ownerId,
        convId,
        role: 'assistant',
        text: accumulated || 'Ready whenever you are.',
        mediaType: 'none',
        mediaId: '',
        byteSize: utf8ByteLength(accumulated || 'Ready whenever you are.'),
        createdAtIso: new Date().toISOString(),
      };

      const finalMsgs = [...nextHistory, assistantMsg];
      setMessagesByConv((prev) => ({ ...prev, [convId!]: finalMsgs }));

      const totalBytes = finalMsgs.reduce((acc, m) => acc + m.byteSize, 0);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, messageCount: finalMsgs.length, byteSize: totalBytes, updatedAtIso: new Date().toISOString() }
            : c
        )
      );

      if (canSyncCloud && firebaseUser) {
        const msgPath = `users/${firebaseUser.uid}/conversations/${convId}/messages/${assistantMsg.id}`;
        const convPath = `users/${firebaseUser.uid}/conversations/${convId}`;
        try {
          await setDoc(doc(db, msgPath), {
            ownerId: firebaseUser.uid,
            convId,
            role: 'assistant',
            text: assistantMsg.text,
            mediaType: 'none',
            mediaId: '',
            byteSize: assistantMsg.byteSize,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, convPath), {
            messageCount: finalMsgs.length,
            byteSize: totalBytes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, msgPath);
        }
      }
    },
    [addMemory, canSyncCloud, firebaseUser, isStreamingChat, memories, messagesByConv, profile.activeSkills, profile.customInstructions, profile.language, profile.uid, pushToast]
  );

  const registerMediaAsset = useCallback(
    async (asset: Omit<MediaAsset, 'id' | 'ownerId' | 'createdAtIso'>): Promise<MediaAsset> => {
      const id = makeId('media');
      const ownerId = canSyncCloud && firebaseUser ? firebaseUser.uid : profile.uid;
      const created: MediaAsset = {
        ...asset,
        id,
        ownerId,
        createdAtIso: new Date().toISOString(),
      };
      setMediaAssets((prev) => [created, ...prev]);

      if (canSyncCloud && firebaseUser) {
        const mediaPath = `users/${firebaseUser.uid}/media/${id}`;
        try {
          await setDoc(doc(db, mediaPath), {
            ownerId: firebaseUser.uid,
            title: created.title.slice(0, 140),
            prompt: created.prompt.slice(0, 4000),
            mediaType: created.mediaType,
            aspectRatio: created.aspectRatio,
            duration: created.duration,
            model: created.model,
            url: created.url,
            byteSize: Math.round(created.byteSize),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, mediaPath);
        }
      }
      return created;
    },
    [canSyncCloud, firebaseUser, profile.uid]
  );

  const deleteMediaAsset = useCallback(
    async (mediaId: string) => {
      setMediaAssets((prev) => prev.filter((m) => m.id !== mediaId));
      if (canSyncCloud && firebaseUser) {
        const mediaPath = `users/${firebaseUser.uid}/media/${mediaId}`;
        try {
          await deleteDoc(doc(db, mediaPath));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, mediaPath);
        }
      }
      pushToast({ title: 'Removed from gallery', variant: 'info' });
    },
    [canSyncCloud, firebaseUser, pushToast]
  );

  const completeDemoSubscription = useCallback(
    async (planId: 'pro_monthly' | 'pro_yearly', cardLast4: string): Promise<PaymentRecord> => {
      const amountUsd = planId === 'pro_yearly' ? 599 : 199;
      const planLabel = planId === 'pro_yearly' ? 'AlterAi Pro Annual ($599/yr)' : 'AlterAi Pro Monthly ($199/mo)';
      const now = new Date();
      const nextPeriod = new Date(now);
      if (planId === 'pro_yearly') {
        nextPeriod.setFullYear(nextPeriod.getFullYear() + 1);
      } else {
        nextPeriod.setMonth(nextPeriod.getMonth() + 1);
      }
      const periodEndIso = nextPeriod.toISOString();
      const payId = makeId('pay');
      const ownerId = canSyncCloud && firebaseUser ? firebaseUser.uid : profile.uid;

      const record: PaymentRecord = {
        id: payId,
        ownerId,
        planId,
        planLabel,
        amountUsd,
        currency: 'USD',
        status: 'paid',
        cardLast4,
        invoiceNumber: `INV-${now.getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`,
        createdAtIso: now.toISOString(),
      };

      setPayments((prev) => [record, ...prev]);
      setProfile((prev) => ({
        ...prev,
        subscriptionTier: planId,
        subscriptionStatus: 'active',
        currentPeriodEnd: periodEndIso,
      }));

      if (canSyncCloud && firebaseUser) {
        const payPath = `users/${firebaseUser.uid}/payments/${payId}`;
        const userPath = `users/${firebaseUser.uid}`;
        try {
          await setDoc(doc(db, payPath), {
            ownerId: firebaseUser.uid,
            planId: record.planId,
            planLabel: record.planLabel,
            amountUsd: record.amountUsd,
            currency: 'USD',
            status: 'paid',
            cardLast4: record.cardLast4,
            invoiceNumber: record.invoiceNumber,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, userPath), {
            subscriptionTier: planId,
            subscriptionStatus: 'active',
            currentPeriodEnd: periodEndIso,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, payPath);
        }
      }

      pushToast({
        title: 'Membership Activated',
        description: `${planLabel} · Invoice ${record.invoiceNumber}`,
        variant: 'success',
      });
      return record;
    },
    [canSyncCloud, firebaseUser, profile.uid, pushToast]
  );

  const cancelSubscriptionRenewal = useCallback(async () => {
    setProfile((prev) => ({
      ...prev,
      subscriptionStatus: 'canceled',
    }));
    if (canSyncCloud && firebaseUser) {
      const userPath = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, userPath), {
          subscriptionTier: profile.subscriptionTier,
          subscriptionStatus: 'canceled',
          currentPeriodEnd: profile.currentPeriodEnd,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
    pushToast({
      title: 'Auto-renewal canceled',
      description: 'Your current benefits remain active until the end of the billing period.',
      variant: 'info',
    });
  }, [canSyncCloud, firebaseUser, profile.currentPeriodEnd, profile.subscriptionTier, pushToast]);

  const triggerRenewalPushNotification = useCallback(
    async (isTest = false) => {
      const renewDate = profile.currentPeriodEnd
        ? new Date(profile.currentPeriodEnd).toLocaleDateString()
        : new Date(Date.now() + 5 * 86400000).toLocaleDateString();
      const planText =
        profile.subscriptionTier === 'pro_yearly'
          ? 'AlterAi Pro Annual ($599/yr)'
          : 'AlterAi Pro Monthly ($199/mo)';

      const title = isTest ? 'AlterAi Renewal Reminder (Preview)' : 'AlterAi Subscription Renewal Upcoming';
      const body = `${planText} is scheduled to renew on ${renewDate}. Manage billing anytime in your Dashboard.`;

      if (typeof window !== 'undefined' && 'Notification' in window) {
        let perm = Notification.permission;
        if (perm === 'default') {
          perm = await Notification.requestPermission();
        }
        if (perm === 'granted') {
          new Notification(title, { body });
          pushToast({ title: 'Push notification dispatched', description: body, variant: 'success' });
          return;
        }
      }
      pushToast({ title, description: body, variant: 'info' });
    },
    [profile.currentPeriodEnd, profile.subscriptionTier, pushToast]
  );

  const value: AlterAiContextValue = {
    authReady,
    firebaseUser,
    canSyncCloud,
    isLoadingData,
    activeTab,
    setActiveTab,
    profile,
    t,
    memories,
    conversations,
    activeConvId,
    setActiveConvId,
    messagesByConv,
    mediaAssets,
    payments,
    toasts,
    pushToast,
    dismissToast,
    authModalOpen,
    setAuthModalOpen,
    skillsModalOpen,
    setSkillsModalOpen,
    voiceModalOpen,
    setVoiceModalOpen,
    signInWithProvider,
    signInWithEmail,
    resendVerificationEmail,
    signOutUser,
    updatePreferences,
    addMemory,
    deleteMemory,
    clearAllMemories,
    sendChatMessage,
    startNewConversation,
    deleteConversation,
    isStreamingChat,
    streamingText,
    registerMediaAsset,
    deleteMediaAsset,
    completeDemoSubscription,
    cancelSubscriptionRenewal,
    triggerRenewalPushNotification,
  };

  return <AlterAiContext.Provider value={value}>{children}</AlterAiContext.Provider>;
}

export function useAlterAi() {
  const ctx = useContext(AlterAiContext);
  if (!ctx) throw new Error('useAlterAi must be used inside AlterAiProvider');
  return ctx;
}
