import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const SILENT_AUDIO =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

const TRACKS = [
  {
    id: "track-1",
    title: "Midnight Dreams",
    artist: "Alex Morgan",
    duration: 180,
    src: SILENT_AUDIO,
    playlistId: "chill",
    transcript: [
      { time: 0, text: "The night begins to fall." },
      { time: 30, text: "Stars are shining above us." },
      { time: 65, text: "We follow the rhythm of dreams." },
      { time: 110, text: "Everything feels possible tonight." },
      { time: 150, text: "Let the moment carry on." },
    ],
  },
  {
    id: "track-2",
    title: "Ocean Waves",
    artist: "Sarah Williams",
    duration: 210,
    src: SILENT_AUDIO,
    playlistId: "chill",
    transcript: [
      { time: 0, text: "Listen to the ocean." },
      { time: 40, text: "Waves are moving slowly." },
      { time: 90, text: "The water meets the shore." },
      { time: 150, text: "Feel the peaceful sound." },
    ],
  },
  {
    id: "track-3",
    title: "Electric Horizon",
    artist: "The Signals",
    duration: 195,
    src: SILENT_AUDIO,
    playlistId: "energy",
    transcript: [
      { time: 0, text: "We are ready to begin." },
      { time: 45, text: "Moving faster through the night." },
      { time: 100, text: "Nothing can stop the momentum." },
      { time: 155, text: "Reach for the horizon." },
    ],
  },
  {
    id: "track-4",
    title: "Golden Hour",
    artist: "Mia Carter",
    duration: 240,
    src: SILENT_AUDIO,
    playlistId: "energy",
    transcript: [
      { time: 0, text: "The sun is getting closer." },
      { time: 60, text: "Colors fill the open sky." },
      { time: 120, text: "We are chasing golden hours." },
      { time: 190, text: "Stay here a little longer." },
    ],
  },
];

