import { useEffect, useMemo, useRef, useState } from "react";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const formatTime = (value) => `${Number(value).toFixed(2)}s`;

function createWavBlob(audioBuffer, startTime, endTime) {
  const sampleRate = audioBuffer.sampleRate;
  const channels = audioBuffer.numberOfChannels;
  const startFrame = Math.floor(startTime * sampleRate);
  const endFrame = Math.min(
    audioBuffer.length,
    Math.floor(endTime * sampleRate),
  );
  const frameCount = endFrame - startFrame;

  if (frameCount <= 0) {
    throw new Error("The selected range contains no audio samples.");
  }

  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, value) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;

  for (let frame = startFrame; frame < endFrame; frame += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = clamp(audioBuffer.getChannelData(channel)[frame], -1, 1);

      const pcm = sample < 0 ? sample * 32768 : sample * 32767;

      view.setInt16(offset, Math.round(pcm), true);
      offset += bytesPerSample;
    }
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function getWaveformPeaks(audioBuffer, barCount = 160) {
  const samples = audioBuffer.getChannelData(0);
  const samplesPerBar = Math.max(1, Math.floor(samples.length / barCount));

  return Array.from({ length: barCount }, (_, index) => {
    const start = index * samplesPerBar;
    const end = Math.min(samples.length, start + samplesPerBar);
    let peak = 0;

    for (let sample = start; sample < end; sample += 1) {
      peak = Math.max(peak, Math.abs(samples[sample]));
    }

    return peak;
  });
}

