/**
 * Adversarial "Dirty Dozen" Security Rules Verification Matrix for AlterAi.
 * Intended for execution with @firebase/rules-unit-testing in an emulator environment.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-User Profile Hijack',
    operation: 'create',
    path: '/users/victim_uid',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'victim_uid', email: 'attacker@example.com' },
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: '/users/attacker_uid',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'attacker_uid', isAdmin: true },
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/unverified_uid/memories/mem_1',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'unverified_uid', content: 'test', byteSize: 4 },
  },
  {
    id: 4,
    name: '10 MB Memory Cap Overflow',
    operation: 'update',
    path: '/users/attacker_uid',
    expected: 'PERMISSION_DENIED',
    payload: { memoryBytesUsed: 10485761 },
  },
  {
    id: 5,
    name: 'ID Poisoning Attack',
    operation: 'create',
    path: '/users/attacker_uid/memories/bad id!!',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker_uid', content: 'bad', byteSize: 3 },
  },
  {
    id: 6,
    name: 'Client Timestamp Spoofing',
    operation: 'create',
    path: '/users/attacker_uid/memories/mem_2',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker_uid', content: 'spoof', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 7,
    name: 'Orphaned Chat Message',
    operation: 'create',
    path: '/users/attacker_uid/conversations/missing_conv/messages/msg_1',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker_uid', convId: 'missing_conv', role: 'user', text: 'hi' },
  },
  {
    id: 8,
    name: 'Cross-User Memory List Scraping',
    operation: 'list',
    path: '/users/victim_uid/memories',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Payment Record Tampering',
    operation: 'update',
    path: '/users/attacker_uid/payments/pay_1',
    expected: 'PERMISSION_DENIED',
    payload: { amountUsd: 1 },
  },
  {
    id: 10,
    name: 'Negative Payment Amount',
    operation: 'create',
    path: '/users/attacker_uid/payments/pay_2',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker_uid', amountUsd: -199, planId: 'pro_monthly' },
  },
  {
    id: 11,
    name: 'Oversized Skills Array',
    operation: 'update',
    path: '/users/attacker_uid',
    expected: 'PERMISSION_DENIED',
    payload: { activeSkills: Array.from({ length: 25 }, (_, i) => `skill_${i}`) },
  },
  {
    id: 12,
    name: 'Blanket Users List Scrape',
    operation: 'list',
    path: '/users',
    expected: 'PERMISSION_DENIED',
  },
];
