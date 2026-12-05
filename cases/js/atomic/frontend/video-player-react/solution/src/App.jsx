import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const VIDEO = {
  title: "The Mountain Journey",
  artist: "Mitii Studio",
  duration: 120,
  src: "data:video/mp4;base64,AAAA",
  poster: "",
  cues: [
    { start: 0, end: 8, text: "A new journey begins." },
    { start: 8, end: 18, text: "We follow the road into the mountains." },
    { start: 18, end: 30, text: "The morning light reaches the valley." },
    { start: 30, end: 45, text: "The path becomes steeper as we climb." },
    { start: 45, end: 60, text: "A quiet moment above the clouds." },
    { start: 60, end: 80, text: "The summit is finally within reach." },
    { start: 80, end: 100, text: "The view stretches across the horizon." },
    { start: 100, end: 120, text: "Every journey leaves a story behind." },
  ],
};

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(value) {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function App() {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(VIDEO.duration);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [transcriptVisible, setTranscriptVisible] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const activeCue = useMemo(
    () =>
      VIDEO.cues.find(
        (cue) => currentTime >= cue.start && currentTime < cue.end,
      ) || null,
    [currentTime],
  );

  const play = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    setError("");
    setLoading(true);

    try {
      await video.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setError("Unable to play this video. Please retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  const pause = useCallback(() => {
    videoRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, pause, play]);

  const seekTo = useCallback(
    (value) => {
      const nextTime = Math.max(0, Math.min(Number(value) || 0, duration));
      if (videoRef.current) videoRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    },
    [duration],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((previous) => {
      const next = !previous;
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  }, []);

  const toggleCaptions = useCallback(() => {
    setCaptionsEnabled((previous) => !previous);
  }, []);

  const retryPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setError("");
    setLoading(true);
    video.load();
    play();
  }, [play]);

  const handleKeyDown = (event) => {
    const target = event.target;
    const tagName = target?.tagName?.toLowerCase();

    if (
      ["input", "textarea", "select"].includes(tagName) ||
      target?.isContentEditable
    ) {
      return;
    }

    switch (event.key.toLowerCase()) {
      case " ":
      case "spacebar":
        event.preventDefault();
        togglePlay();
        break;
      case "arrowleft":
        event.preventDefault();
        seekTo(currentTime - 5);
        break;
      case "arrowright":
        event.preventDefault();
        seekTo(currentTime + 5);
        break;
      case "m":
        event.preventDefault();
        toggleMute();
        break;
      case "c":
        event.preventDefault();
        toggleCaptions();
        break;
      default:
        break;
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;

    const actualDuration =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : VIDEO.duration;

    setDuration(actualDuration);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video) setCurrentTime(video.currentTime);
  };

  const handleVolumeChange = (value) => {
    const nextVolume = Math.max(0, Math.min(1, Number(value)));
    setVolume(nextVolume);

    if (videoRef.current) {
      videoRef.current.volume = nextVolume;
      videoRef.current.muted = nextVolume === 0;
    }

    setIsMuted(nextVolume === 0);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.playbackRate = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;

    const session = navigator.mediaSession;

    try {
      if ("MediaMetadata" in window) {
        session.metadata = new window.MediaMetadata({
          title: VIDEO.title,
          artist: VIDEO.artist,
          album: "Video Player",
        });
      }

      session.setActionHandler("play", play);
      session.setActionHandler("pause", pause);
      session.setActionHandler("seekbackward", (details) => {
        seekTo(currentTime - (details.seekOffset || 5));
      });
      session.setActionHandler("seekforward", (details) => {
        seekTo(currentTime + (details.seekOffset || 5));
      });
    } catch {
      // Media Session support varies by browser.
    }

    return () => {
      try {
        ["play", "pause", "seekbackward", "seekforward"].forEach((action) => {
          session.setActionHandler(action, null);
        });
      } catch {
        // Ignore unsupported action handlers.
      }
    };
  }, [play, pause, seekTo, currentTime]);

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
      background: "#10131d",
      color: "#f4f5fb",
      padding: "32px 16px",
      fontFamily: "Inter, system-ui, sans-serif",
    },
    container: {
      maxWidth: 1050,
      margin: "0 auto",
    },
    panel: {
      background: "#1b2030",
      border: "1px solid #30394d",
      borderRadius: 16,
      padding: 20,
    },
    button: {
      border: 0,
      borderRadius: 8,
      padding: "10px 14px",
      background: "#343d54",
      color: "#fff",
      cursor: "pointer",
    },
    activeButton: {
      border: 0,
      borderRadius: 8,
      padding: "10px 14px",
      background: "#7669df",
      color: "#fff",
      cursor: "pointer",
    },
    muted: { color: "#a8b0c3" },
  };

  return (
    <main
      data-testid="video-player"
      style={styles.page}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Video player"
    >
      <div style={styles.container}>
        <header style={{ marginBottom: 20 }}>
          <p style={styles.muted}>VIDEO EXPERIENCE</p>
          <h1 style={{ margin: "8px 0" }}>Video Player</h1>
          <p style={styles.muted}>
            Captions, transcript, playback controls and keyboard shortcuts
          </p>
        </header>

        <section style={styles.panel}>
          <div
            style={{
              position: "relative",
              background: "#080a10",
              borderRadius: 12,
              overflow: "hidden",
              aspectRatio: "16 / 9",
            }}
          >
            <video
              ref={videoRef}
              data-testid="video-element"
              src={VIDEO.src}
              poster={VIDEO.poster || undefined}
              preload="metadata"
              playsInline
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onError={() => {
                setLoading(false);
                setIsPlaying(false);
                setError("Unable to load this video. Please retry.");
              }}
              style={{
                display: "block",
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />

            {captionsEnabled && activeCue && (
              <div
                data-testid="captions"
                aria-live="polite"
                style={{
                  position: "absolute",
                  bottom: 24,
                  left: 12,
                  right: 12,
                  textAlign: "center",
                  pointerEvents: "none",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    background: "rgba(0,0,0,.82)",
                    color: "#fff",
                    padding: "8px 14px",
                    borderRadius: 6,
                  }}
                >
                  {activeCue.text}
                </span>
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 12,
            }}
          >
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>

          <input
            data-testid="seek-bar"
            aria-label="Seek position"
            type="range"
            min="0"
            max={duration}
            step="0.1"
            value={Math.min(currentTime, duration)}
            onChange={(event) => seekTo(event.target.value)}
            style={{ width: "100%", accentColor: "#9387ff" }}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              margin: "16px 0",
            }}
          >
            <button
              type="button"
              data-testid="play-pause"
              style={styles.activeButton}
              onClick={togglePlay}
              disabled={loading}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {loading ? "Loading..." : isPlaying ? "Pause" : "Play"}
            </button>

            <button
              type="button"
              data-testid="mute-toggle"
              style={isMuted ? styles.activeButton : styles.button}
              onClick={toggleMute}
              aria-pressed={isMuted}
            >
              {isMuted ? "Unmute" : "Mute"}
            </button>

            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              Volume
              <input
                data-testid="volume-control"
                aria-label="Volume"
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(event) => handleVolumeChange(event.target.value)}
              />
            </label>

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

            <button
              type="button"
              data-testid="captions-toggle"
              style={captionsEnabled ? styles.activeButton : styles.button}
              aria-pressed={captionsEnabled}
              onClick={toggleCaptions}
            >
              CC
            </button>
          </div>

          <p data-testid="playback-status" role="status" style={styles.muted}>
            {error ||
              (loading ? "Loading video..." : isPlaying ? "Playing" : "Paused")}
          </p>

          {error && (
            <button
              type="button"
              data-testid="retry-playback"
              style={styles.activeButton}
              onClick={retryPlayback}
              disabled={loading}
            >
              Retry playback
            </button>
          )}
        </section>

        <section style={{ ...styles.panel, marginTop: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2 style={{ margin: 0 }}>Transcript</h2>
            <button
              type="button"
              data-testid="transcript-toggle"
              style={styles.button}
              aria-expanded={transcriptVisible}
              onClick={() => setTranscriptVisible((visible) => !visible)}
            >
              {transcriptVisible ? "Hide" : "Show"}
            </button>
          </div>

          {transcriptVisible && (
            <div data-testid="transcript" style={{ marginTop: 12 }}>
              {VIDEO.cues.map((cue) => {
                const active = activeCue === cue;

                return (
                  <button
                    type="button"
                    key={cue.start}
                    onClick={() => seekTo(cue.start)}
                    aria-current={active ? "true" : undefined}
                    style={{
                      display: "block",
                      width: "100%",
                      textAlign: "left",
                      border: 0,
                      borderRadius: 8,
                      padding: 12,
                      marginBottom: 6,
                      background: active ? "#403b68" : "#272e40",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ ...styles.muted, marginRight: 12 }}>
                      {formatTime(cue.start)}
                    </span>
                    {cue.text}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
