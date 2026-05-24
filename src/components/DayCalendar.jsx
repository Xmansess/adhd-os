import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { parseHM } from '../lib/helpers';
import { sortByStart } from './TimeBlockEditor';

// Visual day grid where time blocks can be moved + resized with the mouse.
// Backed by the same `blocks` array the list editor uses, so changes survive
// either view.
//
// Tuning:
//   HOUR_PX    pixels per hour on the grid (60 = 1 minute per pixel)
//   SNAP_MIN   drag operations snap to this minute granularity
//   START_HR   first hour rendered on the grid
//   END_HR     last hour rendered (exclusive); 24 = up to midnight
const HOUR_PX = 60;
const SNAP_MIN = 15;
const START_HR = 5;
const END_HR = 24;
const EDGE_PX = 6;
const MIN_BLOCK_MIN = 15;

const windowStartMin = START_HR * 60;
const windowEndMin = END_HR * 60;
const totalMin = windowEndMin - windowStartMin;
const totalPx = (totalMin / 60) * HOUR_PX;

function fmtHM(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function fmtLabel(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return m === 0 ? `${h12}${ampm}` : `${h12}:${String(m).padStart(2, '0')}${ampm}`;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function snap(min) {
  return Math.round(min / SNAP_MIN) * SNAP_MIN;
}

export default function DayCalendar({ blocks, setBlocks }) {
  // Drag state lives in a ref so listener callbacks don't restart per render.
  const dragRef = useRef(null); // { id, mode, startMinAtMouse, origStart, origEnd, blockMin }
  const containerRef = useRef(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [draftPreview, setDraftPreview] = useState(null); // { id, start, end } during a drag

  const sorted = useMemo(() => sortByStart(blocks || []), [blocks]);

  // Convert mouse Y inside container to minutes-since-midnight.
  const yToMin = (clientY) => {
    if (!containerRef.current) return windowStartMin;
    const rect = containerRef.current.getBoundingClientRect();
    const y = clamp(clientY - rect.top, 0, totalPx);
    return windowStartMin + (y / HOUR_PX) * 60;
  };

  const beginDrag = (e, block, mode) => {
    e.preventDefault();
    e.stopPropagation();
    const startMinAtMouse = yToMin(e.clientY);
    dragRef.current = {
      id: block.id,
      mode, // 'move' | 'top' | 'bottom'
      startMinAtMouse,
      origStart: parseHM(block.start) ?? 0,
      origEnd: parseHM(block.end) ?? 0,
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      const nowMin = yToMin(e.clientY);
      const delta = nowMin - drag.startMinAtMouse;
      let nextStart = drag.origStart;
      let nextEnd = drag.origEnd;
      if (drag.mode === 'move') {
        const dur = drag.origEnd - drag.origStart;
        nextStart = snap(drag.origStart + delta);
        nextStart = clamp(nextStart, windowStartMin, windowEndMin - dur);
        nextEnd = nextStart + dur;
      } else if (drag.mode === 'top') {
        nextStart = snap(drag.origStart + delta);
        nextStart = clamp(nextStart, windowStartMin, drag.origEnd - MIN_BLOCK_MIN);
      } else if (drag.mode === 'bottom') {
        nextEnd = snap(drag.origEnd + delta);
        nextEnd = clamp(nextEnd, drag.origStart + MIN_BLOCK_MIN, windowEndMin);
      }
      setDraftPreview({ id: drag.id, start: nextStart, end: nextEnd });
    };
    const onUp = () => {
      const drag = dragRef.current;
      const preview = draftPreview;
      dragRef.current = null;
      if (!drag || !preview || preview.id !== drag.id) {
        setDraftPreview(null);
        return;
      }
      // Commit
      setBlocks((blocks || []).map((b) =>
        b.id === drag.id ? { ...b, start: fmtHM(preview.start), end: fmtHM(preview.end) } : b
      ));
      setDraftPreview(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draftPreview, blocks, setBlocks]);

  const addBlockAt = (clientY) => {
    const m = snap(yToMin(clientY));
    const start = clamp(m, windowStartMin, windowEndMin - 30);
    const end = clamp(start + 60, start + MIN_BLOCK_MIN, windowEndMin);
    setBlocks([
      ...(blocks || []),
      { id: 'b-' + Date.now().toString(36), label: 'New block', start: fmtHM(start), end: fmtHM(end), color: 'orange' },
    ]);
  };

  const removeBlock = (id) => {
    setBlocks((blocks || []).filter((b) => b.id !== id));
  };

  const renameBlock = (id, label) => {
    setBlocks((blocks || []).map((b) => (b.id === id ? { ...b, label } : b)));
  };

  // Render hour labels every HOUR_PX
  const hourMarks = [];
  for (let h = START_HR; h <= END_HR; h++) {
    hourMarks.push(h);
  }

  return (
    <div className="select-none">
      <div className="text-[11px] italic text-ink-300 mb-2">
        Drag a block to move it · drag the top or bottom edge to resize · double-click empty space to add a new block · snaps to {SNAP_MIN}m
      </div>
      <div
        ref={containerRef}
        onDoubleClick={(e) => {
          // Only fire on the grid background, not on existing block cards.
          if (e.target === e.currentTarget || e.target.dataset.gridbg === '1') {
            addBlockAt(e.clientY);
          }
        }}
        className="relative bg-paper-50 border border-paper-400 rounded-notebook overflow-hidden"
        style={{ height: totalPx + 'px' }}
        data-gridbg="1"
      >
        {/* Hour gridlines + labels */}
        {hourMarks.map((h) => {
          const y = ((h * 60) - windowStartMin) / 60 * HOUR_PX;
          return (
            <div key={h}
              data-gridbg="1"
              style={{ position: 'absolute', top: y + 'px', left: 0, right: 0, height: '1px' }}
              className="border-t border-paper-300/60 pointer-events-none"
            >
              <span className="absolute left-1 -top-2 font-mono text-[10px] text-ink-300 bg-paper-50 px-1 tabular-nums">
                {fmtLabel(h * 60)}
              </span>
            </div>
          );
        })}
        {/* Half-hour faint marks */}
        {hourMarks.slice(0, -1).map((h) => {
          const y = ((h * 60 + 30) - windowStartMin) / 60 * HOUR_PX;
          return (
            <div key={`half-${h}`}
              data-gridbg="1"
              style={{ position: 'absolute', top: y + 'px', left: 0, right: 0, height: '1px' }}
              className="border-t border-dashed border-paper-300/40 pointer-events-none"
            />
          );
        })}

        {/* Blocks */}
        {sorted.map((b) => {
          const previewing = draftPreview && draftPreview.id === b.id;
          const startMin = previewing ? draftPreview.start : (parseHM(b.start) ?? 0);
          const endMin = previewing ? draftPreview.end : (parseHM(b.end) ?? 0);
          if (endMin <= windowStartMin || startMin >= windowEndMin) return null;
          const top = clamp(((startMin - windowStartMin) / 60) * HOUR_PX, 0, totalPx);
          const height = Math.max(20, ((endMin - startMin) / 60) * HOUR_PX);
          const color = b.color || 'orange';

          return (
            <div
              key={b.id}
              onMouseDown={(e) => {
                // Only initiate drag from non-edge body click. Edge handles have
                // their own listeners that stop propagation.
                beginDrag(e, b, 'move');
              }}
              onMouseEnter={() => setHoveredId(b.id)}
              onMouseLeave={() => setHoveredId(null)}
              style={{
                position: 'absolute',
                top: top + 'px',
                left: '56px',
                right: '12px',
                height: height + 'px',
                cursor: 'grab',
                userSelect: 'none',
              }}
              className={`bg-${color}-100 border border-${color}-300 rounded-notebook px-2 py-1 transition-shadow hover:shadow-sm group relative`}
            >
              {/* Top resize handle */}
              <div
                onMouseDown={(e) => beginDrag(e, b, 'top')}
                className="absolute top-0 left-0 right-0 h-1.5 cursor-ns-resize hover:bg-oxblood-400/40 transition"
                title="Drag to change start"
              />
              {/* Bottom resize handle */}
              <div
                onMouseDown={(e) => beginDrag(e, b, 'bottom')}
                className="absolute bottom-0 left-0 right-0 h-1.5 cursor-ns-resize hover:bg-oxblood-400/40 transition"
                title="Drag to change end"
              />
              <input
                type="text"
                value={b.label}
                onChange={(e) => renameBlock(b.id, e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className={`bg-transparent outline-none text-ink font-display italic text-[14px] w-full ${height < 36 ? 'leading-none' : ''}`}
              />
              {height >= 36 && (
                <div className="font-mono text-[10px] text-ink-500 tabular-nums leading-none mt-0.5">
                  {fmtHM(startMin)} – {fmtHM(endMin)}
                </div>
              )}
              {hoveredId === b.id && (
                <button
                  onMouseDown={(e) => { e.stopPropagation(); }}
                  onClick={(e) => { e.stopPropagation(); if (confirm(`Remove "${b.label}"?`)) removeBlock(b.id); }}
                  className="absolute top-1 right-1 p-0.5 text-ink-300 hover:text-oxblood-500 transition"
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* Quick "add" button floats at the top, in case the user can't find empty space */}
        <button
          onClick={() => {
            // Add a 1-hour block somewhere reasonable: noon or right after the
            // last block, whichever is later.
            const lastEnd = sorted.reduce((m, b) => Math.max(m, parseHM(b.end) ?? 0), windowStartMin);
            const start = clamp(Math.max(lastEnd, 12 * 60), windowStartMin, windowEndMin - 60);
            const end = start + 60;
            setBlocks([
              ...(blocks || []),
              { id: 'b-' + Date.now().toString(36), label: 'New block', start: fmtHM(start), end: fmtHM(end), color: 'orange' },
            ]);
          }}
          className="absolute top-2 right-2 z-10 px-2 py-1 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[12px] flex items-center gap-1"
        >
          <Plus className="w-3 h-3" /> add block
        </button>
      </div>
    </div>
  );
}
