import { useEffect, useRef, useState } from 'react';
import { Music, Play, Pause, SkipForward, Search, Volume2, VolumeX } from 'lucide-react';

const AUDIUS_APP_NAME = 'ADHD-OS';

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const [host, setHost] = useState(null);
  const [query, setQuery] = useState('lofi focus');
  const [tracks, setTracks] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [volume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch('https://api.audius.co')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d?.data?.length) {
          setHost(d.data[Math.floor(Math.random() * d.data.length)]);
        }
      })
      .catch(() => { if (!cancelled) setError('Could not reach Audius'); });
    return () => { cancelled = true; };
  }, []);

  const runSearch = async (q) => {
    if (!host || !q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`${host}/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=${AUDIUS_APP_NAME}`);
      const d = await r.json();
      setTracks(d?.data || []);
      setSearched(true);
    } catch {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (host && !searched) runSearch(query); }, [host]); // eslint-disable-line
  useEffect(() => {
    if (audioRef.current) { audioRef.current.volume = volume; audioRef.current.muted = muted; }
  }, [volume, muted]);

  const playIdx = (idx) => {
    if (!host || idx < 0 || idx >= tracks.length) return;
    const t = tracks[idx];
    const url = `${host}/v1/tracks/${t.id}/stream?app_name=${AUDIUS_APP_NAME}`;
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play().catch((e) => setError('Playback blocked: ' + e.message));
      setCurrentIdx(idx);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (currentIdx < 0 && tracks.length > 0) { playIdx(0); return; }
    if (audioRef.current.paused) audioRef.current.play();
    else audioRef.current.pause();
  };

  const next = () => {
    if (tracks.length === 0) return;
    playIdx((currentIdx + 1) % tracks.length);
  };

  const current = currentIdx >= 0 ? tracks[currentIdx] : null;
  const presets = ['lofi focus', 'ambient', 'chill', 'piano', 'deep focus'];

  return (
    <div className="pn-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display italic text-[20px] text-ink flex items-center gap-2">
          <Music className="w-3.5 h-3.5 text-oxblood-500" /> Music
        </h2>
        <button onClick={() => setMuted((m) => !m)} className="text-ink-300 hover:text-ink transition">
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      <audio
        ref={audioRef}
        onEnded={next}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onError={() => setError('Track failed to load')}
      />

      {current && (
        <div className="mb-3 p-3 border border-paper-400 rounded-notebook bg-paper-100/40 flex items-center gap-3">
          {current.artwork?.['150x150'] ? (
            <img src={current.artwork['150x150']} className="w-12 h-12 rounded-notebook flex-shrink-0" alt="" />
          ) : (
            <div className="w-12 h-12 rounded-notebook bg-paper-300 flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="font-display italic text-[15px] text-ink truncate">{current.title}</div>
            <div className="text-[12px] text-ink-500 truncate">{current.user?.name}</div>
          </div>
          <button onClick={togglePlay} className="w-9 h-9 rounded-full bg-oxblood-500 hover:bg-oxblood-600 text-paper flex items-center justify-center transition flex-shrink-0">
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button onClick={next} className="w-9 h-9 rounded-full border border-paper-400 hover:border-ink text-ink flex items-center justify-center transition flex-shrink-0">
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex gap-2 mb-3">
        <input
          type="text" value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') runSearch(query); }}
          placeholder="search Audius…"
          className="flex-1 px-3 py-2 bg-transparent border border-paper-400 rounded-notebook outline-none text-[13px] text-ink placeholder:text-ink-300 placeholder:italic focus:border-ink"
        />
        <button onClick={() => runSearch(query)} className="px-3 py-2 border border-paper-400 hover:border-ink text-ink rounded-notebook text-sm flex items-center">
          <Search className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex gap-1.5 mb-3 flex-wrap">
        {presets.map((p) => (
          <button
            key={p} onClick={() => { setQuery(p); runSearch(p); }}
            className="px-2.5 py-0.5 border border-paper-400 hover:border-ink text-ink-500 hover:text-ink text-[11px] font-display italic transition rounded-full"
          >
            {p}
          </button>
        ))}
      </div>

      {error && <div className="text-[11px] text-oxblood-500 italic mb-2">{error}</div>}
      {loading && <div className="text-[12px] text-ink-300 italic text-center py-2">loading…</div>}

      {!loading && tracks.length > 0 && (
        <div className="space-y-0.5 max-h-64 overflow-y-auto">
          {tracks.slice(0, 25).map((t, i) => (
            <button
              key={t.id} onClick={() => playIdx(i)}
              className={`w-full text-left p-2 flex items-center gap-2 transition rounded-notebook ${currentIdx === i ? 'bg-oxblood-50' : 'hover:bg-paper-100/60'}`}
            >
              {t.artwork?.['150x150'] ? (
                <img src={t.artwork['150x150']} className="w-7 h-7 rounded-notebook flex-shrink-0" alt="" />
              ) : (
                <div className="w-7 h-7 rounded-notebook bg-paper-300 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[12px] font-medium text-ink truncate">{t.title}</div>
                <div className="text-[11px] text-ink-500 truncate">{t.user?.name}</div>
              </div>
              {currentIdx === i && playing && (
                <div className="font-mono text-[9px] uppercase tracking-[.15em] text-oxblood-500">playing</div>
              )}
            </button>
          ))}
        </div>
      )}

      {!loading && searched && tracks.length === 0 && (
        <div className="text-[12px] text-ink-300 italic text-center py-2">no tracks found</div>
      )}
    </div>
  );
}
