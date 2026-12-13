import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Check,
  Bell,
  Sun,
  Moon,
  Globe,
  FileDown,
  FileSpreadsheet,
  HardDrive,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatBytes, MEMORY_LIMIT_BYTES, type LanguageCode } from '../types';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useAlterAi } from '../lib/store';
import {
  exportAllDataAsCsv,
  exportAllDataAsPdf,
  exportInvoiceAsPdf,
  exportPaymentsAsCsv,
} from '../lib/exportUtils';

export function DashboardView() {
  const {
    profile,
    memories,
    conversations,
    messagesByConv,
    mediaAssets,
    payments,
    updatePreferences,
    completeDemoSubscription,
    cancelSubscriptionRenewal,
    triggerRenewalPushNotification,
    t,
  } = useAlterAi();

  const [checkoutPlan, setCheckoutPlan] = useState<'pro_monthly' | 'pro_yearly' | null>(null);
  const [cardHolder, setCardHolder] = useState(profile.displayName || 'Alex Mercer');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/29');
  const [cvc, setCvc] = useState('842');
  const [processingPay, setProcessingPay] = useState(false);

  const storageMetrics = useMemo(() => {
    const memoryBytes = memories.reduce((sum, m) => sum + m.byteSize, 0);
    const chatBytes = conversations.reduce((sum, c) => sum + c.byteSize, 0);
    const galleryBytes = mediaAssets.reduce((sum, a) => sum + a.byteSize, 0);
    const totalVaultRatio = Math.min(100, (memoryBytes / MEMORY_LIMIT_BYTES) * 100);
    return { memoryBytes, chatBytes, galleryBytes, totalVaultRatio };
  }, [memories, conversations, mediaAssets]);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || processingPay) return;
    const digits = cardNumber.replace(/\D/g, '');
    const last4 = digits.slice(-4).padStart(4, '4');
    setProcessingPay(true);
    await completeDemoSubscription(checkoutPlan, last4);
    setProcessingPay(false);
    setCheckoutPlan(null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header & Data Exports */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {t.dashboardTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.dashboardSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                exportAllDataAsPdf({ profile, memories, conversations, messagesByConv })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-500 text-sm font-medium text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-4 h-4 text-cyan-500" />
              {t.exportPdf}
            </button>
            <button
              type="button"
              onClick={() =>
                exportAllDataAsCsv({ profile, memories, conversations, messagesByConv })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-500 text-sm font-medium text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-500" />
              {t.exportCsv}
            </button>
          </div>
        </div>

        {/* Storage Analytics Section */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-4 h-4 text-cyan-500" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.storageAnalytics}
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              Memory Vault Limit: 10.00 MB
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800/80 pt-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Memory Bank Usage</p>
              <p className="font-mono-tabular text-xl font-semibold text-slate-900 dark:text-slate-50">
                {formatBytes(storageMetrics.memoryBytes)}
              </p>
              <p className="font-mono-tabular text-xs text-cyan-600 dark:text-cyan-400">
                {storageMetrics.totalVaultRatio.toFixed(2)}% of 10.00 MB · {memories.length} items
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Saved Conversations</p>
              <p className="font-mono-tabular text-xl font-semibold text-slate-900 dark:text-slate-50">
                {formatBytes(storageMetrics.chatBytes)}
              </p>
              <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {conversations.length} active threads
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Studio Media Footprint</p>
              <p className="font-mono-tabular text-xl font-semibold text-slate-900 dark:text-slate-50">
                {formatBytes(storageMetrics.galleryBytes)}
              </p>
              <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {mediaAssets.length} generated assets
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Memory Quota Utilization</span>
              <span className="font-mono-tabular">{formatBytes(storageMetrics.memoryBytes)} / 10.00 MB</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-500 transition-all duration-300"
                style={{ width: `${Math.max(storageMetrics.totalVaultRatio, storageMetrics.memoryBytes > 0 ? 1.5 : 0)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Membership Plans ($199/mo & $599/yr) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.plansTitle}
            </h2>
            {profile.subscriptionStatus === 'active' && (
              <div className="flex items-center gap-3 text-xs">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  Active · Renews {profile.currentPeriodEnd ? new Date(profile.currentPeriodEnd).toLocaleDateString() : 'Next cycle'}
                </span>
                <button
                  type="button"
                  onClick={() => void cancelSubscriptionRenewal()}
                  className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  {t.cancelPlan}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Monthly Plan */}
            <div
              className={`rounded-xl border p-6 space-y-4 bg-white dark:bg-[#0d1320] ${
                profile.subscriptionTier === 'pro_monthly' && profile.subscriptionStatus === 'active'
                  ? 'border-cyan-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                    AlterAi Pro Monthly
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Flexible monthly studio & DETON 1 access
                  </p>
                </div>
                <span className="font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-50">
                  {t.monthlyPrice}
                </span>
              </div>

              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>Priority DETON 1 streaming & live voice chat</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>10 MB cloud-synced Memory Bank & PDF/CSV exports</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>Image & Video Studio gallery downloads</span>
                </li>
              </ul>

              <button
                type="button"
                disabled={profile.subscriptionTier === 'pro_monthly' && profile.subscriptionStatus === 'active'}
                onClick={() => setCheckoutPlan('pro_monthly')}
                className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {profile.subscriptionTier === 'pro_monthly' && profile.subscriptionStatus === 'active'
                  ? t.activePlan
                  : `${t.subscribeNow} — $199/mo`}
              </button>
            </div>

            {/* Yearly Plan */}
            <div
              className={`rounded-xl border p-6 space-y-4 bg-white dark:bg-[#0d1320] ${
                profile.subscriptionTier === 'pro_yearly' && profile.subscriptionStatus === 'active'
                  ? 'border-indigo-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                    AlterAi Pro Annual
                  </h3>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                    Save 74% vs. monthly billing ($1,789/yr savings)
                  </p>
                </div>
                <span className="font-mono-tabular text-xl font-bold text-slate-900 dark:text-slate-50">
                  {t.yearlyPrice}
                </span>
              </div>

              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>Everything in Pro Monthly for 12 full months</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>Unlimited skill profiles & custom instruction templates</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>Push renewal alerts & annual PDF tax invoices</span>
                </li>
              </ul>

              <button
                type="button"
                disabled={profile.subscriptionTier === 'pro_yearly' && profile.subscriptionStatus === 'active'}
                onClick={() => setCheckoutPlan('pro_yearly')}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {profile.subscriptionTier === 'pro_yearly' && profile.subscriptionStatus === 'active'
                  ? t.activePlan
                  : `${t.subscribeNow} — $599/yr`}
              </button>
            </div>
          </div>
        </section>

        {/* Workspace Settings */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.settingsTitle}
          </h2>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {/* Dark Mode Toggle */}
            <div className="py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {profile.theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-cyan-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.darkMode}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Switch between obsidian neon dark mode and high-contrast light workspace
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={profile.theme === 'dark'}
                onClick={() =>
                  void updatePreferences({ theme: profile.theme === 'dark' ? 'light' : 'dark' })
                }
                className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  profile.theme === 'dark'
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-300 bg-slate-100 text-slate-800'
                }`}
              >
                {profile.theme === 'dark' ? 'Dark Mode On' : 'Light Mode On'}
              </button>
            </div>

            {/* Multi-Language Selector */}
            <div className="py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-indigo-500" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.languageLabel}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Translates the workspace UI and sets DETON 1’s default response language
                  </p>
                </div>
              </div>
              <select
                value={profile.language}
                onChange={(e) => void updatePreferences({ language: e.target.value as LanguageCode })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.native} ({lang.label})
                  </option>
                ))}
              </select>
            </div>

            {/* Push Notifications for Subscription Renewal */}
            <div className="py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-emerald-500" />
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.pushReminders}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Receive browser push alerts ahead of your $199/mo or $599/yr renewal date
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void triggerRenewalPushNotification(true)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
                >
                  {t.testReminder}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updatePreferences({ pushRemindersEnabled: !profile.pushRemindersEnabled })
                  }
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    profile.pushRemindersEnabled
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {profile.pushRemindersEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Payment History Table */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.paymentHistory}
            </h2>
            {payments.length > 0 && (
              <button
                type="button"
                onClick={() => exportPaymentsAsCsv(payments)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export Payments CSV
              </button>
            )}
          </div>

          {payments.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No payments recorded yet. Subscribe to a Pro plan above to view receipts and invoices here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Invoice</th>
                    <th className="py-2.5 pr-4 font-medium">Plan</th>
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="py-2.5 pr-4 font-medium">Method</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                    <th className="py-2.5 pl-4 font-medium text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {payments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                      <td className="py-3 pr-4 font-mono-tabular text-xs text-slate-800 dark:text-slate-200">
                        {pay.invoiceNumber}
                      </td>
                      <td className="py-3 pr-4 text-slate-800 dark:text-slate-200">{pay.planLabel}</td>
                      <td className="py-3 pr-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {new Date(pay.createdAtIso).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-xs text-slate-600 dark:text-slate-300">
                        •••• {pay.cardLast4}
                      </td>
                      <td className="py-3 pr-4 font-mono-tabular text-right font-semibold text-slate-900 dark:text-slate-100">
                        ${pay.amountUsd.toFixed(2)}
                      </td>
                      <td className="py-3 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() => exportInvoiceAsPdf(pay, profile)}
                          className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Interactive Demo Checkout Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-cyan-500" />
                <div>
                  <h3 id="checkout-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                    AlterAi Interactive Checkout
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {checkoutPlan === 'pro_yearly' ? 'Pro Annual · $599.00 USD / year' : 'Pro Monthly · $199.00 USD / month'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCheckoutSubmit(e)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Cardholder Name
                </label>
                <input
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Card Number (Demo)
                </label>
                <input
                  type="text"
                  required
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Expiry
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    CVC
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={4}
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono-tabular text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Interactive demo payment: no real charge will be made.</span>
              </div>

              <button
                type="submit"
                disabled={processingPay}
                className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {processingPay
                  ? 'Confirming Payment...'
                  : `Pay $${checkoutPlan === 'pro_yearly' ? '599.00' : '199.00'} USD`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
