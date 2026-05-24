import { useState } from 'react';
import { Plus, Trash2, Edit2, AlertCircle } from 'lucide-react';
import { parseHM } from '../lib/helpers';

const COLOR_OPTIONS = ['amber', 'orange', 'rose', 'sky', 'indigo', 'emerald', 'purple', 'stone'];

const BLOCK_EXAMPLES = [
  'Wake up routine', 'Deep work', 'Lunch + walk', 'Workout',
  'Admin', 'Wind down', 'Reading', 'Family time',
];

function formatGap(mins) {
  if (mins <= 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function sortByStart(blocks) {
  return [...blocks].sort((a, b) => {
    const sa = parseHM(a.start) ?? 0;
    const sb = parseHM(b.start) ?? 0;
    return sa - sb;
  });
}

function BlockForm({ block, existingBlocks, onSave, onCancel }) {
  const [label, setLabel] = useState(block.label);
  const [start, setStart] = useState(block.start);
  const [end, setEnd] = useState(block.end);
  const [color, setColor] = useState(block.color || 'orange');

  const startMin = parseHM(start);
  const endMin = parseHM(end);
  const isInverted = startMin !== null && endMin !== null && endMin <= startMin;

  const overlap = (() => {
    if (startMin === null || endMin === null || isInverted) return null;
    for (const b of existingBlocks) {
      if (b.id === block.id) continue;
      const s = parseHM(b.start), e = parseHM(b.end);
      if (s === null || e === null) continue;
      if (startMin < e && endMin > s) return b;
    }
    return null;
  })();

  const save = () => {
    if (!label.trim() || !start || !end) return;
    if (isInverted) return;
    onSave({ label: label.trim(), start, end, color });
  };

  const placeholderExample = BLOCK_EXAMPLES[Math.floor(Math.random() * BLOCK_EXAMPLES.length)];

  return (
    <div className="pn-card p-4 space-y-3">
      <div>
        <label className="eyebrow block mb-1">Block name</label>
        <input
          type="text" autoFocus value={label} onChange={(e) => setLabel(e.target.value)}
          placeholder={`e.g. ${placeholderExample}`}
          className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink placeholder:text-ink-300 font-display italic text-[16px]"
        />
        <div className="text-[11px] text-ink-300 italic mt-1">
          Call it what you actually do at that time. "Morning" is fine; "Wake-up + coffee + journal" is better.
        </div>
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="eyebrow block mb-1">Start</label>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm tabular-nums font-mono" />
        </div>
        <div className="flex-1">
          <label className="eyebrow block mb-1">End</label>
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-ink text-sm tabular-nums font-mono" />
        </div>
      </div>
      {isInverted && (
        <div className="flex items-start gap-2 p-2 border border-oxblood-200 bg-oxblood-50">
          <AlertCircle className="w-3.5 h-3.5 text-oxblood-500 flex-shrink-0 mt-0.5" />
          <span className="text-[12px] text-oxblood-500 italic">End must be after start.</span>
        </div>
      )}
      {overlap && (
        <div className="flex items-start gap-2 p-2 border border-paper-400 bg-paper-200/40">
          <AlertCircle className="w-3.5 h-3.5 text-ink-500 flex-shrink-0 mt-0.5" />
          <span className="text-[12px] text-ink-500 italic">Overlaps with <strong className="not-italic font-medium text-ink">{overlap.label}</strong> ({overlap.start}–{overlap.end}).</span>
        </div>
      )}
      <div>
        <label className="eyebrow block mb-1">Color</label>
        <div className="flex gap-1.5 flex-wrap">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full bg-${c}-400 transition ${color === c ? 'ring-2 ring-offset-2 ring-ink' : 'opacity-60 hover:opacity-100'}`}
              title={c}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={save} disabled={!label.trim() || isInverted}
          className="flex-1 px-3 py-2 bg-oxblood-500 hover:bg-oxblood-600 disabled:bg-paper-400 disabled:text-ink-300 text-paper rounded-notebook font-display italic text-[14px]">
          Save
        </button>
        <button onClick={onCancel} className="px-3 py-2 text-ink-300 hover:text-ink text-sm font-display italic">Cancel</button>
      </div>
    </div>
  );
}

/**
 * Reusable editor for a list of time blocks. Used by Settings (to edit the
 * default template) and by the Do view (to edit today's override).
 *
 * Props:
 *   blocks       — the array to render/edit
 *   setBlocks    — full replace setter; gets a sorted new array
 *   onReset      — optional; if provided, a "Reset" button shows
 *   resetLabel   — label for the reset button (default "Reset to defaults")
 *   showAddInline — if true, the Add button + form render inline at the top.
 */
export default function TimeBlockEditor({ blocks, setBlocks, onReset, resetLabel = 'Reset to defaults' }) {
  const [addingBlock, setAddingBlock] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const sortedBlocks = sortByStart(blocks || []);

  const addBlock = (patch) => {
    const next = sortByStart([...(blocks || []), { id: 'b-' + Date.now().toString(36), ...patch }]);
    setBlocks(next);
  };
  const updateBlock = (id, patch) => {
    const next = sortByStart((blocks || []).map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setBlocks(next);
  };
  const removeBlock = (id) => setBlocks((blocks || []).filter((b) => b.id !== id));

  return (
    <div>
      <div className="flex items-baseline justify-end mb-3">
        {!addingBlock && (
          <button onClick={() => setAddingBlock(true)} className="font-display italic text-oxblood-500 hover:text-oxblood-600 text-[14px] flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add a block
          </button>
        )}
      </div>

      {addingBlock && (
        <div className="mb-3">
          <BlockForm
            block={{ label: '', start: '09:00', end: '12:00', color: 'orange' }}
            existingBlocks={blocks || []}
            onSave={(patch) => { addBlock(patch); setAddingBlock(false); }}
            onCancel={() => setAddingBlock(false)}
          />
        </div>
      )}

      <div>
        {sortedBlocks.map((b, i) => {
          if (editingId === b.id) {
            return (
              <BlockForm
                key={b.id}
                block={b}
                existingBlocks={blocks || []}
                onSave={(patch) => { updateBlock(b.id, patch); setEditingId(null); }}
                onCancel={() => setEditingId(null)}
              />
            );
          }
          const startMin = parseHM(b.start);
          const endMin = parseHM(b.end);
          const prev = sortedBlocks[i - 1];
          const prevEndMin = prev ? parseHM(prev.end) : null;
          const gapMins = prev && prevEndMin !== null && startMin !== null ? startMin - prevEndMin : 0;
          const overlapsPrev = gapMins < 0;
          const gapLabel = gapMins > 0 ? formatGap(gapMins) : null;
          const durationMins = startMin !== null && endMin !== null ? endMin - startMin : 0;
          const durationLabel = durationMins > 0 ? formatGap(durationMins) : null;
          const color = b.color || 'orange';

          return (
            <div key={b.id}>
              {gapLabel && (
                <div className="flex items-center gap-2 pl-3 py-1 font-mono text-[10px] text-ink-300 tracking-[.1em] uppercase tabular-nums">
                  <span className="border-t border-dashed border-paper-400 w-3" />
                  {gapLabel} gap
                </div>
              )}
              {overlapsPrev && (
                <div className="flex items-center gap-1.5 pl-3 py-1 font-display italic text-[11px] text-oxblood-500">
                  <AlertCircle className="w-3 h-3" />
                  overlaps with previous block
                </div>
              )}
              <div className="group py-3 grid grid-cols-[12px_1fr_auto] gap-3 items-center border-b border-paper-300/60">
                <div className={`w-2 h-10 rounded-full bg-${color}-400 flex-shrink-0`} />
                <div className="min-w-0">
                  <div className="font-display italic text-[16px] text-ink truncate">{b.label}</div>
                  <div className="font-mono text-[11px] text-ink-300 tabular-nums">
                    {b.start} – {b.end}
                    {durationLabel && <span className="text-ink-300/60 ml-2">· {durationLabel}</span>}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => setEditingId(b.id)} className="p-1.5 text-ink-300 hover:text-ink transition"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => { if (confirm(`Remove "${b.label}"?`)) removeBlock(b.id); }} className="p-1.5 text-ink-300 hover:text-oxblood-500 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {sortedBlocks.length === 0 && (
        <div className="text-center text-[12px] text-ink-300 italic py-4">
          No blocks. {onReset && (
            <button onClick={onReset} className="text-oxblood-500 hover:text-oxblood-600 underline">{resetLabel}</button>
          )}
        </div>
      )}

      {sortedBlocks.length > 0 && onReset && (
        <div className="mt-4 pt-3 flex justify-end text-[12px]">
          <button onClick={onReset} className="text-ink-300 hover:text-ink font-display italic">{resetLabel}</button>
        </div>
      )}
    </div>
  );
}
