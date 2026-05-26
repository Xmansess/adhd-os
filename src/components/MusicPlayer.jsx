import { useEffect, useRef, useState } from 'react';
import { Music, Play, Pause, SkipForward, Search, Volume2, VolumeX, ChevronUp, ChevronDown, X } from 'lucide-react';

const AUDIUS_APP_NAME = 'ADHD-OS';

// Lifted to App level so audio stays mounted across tab switches.
// Default state: hidden until the user opens it from the sidebar music icon.
// When something is playing, the mini-bar pops in fixed bottom-right.
// Click the bar to expand into a full search/playlist panel.
export default function MusicPlayer({ playlists, addPlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist }) {
  const audioRef = useRef(null);
  const [open, setOpen] = useState(false);          // expanded panel visible?
  const [host, setHost] = useState(null);
  const [query, setQuery] = useState('lofi focus');
  const [tracks, setTracks] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(-1);
  const [currentSource, setCurrentSource] = useState('search'); // 'search' | playlistId
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(null);
  const [view, setView] = useState('search'); // 'search' | 'playlists'
  const [activePlaylistId, setActivePlaylistId] = useState(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);

  // Discover Audius host once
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

  // The currently-playing queue (either search results or a playlist's tracks)
  const activePlaylist = activePlaylistId ? playlists.find((p) => p.id === activePlaylistId) : null;
  const queue = currentSource === 'search' ? tracks : (activePlaylist?.tracks || []);
  const current = currentIdx >= 0 && currentIdx < queue.length ? queue[currentIdx] : null;

  const playTrackFromSource = (source, idx) => {
    const list = source === 'search' ? tracks : (playlists.find((p) => p.id === source)?.tracks || []);
    if (idx < 0 || idx >= list.length) return;
    const t = list[idx];
    const url = `${host}/v1/tracks/${t.id}/stream?app_name=${AUDIUS_APP_NAME}`;
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.play().catch((e) => setError('Playback blocked: ' + e.message));
      setCurrentSource(source);
      setCurrentIdx(idx);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (currentIdx < 0 && queue.length > 0) { playTrackFromSource(currentSource, 0); return; }
    if (audioRef.current.paused) audioRef.current.play();
    else audioRef.current.pause();
  };

  const next = () => {
    if (queue.length === 0) return;
    playTrackFromSource(currentSource, (currentIdx + 1) % queue.length);
  };

  const handleAddPlaylist = () => {
    const name = newPlaylistName.trim();
    if (!name) return;
    addPlaylist(name);
    setNewPlaylistName('');
    setShowNewPlaylist(false);
  };

  const presets = ['lofi focus', 'ambient', 'chill', 'piano', 'deep focus'];

  // Compact bar (always visible when current track exists OR panel is open)
  const showBar = current || open;
  if (!showBar) {
    // Pure floating toggle when nothing is playing
    return (
      <>
        <audio
          ref={audioRef}
          onEnded={next}
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
          onError={() => setError('Track failed to load')}
        />
        <button
          onClick={() => setOpen(true)}
          title="Open music"
          className="fixed bottom-20 md:bottom-4 right-4 w-10 h-10 rounded-full pn-card flex items-center justify-center text-ink hover:text-oxblood-500 transition shadow-sm z-30"
        >
          <Music className="w-4 h-4" />
        </button>
      </>
    );
  }

  return (
    <>
      <audio
        ref={audioRef}
        onEnded={next}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onError={() => setError('Track failed to load')}
      />

      {/* Mini bar — always visible bottom-right when there's a current track or panel is open.
          On mobile, sits above the bottom nav and stretches to a comfortable width. */}
      <div className="fixed bottom-20 md:bottom-4 right-4 left-4 md:left-auto md:w-[340px] max-h-[70vh] md:max-h-[80vh] pn-card shadow-sm z-30 flex flex-col overflow-hidden" style={{ background: 'rgba(255, 250, 240, 0.97)', backdropFilter: 'blur(8px)' }}>
        {/* Now-playing strip (always visible if current) */}
        {current && (
          <div className="p-3 flex items-center gap-2.5 border-b border-paper-300/60">
            {current.artwork?.['150x150'] ? (
              <img src={current.artwork['150x150']} className="w-9 h-9 rounded-notebook flex-shrink-0" alt="" />
            ) : (
              <div className="w-9 h-9 rounded-notebook bg-paper-300 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-display italic text-[13px] text-ink truncate leading-tight">{current.title}</div>
              <div className="text-[10px] text-ink-500 truncate">{current.user?.name}</div>
            </div>
            <button onClick={togglePlay} className="w-7 h-7 rounded-full bg-oxblood-500 hover:bg-oxblood-600 text-paper flex items-center justify-center transition flex-shrink-0">
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
            </button>
            <button onClick={next} className="w-7 h-7 rounded-full border border-paper-400 hover:border-ink text-ink flex items-center justify-center transition flex-shrink-0">
              <SkipForward className="w-3 h-3" />
            </button>
            <button onClick={() => setOpen(!open)} className="w-7 h-7 text-ink-300 hover:text-ink flex items-center justify-center transition flex-shrink-0">
              {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        )}

        {/* When there's no current track but panel was opened, show a header with title */}
        {!current && open && (
          <div className="p-3 flex items-center gap-2 border-b border-paper-300/60">
            <Music className="w-3.5 h-3.5 text-oxblood-500" />
            <span className="font-display italic text-[14px] text-ink flex-1">Music</span>
            <button onClick={() => setOpen(false)} className="text-ink-300 hover:text-ink">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Expanded panel */}
        {open && (
          <div className="overflow-y-auto p-3 space-y-3 flex-1">
            {/* View tabs */}
            <div className="flex gap-1 border-b border-paper-300/60">
              <button
                onClick={() => { setView('search'); setActivePlaylistId(null); }}
                className={`px-2 pb-1.5 font-display italic text-[12px] border-b-2 transition ${view === 'search' ? 'border-oxblood-500 text-ink' : 'border-transparent text-ink-500 hover:text-ink'}`}
              >
                search
              </button>
              <button
                onClick={() => setView('playlists')}
                className={`px-2 pb-1.5 font-display italic text-[12px] border-b-2 transition ${view === 'playlists' ? 'border-oxblood-500 text-ink' : 'border-transparent text-ink-500 hover:text-ink'}`}
              >
                playlists <span className="text-ink-300">({playlists.length})</span>
              </button>
              <div className="ml-auto flex items-center gap-1.5 pb-1.5">
                <input
                  type="range" min="0" max="1" step="0.05" value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-16 h-1 accent-oxblood-500"
                />
                <button onClick={() => setMuted((m) => !m)} className="text-ink-300 hover:text-ink transition">
                  {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                </button>
              </div>
            </div>

            {/* Search view */}
            {view === 'search' && (
              <>
                <div className="flex gap-1.5">
                  <input
                    type="text" value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') runSearch(query); }}
                    placeholder="search Audius…"
                    className="flex-1 px-2 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-[12px] text-ink placeholder:text-ink-300 placeholder:italic focus:border-ink"
                  />
                  <button onClick={() => runSearch(query)} className="px-2 py-1.5 border border-paper-400 hover:border-ink text-ink rounded-notebook text-xs">
                    <Search className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {presets.map((p) => (
                    <button
                      key={p}
                      onClick={() => { setQuery(p); runSearch(p); }}
                      className="px-2 py-0.5 border border-paper-400 hover:border-ink text-ink-500 hover:text-ink text-[10px] font-display italic transition rounded-full"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                {error && <div className="text-[10px] text-oxblood-500 italic">{error}</div>}
                {loading && <div className="text-[11px] text-ink-300 italic text-center py-1">loading…</div>}

                {!loading && tracks.length > 0 && (
                  <div className="space-y-0.5 max-h-64 overflow-y-auto">
                    {tracks.slice(0, 25).map((t, i) => (
                      <TrackRow
                        key={t.id}
                        track={t}
                        active={currentSource === 'search' && currentIdx === i && playing}
                        onPlay={() => playTrackFromSource('search', i)}
                        playlists={playlists}
                        onAddToPlaylist={(playlistId) => addToPlaylist(playlistId, t)}
                      />
                    ))}
                  </div>
                )}

                {!loading && searched && tracks.length === 0 && (
                  <div className="text-[11px] text-ink-300 italic text-center py-1">no tracks found</div>
                )}

                {/* About no big hits like John Lennon */}
                <details className="text-[10px] text-ink-300 italic mt-2">
                  <summary className="cursor-pointer hover:text-ink-500 not-italic">why aren't famous songs (like "Imagine") here?</summary>
                  <p className="mt-1.5 leading-relaxed font-body">
                    Audius is decentralized — it hosts what artists upload directly, plus indie and electronic catalogs. Major-label tracks
                    (Lennon, Beatles, Taylor Swift, Drake, etc.) aren't licensed to Audius because the rights live with Sony, Universal, and Warner.
                    You'll find covers and remixes of "Imagine" but not the original studio recording. The real one would need a Spotify or Apple Music
                    integration — both require OAuth + a paid SDK tier.
                  </p>
                </details>
              </>
            )}

            {/* Playlists view */}
            {view === 'playlists' && (
              <div className="space-y-2">
                {!activePlaylistId ? (
                  <>
                    {!showNewPlaylist ? (
                      <button
                        onClick={() => setShowNewPlaylist(true)}
                        className="w-full px-3 py-2 border border-dashed border-paper-400 hover:border-oxblood-500 text-ink-500 hover:text-oxblood-500 rounded-notebook font-display italic text-[12px] transition"
                      >
                        + new playlist
                      </button>
                    ) : (
                      <div className="flex gap-1.5">
                        <input
                          type="text" autoFocus value={newPlaylistName}
                          onChange={(e) => setNewPlaylistName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') handleAddPlaylist(); }}
                          placeholder="playlist name (e.g. deep work)"
                          className="flex-1 px-2 py-1.5 bg-transparent border border-paper-400 rounded-notebook outline-none text-[12px] text-ink placeholder:text-ink-300"
                        />
                        <button onClick={handleAddPlaylist} className="px-2 py-1.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook text-[12px] font-display italic">add</button>
                        <button onClick={() => { setShowNewPlaylist(false); setNewPlaylistName(''); }} className="px-2 py-1.5 text-ink-300 hover:text-ink text-[12px] font-display italic">cancel</button>
                      </div>
                    )}

                    {playlists.length === 0 ? (
                      <p className="text-[11px] text-ink-300 italic text-center py-2">
                        no playlists yet. create one and add tracks from search.
                      </p>
                    ) : (
                      <div className="space-y-0.5">
                        {playlists.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => setActivePlaylistId(p.id)}
                            className="w-full py-2 px-2 text-left flex items-center gap-2 border-b border-paper-300/60 group transition"
                          >
                            <Music className="w-3 h-3 text-oxblood-400 flex-shrink-0" />
                            <span className="flex-1 font-display italic text-[13px] text-ink truncate">{p.name}</span>
                            <span className="font-mono text-[10px] text-ink-300 tabular-nums">{p.tracks.length}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <button onClick={() => setActivePlaylistId(null)} className="text-ink-500 hover:text-ink font-display italic text-[12px]">← back</button>
                      <span className="font-display italic text-[14px] text-ink flex-1 truncate">{activePlaylist?.name}</span>
                      <button
                        onClick={() => {
                          if (confirm(`Delete playlist "${activePlaylist.name}"?`)) {
                            deletePlaylist(activePlaylistId);
                            setActivePlaylistId(null);
                          }
                        }}
                        className="text-ink-300 hover:text-oxblood-500"
                        title="Delete playlist"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {activePlaylist?.tracks?.length === 0 ? (
                      <p className="text-[11px] text-ink-300 italic text-center py-2">
                        empty. add tracks from the search tab via the + button.
                      </p>
                    ) : (
                      <>
                        <button
                          onClick={() => playTrackFromSource(activePlaylistId, 0)}
                          className="w-full px-3 py-1.5 bg-oxblood-500 hover:bg-oxblood-600 text-paper rounded-notebook font-display italic text-[12px] flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3 h-3" /> play all
                        </button>
                        <div className="space-y-0.5 max-h-64 overflow-y-auto">
                          {(activePlaylist?.tracks || []).map((t, i) => (
                            <TrackRow
                              key={`${t.id}-${i}`}
                              track={t}
                              active={currentSource === activePlaylistId && currentIdx === i && playing}
                              onPlay={() => playTrackFromSource(activePlaylistId, i)}
                              onRemove={() => removeFromPlaylist(activePlaylistId, t.id)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function TrackRow({ track, active, onPlay, playlists, onAddToPlaylist, onRemove }) {
  const [showPlaylists, setShowPlaylists] = useState(false);
  return (
    <div className="group w-full flex items-center gap-2 px-1.5 py-1 rounded-notebook hover:bg-paper-100/60 relative">
      <button onClick={onPlay} className="flex-1 flex items-center gap-2 text-left min-w-0">
        {track.artwork?.['150x150'] ? (
          <img src={track.artwork['150x150']} className="w-6 h-6 rounded-notebook flex-shrink-0" alt="" />
        ) : (
          <div className="w-6 h-6 rounded-notebook bg-paper-300 flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-medium text-ink truncate">{track.title}</div>
          <div className="text-[10px] text-ink-500 truncate">{track.user?.name}</div>
        </div>
        {active && (
          <span className="font-mono text-[8px] uppercase tracking-[.15em] text-oxblood-500">playing</span>
        )}
      </button>
      {onAddToPlaylist && playlists && (
        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); setShowPlaylists(!showPlaylists); }}
            className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition text-base leading-none px-1"
            title="Add to playlist"
          >
            +
          </button>
          {showPlaylists && playlists.length > 0 && (
            <div className="absolute right-0 top-full mt-1 pn-card p-1 z-10 min-w-[140px] max-h-48 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              {playlists.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { onAddToPlaylist(p.id); setShowPlaylists(false); }}
                  className="w-full text-left px-2 py-1 text-[11px] font-display italic text-ink hover:bg-paper-200/40 rounded-notebook truncate"
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
          {showPlaylists && playlists.length === 0 && (
            <div className="absolute right-0 top-full mt-1 pn-card p-2 z-10 min-w-[140px] text-[11px] text-ink-500 italic">
              create a playlist first
            </div>
          )}
        </div>
      )}
      {onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-oxblood-500 transition"
          title="Remove from playlist"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