const PLAYLISTS = [
  { id: "chill", name: "Chill Collection" },
  { id: "energy", name: "Energy Mix" },
];

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const INITIAL_QUEUE = TRACKS.map((track) => track.id);

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export function App() {
  const audioRef = useRef(null);
  const autoplayRef = useRef(false);
  const recoveryPositionRef = useRef(0);
  const recoveryPendingRef = useRef(false);

  const [playlistId, setPlaylistId] = useState("chill");
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [currentTrackId, setCurrentTrackId] = useState("track-1");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcriptVisible, setTranscriptVisible] = useState(true);

  const currentTrack = useMemo(
    () => TRACKS.find((track) => track.id === currentTrackId) || null,
    [currentTrackId],
  );

  const playlistTracks = useMemo(
    () => TRACKS.filter((track) => track.playlistId === playlistId),
    [playlistId],
  );

  const activeTranscriptIndex = useMemo(() => {
    if (!currentTrack) return -1;

    let active = -1;
    currentTrack.transcript.forEach((segment, index) => {
      if (currentTime >= segment.time) active = index;
    });
    return active;
  }, [currentTrack, currentTime]);

  const waveform = useMemo(
    () =>
      Array.from(
        { length: 64 },
        (_, index) => 12 + ((index * 37 + index * index * 13) % 48),
      ),
    [],
  );

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      setError("");
      setLoading(true);
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setError("Playback could not be started. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const selectTrack = useCallback((trackId, shouldPlay = true) => {
    const track = TRACKS.find((item) => item.id === trackId);
    if (!track) return;

    autoplayRef.current = shouldPlay;
    recoveryPendingRef.current = false;
    setError("");
    setCurrentTrackId(trackId);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    audio.load();

    if (autoplayRef.current) {
      autoplayRef.current = false;
      const timer = window.setTimeout(() => {
        play();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [currentTrackId, currentTrack, play]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = playbackSpeed;
  }, [playbackSpeed]);

  const getNextTrackId = useCallback(() => {
    if (queue.length === 0) return null;

    const available = queue.filter((id) =>
      TRACKS.some((track) => track.id === id),
    );
    if (available.length === 0) return null;

    if (shuffle && available.length > 1) {
      const alternatives = available.filter((id) => id !== currentTrackId);
      return alternatives[Math.floor(Math.random() * alternatives.length)];
    }

    const index = available.indexOf(currentTrackId);
    if (index >= 0 && index < available.length - 1) {
      return available[index + 1];
    }

    if (repeatMode === "all") return available[0];
    return null;
  }, [queue, currentTrackId, shuffle, repeatMode]);

  const nextTrack = useCallback(() => {
    const nextId = getNextTrackId();

    if (nextId) {
      selectTrack(nextId, true);
    } else {
      pause();
      setCurrentTime(duration || currentTrack?.duration || 0);
    }
  }, [getNextTrackId, selectTrack, pause, duration, currentTrack]);

  const previousTrack = useCallback(() => {
    if (currentTime > 3) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const index = queue.indexOf(currentTrackId);
    if (index > 0) {
      selectTrack(queue[index - 1], true);
    } else if (repeatMode === "all" && queue.length > 0) {
      selectTrack(queue[queue.length - 1], true);
    } else if (currentTrack) {
      selectTrack(currentTrack.id, true);
    }
  }, [
    currentTime,
    queue,
    currentTrackId,
    repeatMode,
    selectTrack,
    currentTrack,
  ]);

  const handleEnded = useCallback(() => {
    if (repeatMode === "one") {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        play();
      }
      return;
    }

    nextTrack();
  }, [repeatMode, play, nextTrack]);

  const addToQueue = (trackId) => {
    setQueue((previous) =>
      previous.includes(trackId) ? previous : [...previous, trackId],
    );
  };

  const removeFromQueue = (trackId) => {
    setQueue((previous) => previous.filter((id) => id !== trackId));
  };

  const clearQueue = () => {
    setQueue([]);
    pause();
  };

  const changePlaylist = (nextPlaylistId) => {
    setPlaylistId(nextPlaylistId);
    const firstTrack = TRACKS.find(
      (track) => track.playlistId === nextPlaylistId,
    );

    if (firstTrack) {
      setQueue(
        TRACKS.filter((track) => track.playlistId === nextPlaylistId).map(
          (track) => track.id,
        ),
      );
      selectTrack(firstTrack.id, false);
    }
  };

  const seekTo = (value) => {
    const nextTime = Math.max(0, Math.min(Number(value), duration || 0));
    if (audioRef.current) audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const seekToTranscript = (time) => {
    seekTo(time);
  };

  const retryPlayback = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack || recoveryPendingRef.current) return;

    recoveryPositionRef.current = currentTime;
    recoveryPendingRef.current = true;
    autoplayRef.current = true;

    setError("");
    setLoading(true);
    setIsPlaying(false);

    audio.load();
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;

    const actualDuration = Number.isFinite(audio.duration)
      ? audio.duration
      : currentTrack?.duration || 0;

    setDuration(actualDuration);

    if (recoveryPendingRef.current) {
      audio.currentTime = Math.min(
        recoveryPositionRef.current,
        actualDuration || recoveryPositionRef.current,
      );

      setCurrentTime(audio.currentTime);
      recoveryPendingRef.current = false;
      setLoading(false);

      if (autoplayRef.current) {
        autoplayRef.current = false;
        play();
      }
    }
  };

  const handleAudioError = () => {
    recoveryPendingRef.current = false;
    autoplayRef.current = false;
    setLoading(false);
    setIsPlaying(false);
    setError("Unable to load this audio track. You can retry playback.");
  };

  useEffect(() => {
    if (!currentTrack || !("mediaSession" in navigator)) return;

    const mediaSession = navigator.mediaSession;

    try {
      if ("MediaMetadata" in window) {
        mediaSession.metadata = new window.MediaMetadata({
          title: currentTrack.title,
          artist: currentTrack.artist,
          album:
            PLAYLISTS.find(
              (playlist) => playlist.id === currentTrack.playlistId,
            )?.name || "Audio Player",
        });
      }

      mediaSession.setActionHandler("play", play);
      mediaSession.setActionHandler("pause", pause);
      mediaSession.setActionHandler("previoustrack", previousTrack);
      mediaSession.setActionHandler("nexttrack", nextTrack);
    } catch {
      // Media Session support varies by browser.
    }

    return () => {
      try {
        ["play", "pause", "previoustrack", "nexttrack"].forEach((action) => {
          mediaSession.setActionHandler(action, null);
        });
      } catch {
        // Ignore unsupported action handlers.
      }
    };
  }, [currentTrack, play, pause, previousTrack, nextTrack]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;

    try {
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
    } catch {
      // Ignore unsupported playback state.
    }
  }, [isPlaying]);

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#10121b",
      color: "#f5f5fa",
      padding: "32px 16px",
      fontFamily: "Inter, system-ui, sans-serif",
    },
    layout: {
      maxWidth: 1100,
      margin: "0 auto",
      display: "grid",
      gridTemplateColumns: "minmax(0, 1.6fr) minmax(260px, 1fr)",
      gap: 20,
    },
    panel: {
      background: "#1b1e2b",
      border: "1px solid #303446",
      borderRadius: 16,
      padding: 20,
    },
    button: {
      background: "#30364a",
      color: "#fff",
      border: 0,
      borderRadius: 8,
      padding: "10px 14px",
      cursor: "pointer",
    },
    activeButton: {
      background: "#8b7cf6",
      color: "#fff",
      border: 0,
      borderRadius: 8,
      padding: "10px 14px",
      cursor: "pointer",
    },
    muted: { color: "#9ca3b8" },
    track: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
      padding: "12px 8px",
      borderBottom: "1px solid #303446",
    },
  };

  return (
    <main style={styles.page} data-testid="audio-player">
      <header style={{ maxWidth: 1100, margin: "0 auto 24px" }}>
        <p style={{ ...styles.muted, margin: 0 }}>YOUR MUSIC SPACE</p>
        <h1 style={{ margin: "8px 0" }}>Audio Player</h1>
        <p style={styles.muted}>
          Playlists, queue, transcripts and playback controls
        </p>
      </header>

      <div style={styles.layout}>
        <section style={styles.panel}>
          <label htmlFor="playlist-selector">Select playlist</label>
          <select
            id="playlist-selector"
            data-testid="playlist-selector"
            value={playlistId}
            onChange={(event) => changePlaylist(event.target.value)}
            style={{ ...styles.button, display: "block", marginTop: 8 }}
          >
            {PLAYLISTS.map((playlist) => (
              <option key={playlist.id} value={playlist.id}>
                {playlist.name}
              </option>
            ))}
          </select>

          <h2>Tracks</h2>
          <div data-testid="playlist-tracks">
            {playlistTracks.map((track) => (
              <div key={track.id} style={styles.track}>
                <button
                  style={{
                    ...styles.button,
                    flex: 1,
                    textAlign: "left",
                    background:
                      track.id === currentTrackId ? "#39345d" : "#30364a",
                  }}
                  onClick={() => selectTrack(track.id, true)}
                  aria-label={`Play ${track.title}`}
                >
                  <strong>{track.title}</strong>
                  <span style={{ display: "block", ...styles.muted }}>
                    {track.artist}
                  </span>
                </button>
                <button
                  style={styles.button}
                  onClick={() => addToQueue(track.id)}
                  aria-label={`Add ${track.title} to queue`}
                >
                  + Queue
                </button>
              </div>
            ))}
            {playlistTracks.length === 0 && (
              <p style={styles.muted}>No tracks in this playlist.</p>
            )}
          </div>

          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div
              style={{
                width: 110,
                height: 110,
                margin: "0 auto 16px",
                borderRadius: 20,
                display: "grid",
                placeItems: "center",
                background: "linear-gradient(135deg,#8b7cf6,#d38cba)",
                fontSize: 42,
              }}
              aria-hidden="true"
            >
              ♪
            </div>
            <h2 data-testid="current-track-title">
              {currentTrack?.title || "No track selected"}
            </h2>
            <p style={styles.muted}>
              {currentTrack?.artist || "Unknown artist"}
            </p>
          </div>

          <audio
            ref={audioRef}
            src={currentTrack?.src || ""}
            preload="metadata"
            onTimeUpdate={(event) =>
              setCurrentTime(event.currentTarget.currentTime)
            }
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            onError={handleAudioError}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration || currentTrack?.duration || 0)}</span>
          </div>

          <div
            data-testid="waveform"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 3,
              height: 76,
              margin: "12px 0",
            }}
          >
            {waveform.map((height, index) => {
              const progress = duration > 0 ? currentTime / duration : 0;
              return (
                <button
                  key={index}
                  type="button"
                  aria-label={`Seek to ${Math.round((index / 63) * 100)}%`}
                  onClick={() =>
                    seekTo(
                      (index / 63) * (duration || currentTrack?.duration || 0),
                    )
                  }
                  style={{
                    flex: 1,
                    height,
                    minWidth: 2,
                    padding: 0,
                    border: 0,
                    borderRadius: 3,
                    cursor: "pointer",
                    background: index / 64 <= progress ? "#a99cff" : "#51566d",
                  }}
                />
              );
            })}
          </div>

          <input
            data-testid="seek-bar"
            aria-label="Seek position"
            type="range"
            min="0"
            max={duration || currentTrack?.duration || 0}
            step="0.1"
            value={Math.min(
              currentTime,
              duration || currentTrack?.duration || 0,
            )}
            onChange={(event) => seekTo(event.target.value)}
            style={{ width: "100%", accentColor: "#a99cff" }}
          />

          <div
            data-testid="playback-controls"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              margin: "20px 0",
            }}
          >
            <button
              data-testid="previous-track"
              style={styles.button}
              onClick={previousTrack}
              aria-label="Previous track"
            >
              |◀
            </button>
            <button
              data-testid="play-pause"
              style={styles.activeButton}
              onClick={isPlaying ? pause : play}
              aria-label={isPlaying ? "Pause" : "Play"}
              disabled={loading}
            >
              {loading ? "Loading..." : isPlaying ? "Pause" : "Play"}
            </button>
            <button
              data-testid="next-track"
              style={styles.button}
              onClick={nextTrack}
              aria-label="Next track"
            >
              ▶|
            </button>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <button
              data-testid="shuffle-toggle"
              style={shuffle ? styles.activeButton : styles.button}
              aria-pressed={shuffle}
              onClick={() => setShuffle((value) => !value)}
            >
              Shuffle {shuffle ? "On" : "Off"}
            </button>

            <button
              data-testid="repeat-toggle"
              style={repeatMode !== "off" ? styles.activeButton : styles.button}
              onClick={() =>
                setRepeatMode((mode) =>
                  mode === "off" ? "all" : mode === "all" ? "one" : "off",
                )
              }
              aria-label={`Repeat ${repeatMode}`}
            >
              Repeat: {repeatMode}
            </button>

            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              Speed
              <select
                data-testid="playback-speed"
                aria-label="Playback speed"
                value={playbackSpeed}
                onChange={(event) =>
                  setPlaybackSpeed(Number(event.target.value))
                }
                style={styles.button}
              >
                {SPEEDS.map((speed) => (
                  <option key={speed} value={speed}>
                    {speed}x
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p data-testid="playback-status" role="status" style={styles.muted}>
            {error ||
              (loading ? "Loading audio..." : isPlaying ? "Playing" : "Paused")}
          </p>

          {error && (
            <button
              data-testid="retry-playback"
              style={styles.activeButton}
              onClick={retryPlayback}
              disabled={loading}
            >
              Retry playback
            </button>
          )}
        </section>

        <aside style={{ display: "grid", gap: 20, alignContent: "start" }}>
          <section style={styles.panel}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ margin: 0 }}>Up Next</h2>
              <button
                data-testid="clear-queue"
                style={styles.button}
                onClick={clearQueue}
              >
                Clear
              </button>
            </div>

            <div data-testid="queue">
              {queue.map((trackId) => {
                const track = TRACKS.find((item) => item.id === trackId);
                if (!track) return null;

                return (
                  <div key={trackId} style={styles.track}>
                    <button
                      style={{
                        ...styles.button,
                        flex: 1,
                        textAlign: "left",
                      }}
                      onClick={() => selectTrack(trackId, true)}
                    >
                      {track.title}
                      {trackId === currentTrackId ? " (Current)" : ""}
                    </button>
                    <button
                      style={styles.button}
                      onClick={() => removeFromQueue(trackId)}
                      aria-label={`Remove ${track.title} from queue`}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
              {queue.length === 0 && (
                <p style={styles.muted}>Your queue is empty.</p>
              )}
            </div>
          </section>

          <section style={styles.panel}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2>Transcript</h2>
              <button
                style={styles.button}
                onClick={() => setTranscriptVisible((value) => !value)}
                aria-expanded={transcriptVisible}
              >
                {transcriptVisible ? "Hide" : "Show"}
              </button>
            </div>

            {transcriptVisible && (
              <div data-testid="transcript">
                {currentTrack?.transcript.map((segment, index) => (
                  <button
                    key={`${currentTrack.id}-${segment.time}`}
                    type="button"
                    onClick={() => seekToTranscript(segment.time)}
                    aria-current={
                      index === activeTranscriptIndex ? "true" : undefined
                    }
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      padding: 12,
                      marginBottom: 6,
                      border: 0,
                      borderRadius: 8,
                      cursor: "pointer",
                      color: "#fff",
                      background:
                        index === activeTranscriptIndex ? "#494071" : "#282d3c",
                    }}
                  >
                    <span style={{ ...styles.muted, marginRight: 10 }}>
                      {formatTime(segment.time)}
                    </span>
                    {segment.text}
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
