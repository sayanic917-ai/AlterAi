export type AppTab = 'chat' | 'studio' | 'memory' | 'dashboard';
export type LanguageCode = 'en' | 'es' | 'fr' | 'ja' | 'hi';
export type ThemeMode = 'dark' | 'light';
export type SubscriptionTier = 'free' | 'pro_monthly' | 'pro_yearly';
export type SubscriptionStatus = 'none' | 'active' | 'canceled';

export const MEMORY_LIMIT_BYTES = 10 * 1024 * 1024; // 10 MiB = 10,485,760 bytes

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  language: LanguageCode;
  theme: ThemeMode;
  activeSkills: string[];
  customInstructions: string;
  memoryBytesUsed: number;
  pushRemindersEnabled: boolean;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  currentPeriodEnd: string;
}

export interface MemoryEntry {
  id: string;
  ownerId: string;
  content: string;
  source: 'manual' | 'addinmemory' | 'imported';
  tag: string;
  byteSize: number;
  createdAtIso: string;
}

export interface Conversation {
  id: string;
  ownerId: string;
  title: string;
  messageCount: number;
  byteSize: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  convId: string;
  role: 'user' | 'assistant';
  text: string;
  mediaType: 'none' | 'image' | 'video';
  mediaId: string;
  mediaUrl?: string;
  byteSize: number;
  createdAtIso: string;
}

export interface MediaAsset {
  id: string;
  ownerId: string;
  title: string;
  prompt: string;
  mediaType: 'image' | 'video';
  aspectRatio: string;
  duration: string;
  model: string;
  url: string;
  byteSize: number;
  createdAtIso: string;
}

export interface PaymentRecord {
  id: string;
  ownerId: string;
  planId: 'pro_monthly' | 'pro_yearly';
  planLabel: string;
  amountUsd: number;
  currency: 'USD';
  status: 'paid';
  cardLast4: string;
  invoiceNumber: string;
  createdAtIso: string;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export const AVAILABLE_SKILLS: SkillDefinition[] = [
  {
    id: 'creative_director',
    name: 'Creative Art Director',
    description: 'Enhances visual concepts with lighting, framing, and palette depth.',
    category: 'Visual',
  },
  {
    id: 'code_architect',
    name: 'Code & Systems Architect',
    description: 'Delivers production-grade engineering blueprints and edge-case checks.',
    category: 'Engineering',
  },
  {
    id: 'cinematic_video',
    name: 'Cinematic Video Director',
    description: 'Crafts storyboard pacing, camera trajectories, and Omni motion prompts.',
    category: 'Video',
  },
  {
    id: 'strategic_mentor',
    name: 'Strategic Mentor',
    description: 'Turns complex goals into clear, high-leverage action plans.',
    category: 'Strategy',
  },
  {
    id: 'multilingual_coach',
    name: 'Global Polyglot',
    description: 'Adapts idioms, tone, and cultural nuances across all 5 languages.',
    category: 'Language',
  },
];

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
