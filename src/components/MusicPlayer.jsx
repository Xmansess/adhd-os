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
      .catch(() => {
        if (!cancelled) setError('Could not reach Audius');
      });
    return () => {
      cancelled = true;
    };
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

  useEffect(() => {
    if (host && !searched) runSearch(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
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
    if (currentIdx < 0 && tracks.length > 0) {
      playIdx(0);
      return;
    }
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
    <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500 flex items-center gap-2">
          <Music className="w-4 h-4" /> Music
        </h2>
        <button onClick={() => setMuted((m) => !m)} className="text-stone-400 hover:text-stone-600 transition">
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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
        <div className="mb-3 p-3 bg-orange-50 rounded-xl flex items-center gap-3">
          {current.artwork?.['150x150'] ? (
            <img src={current.artwork['150x150']} className="w-12 h-12 rounded-lg flex-shrink-0" alt="" />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-stone-200 flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-stone-800 truncate">{current.title}</div>
            <div className="text-xs text-stone-500 truncate">{current.user?.name}</div>
          </div>
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center transition flex-shrink-0"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button onClick={next} className="w-10 h-10 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition flex-shrink-0">
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') runSearch(query);
          }}
          placeholder="Search Audius…"
          className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:border-orange-400"
        />
        <button
          onClick={() => runSearch(query)}
          className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-sm font-medium transition flex items-center gap-1"
        >
          <Search className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex gap-1.5 mb-3 flex-wrap">
        {presets.map((p) => (
          <button
            key={p}
            onClick={() => {
              setQuery(p);
              runSearch(p);
            }}
            className="px-2.5 py-1 bg-stone-50 hover:bg-stone-100 text-stone-600 rounded-full text-xs transition"
          >
            {p}
          </button>
        ))}
      </div>

      {error && <div className="text-xs text-red-500 mb-2">{error}</div>}
      {loading && <div className="text-sm text-stone-400 text-center py-2">Loading…</div>}

      {!loading && tracks.length > 0 && (
        <div className="space-y-1 max-h-64 overflow-y-auto">
          {tracks.slice(0, 25).map((t, i) => (
            <button
              key={t.id}
              onClick={() => playIdx(i)}
              className={`w-full text-left p-2 rounded-lg flex items-center gap-2 transition ${currentIdx === i ? 'bg-orange-50' : 'hover:bg-stone-50'}`}
            >
              {t.artwork?.['150x150'] ? (
                <img src={t.artwork['150x150']} className="w-8 h-8 rounded flex-shrink-0" alt="" />
              ) : (
                <div className="w-8 h-8 rounded bg-stone-200 flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-stone-800 truncate">{t.title}</div>
                <div className="text-xs text-stone-500 truncate">{t.user?.name}</div>
              </div>
              {currentIdx === i && playing && (
                <div className="text-[10px] uppercase tracking-wider text-orange-600 font-semibold flex-shrink-0">playing</div>
              )}
            </button>
          ))}
        </div>
      )}

      {!loading && searched && tracks.length === 0 && (
        <div className="text-sm text-stone-400 text-center py-2">No tracks found</div>
      )}
    </div>
  );
}
