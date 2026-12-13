import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, Check, FileText, Sliders, Download } from 'lucide-react';
import { AVAILABLE_SKILLS } from '../types';
import { useAlterAi } from '../lib/store';

export function SkillsMenuModal() {
  const { skillsModalOpen, setSkillsModalOpen, profile, updatePreferences, pushToast } = useAlterAi();
  const [selectedSkills, setSelectedSkills] = useState<string[]>(profile.activeSkills);
  const [instructions, setInstructions] = useState(profile.customInstructions);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (skillsModalOpen) {
      setSelectedSkills(profile.activeSkills);
      setInstructions(profile.customInstructions);
    }
  }, [skillsModalOpen, profile.activeSkills, profile.customInstructions]);

  if (!skillsModalOpen) return null;

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId].slice(0, 10)
    );
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setUploadedFileName(file.name);
      const merged = instructions.trim()
        ? `${instructions.trim()}\n\n[Imported from ${file.name}]\n${text.slice(0, 6000)}`
        : text.slice(0, 10000);
      setInstructions(merged.slice(0, 12000));
      pushToast({
        title: `Loaded ${file.name}`,
        description: 'Review and click Save Configuration to apply to DETON 1.',
        variant: 'info',
      });
    } catch {
      pushToast({ title: 'Unable to read instruction file', variant: 'error' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const template = `# DETON 1 Custom Instruction Profile\n\n## Tone & Focus\n- Keep technical explanations structured with clear next steps.\n- Offer one creative alternative when brainstorming.\n\n## Active Skills\n${selectedSkills.join(', ') || 'None'}\n\n## Custom Rules\n${instructions || 'Add your personal rules here.'}\n`;
    const blob = new Blob([template], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deton1_skills_instructions.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    setSaving(true);
    await updatePreferences({
      activeSkills: selectedSkills,
      customInstructions: instructions.slice(0, 12000),
    });
    setSaving(false);
    setSkillsModalOpen(false);
    pushToast({
      title: 'Skills & Custom Instructions Saved',
      description: `${selectedSkills.length} active skills applied to DETON 1.`,
      variant: 'success',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skills-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1320] p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 id="skills-modal-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                File Options — Skills & Custom Instructions
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Configure DETON 1 capabilities, import instruction files (.md, .txt, .json), or export your profile.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSkillsModalOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* File Import / Export Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <FileText className="w-4 h-4 text-cyan-500 shrink-0" />
            <span>
              {uploadedFileName ? `Imported: ${uploadedFileName}` : 'Attach an instruction file or download a template'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.txt,.json"
              onChange={(e) => void handleFileImport(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Import File
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export .md
            </button>
          </div>
        </div>

        {/* Modular Skills */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">DETON 1 Skill Modules</h3>
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              {selectedSkills.length} / {AVAILABLE_SKILLS.length} active
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {AVAILABLE_SKILLS.map((skill) => {
              const active = selectedSkills.includes(skill.id);
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => toggleSkill(skill.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{skill.name}</span>
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border ${
                        active
                          ? 'bg-cyan-500 border-cyan-500 text-slate-950'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {skill.category} · {skill.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Instructions Textarea */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="custom-instructions-input" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Custom System Instructions
            </label>
            <span className="font-mono-tabular text-xs text-slate-500">
              {instructions.length} / 12,000 chars
            </span>
          </div>
          <textarea
            id="custom-instructions-input"
            rows={5}
            maxLength={12000}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Define how DETON 1 should structure replies, coding conventions, tone, or domain context..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSkillsModalOpen(false)}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
