import { useState } from 'react';
import { Hash, X } from 'lucide-react';
import { LABEL_STYLES, getLabelColor, cleanLabel } from '../lib/labels';

// Reusable inline chip-tag input. Used by NoteDetail and BookEditor.
// Caller provides labels + onAdd/onRemove. Suggestions auto-filter as you type.
//
// Props:
//   labels      string[]                  — current labels
//   allLabels   string[]                  — pool of suggestions (de-duped)
//   onAdd       (label: string) => void   — fires after cleanLabel sanitization
//   onRemove    (label: string) => void
//   placeholder string?
export default function LabelChipsInput({ labels = [], allLabels = [], onAdd, onRemove, placeholder = 'add labels…' }) {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const cleaned = cleanLabel(input);
  const suggestions = input
    ? allLabels.filter((l) => l.toLowerCase().includes(input.toLowerCase()) && !labels.includes(l)).slice(0, 8)
    : allLabels.filter((l) => !labels.includes(l)).slice(0, 8);
  const canCreate = cleaned && !labels.includes(cleaned) && !allLabels.find((l) => l === cleaned);

  const submitLabel = (raw) => {
    const clean = cleanLabel(raw);
    if (!clean) return;
    setInput('');
    onAdd?.(clean);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      if (input.trim()) { e.preventDefault(); submitLabel(input); }
    } else if (e.key === 'Backspace' && !input && labels.length > 0) {
      onRemove?.(labels[labels.length - 1]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
        <Hash className="w-3 h-3 text-ink-300 flex-shrink-0" />
        {labels.map((l) => {
          const color = getLabelColor(l);
          return (
            <span key={l} className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}>
              #{l}
              <button onClick={() => onRemove?.(l)} className="opacity-60 hover:opacity-100"><X className="w-2.5 h-2.5" /></button>
            </span>
          );
        })}
        <input
          type="text" value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={labels.length === 0 ? placeholder : 'add…'}
          className="flex-1 min-w-[100px] bg-transparent outline-none text-ink placeholder:text-ink-300 text-[11px] italic py-1"
        />
      </div>
      {showSuggestions && (suggestions.length > 0 || canCreate) && (
        <div className="absolute top-full left-0 right-0 mt-1 pn-card p-2 z-10 max-h-56 overflow-y-auto">
          {suggestions.length > 0 && (
            <>
              <div className="eyebrow mb-1">
                {input ? 'matching' : 'existing labels'}
              </div>
              <div className="flex flex-wrap gap-1 px-1">
                {suggestions.map((l) => {
                  const color = getLabelColor(l);
                  return (
                    <button
                      key={l}
                      onMouseDown={(e) => { e.preventDefault(); submitLabel(l); }}
                      className={`text-[11px] px-2 py-0.5 rounded-full font-display italic ${LABEL_STYLES[color].chip}`}
                    >
                      #{l}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {canCreate && (
            <button
              onMouseDown={(e) => { e.preventDefault(); submitLabel(input); }}
              className="mt-2 w-full text-left px-2 py-1 text-[12px] text-oxblood-500 hover:bg-oxblood-50 rounded font-display italic"
            >
              + create <span className="font-medium">#{cleaned}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
