import { useState } from 'react';
import { Brain, Plus, Trash2, X } from 'lucide-react';
import type { AiMemoryItem, Language } from '../lib/types';

interface AiMemoryModalProps {
  open: boolean;
  language: Language;
  memories: AiMemoryItem[];
  onClose: () => void;
  onAdd: (text: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AiMemoryModal({
  open,
  language,
  memories,
  onClose,
  onAdd,
  onDelete,
}: AiMemoryModalProps) {
  const [draft, setDraft] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (cleaned.length < 2 || saving) return;
    setSaving(true);
    try {
      await onAdd(cleaned);
      setDraft('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#031B13]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-cerra-up flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#E2E4EC] bg-white shadow-[0_24px_56px_-16px_rgba(3,27,19,0.35)]"
      >
        <div className="flex items-center justify-between border-b border-[#ECEEF3] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
              <Brain className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#0D1F18]">
                {language === 'en' ? 'AI Memory' : 'Memori AI'}
              </h2>
              <p className="text-[11px] text-[#52605A]">
                {language === 'en'
                  ? 'Saved context remembered across all chats'
                  : 'Konteks yang diingat Cerra AI di setiap percakapan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] transition-colors hover:bg-[#F7F7FF] hover:text-[#064734]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="border-b border-[#ECEEF3] p-4">
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={260}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                language === 'en'
                  ? 'e.g. I prefer TypeScript & concise answers'
                  : 'cth. Saya suka TypeScript & jawaban singkat'
              }
              className="h-10 flex-1 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 px-3.5 text-xs text-[#0D1F18] placeholder:text-[#52605A]/65 focus:border-[#064734] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving || draft.trim().length < 2}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#064734] px-3.5 text-xs font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{language === 'en' ? 'Add' : 'Tambah'}</span>
            </button>
          </div>
          <p className="mt-2 text-[10px] text-[#52605A]">
            {language === 'en'
              ? 'Tip: You can also type "remember ..." directly in chat.'
              : 'Tips: Anda juga bisa mengetik "ingat ..." langsung di chat.'}
          </p>
        </form>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {memories.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#52605A]">
              {language === 'en'
                ? 'No saved memories yet.'
                : 'Belum ada memori yang tersimpan.'}
            </p>
          ) : (
            memories.map((mem) => (
              <div
                key={mem.id}
                className="flex items-start gap-2.5 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 px-3.5 py-2.5"
              >
                <p className="flex-1 text-xs leading-relaxed text-[#0D1F18] break-words">
                  {mem.text}
                </p>
                <button
                  type="button"
                  onClick={() => void onDelete(mem.id)}
                  aria-label={language === 'en' ? 'Delete memory' : 'Hapus memori'}
                  className="shrink-0 rounded-lg p-1 text-[#52605A] transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
