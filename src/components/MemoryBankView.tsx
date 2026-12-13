import React, { useMemo, useState } from 'react';
import { Brain, Trash2, Search, FileDown, FileSpreadsheet, Plus, AlertCircle } from 'lucide-react';
import { formatBytes, MEMORY_LIMIT_BYTES } from '../types';
import { useAlterAi } from '../lib/store';
import { exportAllDataAsCsv, exportAllDataAsPdf } from '../lib/exportUtils';

export function MemoryBankView() {
  const {
    profile,
    memories,
    conversations,
    messagesByConv,
    addMemory,
    deleteMemory,
    clearAllMemories,
    t,
    pushToast,
  } = useAlterAi();

  const [newMemory, setNewMemory] = useState('');
  const [newTag, setNewTag] = useState('Preference');
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'addinmemory' | 'manual'>('all');
  const [busy, setBusy] = useState(false);

  const usedBytes = useMemo(() => memories.reduce((sum, m) => sum + m.byteSize, 0), [memories]);
  const pct = Math.min(100, (usedBytes / MEMORY_LIMIT_BYTES) * 100);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memories.filter((m) => {
      if (sourceFilter !== 'all' && m.source !== sourceFilter) return false;
      if (!q) return true;
      return m.content.toLowerCase().includes(q) || m.tag.toLowerCase().includes(q);
    });
  }, [memories, searchQuery, sourceFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim() || busy) return;
    setBusy(true);
    const res = await addMemory(newMemory, 'manual', newTag);
    setBusy(false);
    if (res.ok) {
      setNewMemory('');
      pushToast({ title: 'Saved to Memory Bank', variant: 'success' });
    } else if (res.reason) {
      pushToast({ title: 'Unable to save memory', description: res.reason, variant: 'error' });
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header & Export Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {t.memoryTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.memorySubtitle}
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

        {/* 10 MB Capacity Meter */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Brain className="w-4 h-4 text-cyan-500" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.memoryUsedLabel}
              </span>
            </div>
            <div className="font-mono-tabular text-sm text-slate-700 dark:text-slate-200">
              {formatBytes(usedBytes)} / 10.00 MB ({pct.toFixed(2)}%)
            </div>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${Math.max(pct, usedBytes > 0 ? 1 : 0)}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.memoryTip} Per-user limit is strictly capped at 10 MB (10,485,760 bytes).
          </p>
        </section>

        {/* Add Memory Form */}
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              placeholder={t.addMemoryPlaceholder}
              maxLength={32000}
              className="md:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />
            <select
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="Preference">Preference</option>
              <option value="Project Context">Project Context</option>
              <option value="Workflow Rule">Workflow Rule</option>
              <option value="Personal Bio">Personal Bio</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Also works inline inside DETON 1 chat using <code className="font-mono-tabular text-cyan-600 dark:text-cyan-400">@addinmemory</code>
            </span>
            <button
              type="submit"
              disabled={busy || !newMemory.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.addMemoryBtn}
            </button>
          </div>
        </form>

        {/* Filter & List */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
              {(['all', 'addinmemory', 'manual'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSourceFilter(filter)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    sourceFilter === filter
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {filter === 'all' ? 'All Entries' : filter === 'addinmemory' ? '@addinmemory' : 'Manual'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search memories..."
                  className="pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
              {memories.length > 0 && (
                <button
                  type="button"
                  onClick={() => void clearAllMemories()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.clearAllMemories}
                </button>
              )}
            </div>
          </div>

          {filteredMemories.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-10 text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No memories match this view
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save a preference above or include @addinmemory in any DETON 1 chat prompt.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320]">
              {filteredMemories.map((mem) => (
                <div key={mem.id} className="p-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-cyan-600 dark:text-cyan-400">
                        {mem.source === 'addinmemory' ? '@addinmemory' : mem.tag}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{formatBytes(mem.byteSize)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(mem.createdAtIso).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-100 break-words">
                      {mem.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteMemory(mem.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                    aria-label="Delete memory"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