export function App() {
  const [audioBuffer, setAudioBuffer] = useState(null);
  const [fileName, setFileName] = useState("");
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState("");

  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);

  const duration = audioBuffer?.duration ?? 0;

  const waveformPeaks = useMemo(
    () => (audioBuffer ? getWaveformPeaks(audioBuffer) : []),
    [audioBuffer],
  );

  const selectedDuration = Math.max(0, endTime - startTime);

  const startPercent = duration ? (startTime / duration) * 100 : 0;

  const endPercent = duration ? (endTime / duration) * 100 : 0;

  const stopPlayback = () => {
    const source = sourceRef.current;

    if (source) {
      sourceRef.current = null;
      source.onended = null;

      try {
        source.stop();
      } catch {
        // The source may already have stopped.
      }

      try {
        source.disconnect();
      } catch {
        // The source may already be disconnected.
      }
    }

    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      if (sourceRef.current) {
        try {
          sourceRef.current.stop();
        } catch {
          // Playback may already have ended.
        }

        sourceRef.current.disconnect();
        sourceRef.current = null;
      }

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, []);

  const loadAudio = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    stopPlayback();
    setError("");
    setAudioBuffer(null);
    setFileName("");
    setStartTime(0);
    setEndTime(0);
    setIsLoading(true);

    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        throw new Error("Web Audio API is not supported in this browser.");
      }

      const context = new AudioContextClass();
      audioContextRef.current = context;

      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await context.decodeAudioData(arrayBuffer);

      if (!decodedBuffer.duration || decodedBuffer.length < 2) {
        throw new Error("The selected audio file has no usable audio.");
      }

      setAudioBuffer(decodedBuffer);
      setFileName(file.name);
      setStartTime(0);
      setEndTime(decodedBuffer.duration);
    } catch (loadError) {
      setError(loadError?.message || "Unable to decode this audio file.");

      if (audioContextRef.current) {
        await audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    } finally {
      setIsLoading(false);
      event.target.value = "";
    }
  };

  const updateStart = (rawValue) => {
    if (!duration) return;

    const value = clamp(Number(rawValue), 0, endTime - 0.01);
    setStartTime(Number(value.toFixed(2)));
    setError("");
  };

  const updateEnd = (rawValue) => {
    if (!duration) return;

    const value = clamp(Number(rawValue), startTime + 0.01, duration);

    setEndTime(Number(value.toFixed(2)));
    setError("");
  };

  const previewSelection = async () => {
    if (!audioBuffer || selectedDuration <= 0) return;

    stopPlayback();
    setError("");

    try {
      const context = audioContextRef.current;

      if (!context) {
        throw new Error("Audio playback is unavailable.");
      }

      if (context.state === "suspended") {
        await context.resume();
      }

      const source = context.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(context.destination);

      source.onended = () => {
        if (sourceRef.current === source) {
          sourceRef.current = null;
          setIsPlaying(false);
        }
      };

      sourceRef.current = source;
      setIsPlaying(true);

      source.start(0, startTime, selectedDuration);
    } catch (playError) {
      setIsPlaying(false);
      setError(playError?.message || "Unable to preview this selection.");
    }
  };

  const trimAndDownload = () => {
    if (!audioBuffer || selectedDuration <= 0) return;

    setError("");

    try {
      const blob = createWavBlob(audioBuffer, startTime, endTime);

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const safeName = fileName
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9-_]+/g, "-");

      link.href = url;
      link.download = `${safeName || "audio"}-trimmed.wav`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (trimError) {
      setError(trimError?.message || "Unable to trim this audio.");
    }
  };

  const cardStyle = {
    background: "#ffffff",
    border: "1px solid #e3e7ef",
    borderRadius: 12,
    padding: 20,
  };

  const buttonStyle = {
    border: 0,
    borderRadius: 8,
    padding: "11px 16px",
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 14,
  };

  return (
    <main
      data-testid="audio-waveform-trimmer"
      style={{
        minHeight: "100vh",
        background: "#f4f6fa",
        color: "#20283a",
        padding: "32px 16px",
        fontFamily: "Inter, Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <header style={{ marginBottom: 24 }}>
          <p style={{ color: "#788397", fontSize: 12, letterSpacing: 1.2 }}>
            AUDIO WORKSPACE
          </p>
          <h1 style={{ fontSize: 28, margin: "8px 0" }}>
            Audio Waveform Trimmer
          </h1>
          <p style={{ color: "#788397", margin: 0 }}>
            Select a precise audio range, preview it, and export the trimmed
            clip.
          </p>
        </header>

        <section style={{ ...cardStyle, marginBottom: 16 }}>
          <label
            htmlFor="audio-file"
            style={{ display: "block", fontWeight: 600, marginBottom: 10 }}
          >
            Choose an audio file
          </label>

          <input
            id="audio-file"
            data-testid="audio-file"
            type="file"
            accept="audio/*"
            onChange={loadAudio}
          />

          {isLoading && (
            <p role="status" style={{ color: "#53627b" }}>
              Decoding audio...
            </p>
          )}

          {fileName && (
            <p style={{ color: "#53627b", fontSize: 13 }}>Loaded: {fileName}</p>
          )}
        </section>

        {error && (
          <p
            data-testid="audio-error"
            role="alert"
            style={{
              background: "#fff0f0",
              border: "1px solid #f2caca",
              color: "#a32c2c",
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
            }}
          >
            {error}
          </p>
        )}

        <section style={{ ...cardStyle, marginBottom: 16 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ fontSize: 18, margin: 0 }}>Waveform</h2>
              <p
                data-testid="audio-duration"
                style={{ color: "#788397", fontSize: 13, marginBottom: 0 }}
              >
                Duration: {formatTime(duration)}
              </p>
            </div>

            <span
              data-testid="playback-status"
              aria-live="polite"
              style={{
                alignSelf: "center",
                color: isPlaying ? "#16734b" : "#788397",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {isPlaying ? "Previewing selection" : "Playback stopped"}
            </span>
          </div>

          <div
            style={{
              background: "#101a2d",
              borderRadius: 10,
              padding: "18px 12px",
              overflow: "hidden",
            }}
          >
            {audioBuffer ? (
              <svg
                data-testid="waveform"
                viewBox="0 0 1000 180"
                role="img"
                aria-label="Audio waveform with selected range highlighted"
                preserveAspectRatio="none"
                style={{ display: "block", width: "100%", height: 180 }}
              >
                <rect x="0" y="0" width="1000" height="180" fill="#101a2d" />

                <rect
                  x={startPercent * 10}
                  y="0"
                  width={(endPercent - startPercent) * 10}
                  height="180"
                  fill="#244b78"
                  opacity="0.5"
                />

                {waveformPeaks.map((peak, index) => {
                  const barWidth = 1000 / waveformPeaks.length;
                  const height = Math.max(3, peak * 145);

                  return (
                    <rect
                      key={index}
                      x={index * barWidth + 1}
                      y={(180 - height) / 2}
                      width={Math.max(1, barWidth - 2)}
                      height={height}
                      rx="2"
                      fill="#75c6e8"
                      opacity={
                        index / waveformPeaks.length >= startPercent / 100 &&
                        index / waveformPeaks.length <= endPercent / 100
                          ? 1
                          : 0.35
                      }
                    />
                  );
                })}

                <line
                  x1={startPercent * 10}
                  x2={startPercent * 10}
                  y1="0"
                  y2="180"
                  stroke="#f4c76b"
                  strokeWidth="3"
                />

                <line
                  x1={endPercent * 10}
                  x2={endPercent * 10}
                  y1="0"
                  y2="180"
                  stroke="#f4c76b"
                  strokeWidth="3"
                />
              </svg>
            ) : (
              <div
                style={{
                  height: 180,
                  display: "grid",
                  placeItems: "center",
                  color: "#9aa8bd",
                  fontSize: 14,
                }}
              >
                Load an audio file to display its waveform.
              </div>
            )}
          </div>

          <div
            data-testid="selected-range"
            aria-live="polite"
            style={{
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 14,
              fontSize: 13,
              color: "#53627b",
            }}
          >
            <span>
              Selection: {formatTime(startTime)} – {formatTime(endTime)}
            </span>
            <strong>Selected duration: {formatTime(selectedDuration)}</strong>
          </div>
        </section>

        <section style={{ ...cardStyle, marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Selection range</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 20,
            }}
          >
            <div>
              <label
                htmlFor="selection-start"
                style={{ display: "block", fontWeight: 600, fontSize: 13 }}
              >
                Start time (seconds)
              </label>

              <input
                id="selection-start"
                data-testid="selection-start"
                type="number"
                min="0"
                max={Math.max(0, endTime - 0.01)}
                step="0.01"
                disabled={!audioBuffer}
                value={startTime.toFixed(2)}
                onChange={(event) => updateStart(event.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 10,
                  border: "1px solid #d5dbe5",
                  borderRadius: 7,
                  marginTop: 8,
                }}
              />

              <input
                data-testid="selection-start-slider"
                aria-label="Start time slider"
                type="range"
                min="0"
                max={Math.max(0, endTime - 0.01)}
                step="0.01"
                disabled={!audioBuffer}
                value={startTime}
                onChange={(event) => updateStart(event.target.value)}
                style={{ width: "100%", marginTop: 12 }}
              />
            </div>

            <div>
              <label
                htmlFor="selection-end"
                style={{ display: "block", fontWeight: 600, fontSize: 13 }}
              >
                End time (seconds)
              </label>

              <input
                id="selection-end"
                data-testid="selection-end"
                type="number"
                min={Math.min(duration, startTime + 0.01)}
                max={duration}
                step="0.01"
                disabled={!audioBuffer}
                value={endTime.toFixed(2)}
                onChange={(event) => updateEnd(event.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 10,
                  border: "1px solid #d5dbe5",
                  borderRadius: 7,
                  marginTop: 8,
                }}
              />

              <input
                data-testid="selection-end-slider"
                aria-label="End time slider"
                type="range"
                min={Math.min(duration, startTime + 0.01)}
                max={duration}
                step="0.01"
                disabled={!audioBuffer}
                value={endTime}
                onChange={(event) => updateEnd(event.target.value)}
                style={{ width: "100%", marginTop: 12 }}
              />
            </div>
          </div>
        </section>

        <section
          style={{
            ...cardStyle,
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <button
            data-testid="preview-audio"
            type="button"
            disabled={!audioBuffer || isLoading || isPlaying}
            onClick={previewSelection}
            style={{
              ...buttonStyle,
              background: "#245c91",
              color: "#ffffff",
              opacity: !audioBuffer || isPlaying ? 0.5 : 1,
            }}
          >
            Preview selection
          </button>

          <button
            data-testid="stop-audio"
            type="button"
            disabled={!isPlaying}
            onClick={stopPlayback}
            style={{
              ...buttonStyle,
              background: "#e9edf3",
              color: "#29364a",
              opacity: !isPlaying ? 0.5 : 1,
            }}
          >
            Stop
          </button>

          <button
            data-testid="trim-audio"
            type="button"
            disabled={!audioBuffer || isLoading || selectedDuration <= 0}
            onClick={trimAndDownload}
            style={{
              ...buttonStyle,
              background: "#18764e",
              color: "#ffffff",
              opacity: !audioBuffer || selectedDuration <= 0 ? 0.5 : 1,
            }}
          >
            Trim and download WAV
          </button>
        </section>
      </div>
    </main>
  );
}
