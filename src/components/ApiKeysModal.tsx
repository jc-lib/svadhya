import { useEffect, useState, FormEvent } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, ShieldCheck, X } from 'lucide-react';

interface ApiKeysModalProps {
  open: boolean;
  groqKey: string;
  geminiKey: string;
  hasServerFallback: boolean;
  onClose: () => void;
  onSave: (groqKey: string, geminiKey: string) => void;
}

export function ApiKeysModal({
  open,
  groqKey,
  geminiKey,
  hasServerFallback,
  onClose,
  onSave,
}: ApiKeysModalProps) {
  const [groqInput, setGroqInput] = useState(groqKey);
  const [geminiInput, setGeminiInput] = useState(geminiKey);
  const [showGroq, setShowGroq] = useState(false);
  const [showGemini, setShowGemini] = useState(false);

  useEffect(() => {
    if (open) {
      setGroqInput(groqKey);
      setGeminiInput(geminiKey);
      setShowGroq(false);
      setShowGemini(false);
    }
  }, [open, groqKey, geminiKey]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(groqInput.trim(), geminiInput.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-keys-heading"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-[#E5DDD0] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE3D8]">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#6E0D14]" />
            <h2 id="api-keys-heading" className="font-display text-xl font-semibold text-[#1E1514]">
              AI Summary Keys
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#261C1A] hover:text-[#1E1514] hover:bg-[#F5F1EA] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <p className="text-sm text-[#261C1A] leading-relaxed">
            Paste your own free key to generate visual book summaries. Groq is used first for speed, and Gemini acts as an automatic backup if needed.
          </p>

          {/* Primary: Groq Key */}
          <div className="space-y-2 rounded-lg border border-[#E5DDD0] bg-[#FAF8F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="groq-key-input" className="text-xs font-semibold text-[#1E1514]">
                Groq API Key <span className="text-[#96620C] font-medium">(Primary)</span>
              </label>
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6E0D14] hover:underline"
              >
                <span>Get your free Groq key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="relative flex items-center">
              <input
                id="groq-key-input"
                type={showGroq ? 'text' : 'password'}
                value={groqInput}
                onChange={(e) => setGroqInput(e.target.value)}
                placeholder="Paste your Groq key (starts with gsk_...)"
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-[#D8CEC0] bg-white text-[#1E1514] placeholder:text-[#524440] focus:outline-none focus:border-[#6E0D14]"
              />
              <button
                type="button"
                onClick={() => setShowGroq((v) => !v)}
                className="absolute right-2.5 p-1 text-[#3D312E] hover:text-[#1E1514] cursor-pointer"
                aria-label={showGroq ? 'Hide Groq key' : 'Show Groq key'}
              >
                {showGroq ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {groqInput.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setGroqInput('')}
                  className="text-[11px] font-medium text-[#3D312E] hover:text-[#6E0D14] cursor-pointer"
                >
                  Clear Groq key
                </button>
              </div>
            )}
          </div>

          {/* Backup / Alternative: Gemini Key */}
          <div className="space-y-2 rounded-lg border border-[#E5DDD0] bg-[#FAF8F4] p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="gemini-key-input" className="text-xs font-semibold text-[#1E1514]">
                Gemini API Key <span className="text-[#261C1A] font-medium">(Backup / Alternative)</span>
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6E0D14] hover:underline"
              >
                <span>Get your free Gemini key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="relative flex items-center">
              <input
                id="gemini-key-input"
                type={showGemini ? 'text' : 'password'}
                value={geminiInput}
                onChange={(e) => setGeminiInput(e.target.value)}
                placeholder="Paste your Gemini key (starts with AIza...)"
                autoComplete="off"
                spellCheck={false}
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-[#D8CEC0] bg-white text-[#1E1514] placeholder:text-[#524440] focus:outline-none focus:border-[#6E0D14]"
              />
              <button
                type="button"
                onClick={() => setShowGemini((v) => !v)}
                className="absolute right-2.5 p-1 text-[#3D312E] hover:text-[#1E1514] cursor-pointer"
                aria-label={showGemini ? 'Hide Gemini key' : 'Show Gemini key'}
              >
                {showGemini ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {geminiInput.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setGeminiInput('')}
                  className="text-[11px] font-medium text-[#3D312E] hover:text-[#6E0D14] cursor-pointer"
                >
                  Clear Gemini key
                </button>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#261C1A] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#96620C] shrink-0 mt-0.5" />
            <span>
              Your keys are stored only in this browser and never shared.
              {hasServerFallback ? ' A built-in server backup key is also available.' : ''}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#261C1A] hover:text-[#1E1514] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors cursor-pointer"
            >
              Save keys
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
