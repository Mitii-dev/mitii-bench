import React, { useCallback, useEffect, useRef, useState } from "react";

function detectCapabilities() {
  const mediaDevices =
    typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;

  return {
    camera: typeof mediaDevices?.getUserMedia === "function",
    screen: typeof mediaDevices?.getDisplayMedia === "function",
    recording: typeof MediaRecorder !== "undefined",
    speech:
      typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
  };
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function Status({ children, tone = "neutral" }) {
  const colors = {
    good: ["#dcfce7", "#166534"],
    bad: ["#fee2e2", "#991b1b"],
    warning: ["#fef3c7", "#92400e"],
    neutral: ["#e2e8f0", "#334155"],
  };
  const [background, color] = colors[tone];

  return (
    <span
      style={{
        background,
        color,
        borderRadius: 999,
        padding: "4px 9px",
        fontSize: 11,
        fontWeight: 750,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

export function App() {
  const [capabilities] = useState(detectCapabilities);
  const [activeStream, setActiveStream] = useState(null);
  const [sourceType, setSourceType] = useState("");
  const [tracks, setTracks] = useState([]);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [recordingType, setRecordingType] = useState("");
  const [error, setError] = useState("");
  const [speechSupported] = useState(capabilities.speech);
  const [speechActive, setSpeechActive] = useState(false);
  const [transcript, setTranscript] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const recordingStartRef = useRef(0);
  const objectUrlRef = useRef("");

  const refreshTracks = useCallback((stream) => {
    if (!stream) {
      setTracks([]);
      return;
    }

    setTracks(
      stream.getTracks().map((track, index) => ({
        id: `${track.kind}-${index}`,
        kind: track.kind,
        label: track.label || `${track.kind} track`,
        state: track.readyState,
      })),
    );
  }, []);

  const stopRecorder = useCallback(() => {
    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  }, []);

  const stopActiveStream = useCallback(() => {
    stopRecorder();

    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    streamRef.current = null;
    setActiveStream(null);
    setSourceType("");
    setTracks([]);
  }, [stopRecorder]);

  const releaseObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = "";
    }
    setRecordedUrl("");
  }, []);

  const startCapture = async (type) => {
    setError("");

    const supported =
      type === "camera" ? capabilities.camera : capabilities.screen;
    if (!supported) {
      setError(
        type === "camera"
          ? "Camera capture is not supported by this browser."
          : "Screen capture is not supported by this browser.",
      );
      return;
    }

    try {
      stopActiveStream();

      const stream =
        type === "camera"
          ? await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: true,
            })
          : await navigator.mediaDevices.getDisplayMedia({
              video: true,
              audio: true,
            });

      streamRef.current = stream;
      setActiveStream(stream);
      setSourceType(type);
      refreshTracks(stream);

      stream.getTracks().forEach((track) => {
        track.addEventListener("ended", () => {
          if (streamRef.current !== stream) return;

          if (type === "screen" && track.kind === "video") {
            stream.getTracks().forEach((item) => {
              if (item.readyState !== "ended") item.stop();
            });

            streamRef.current = null;
            setActiveStream(null);
            setSourceType("");
            setTracks([]);
            return;
          }

          refreshTracks(stream);

          if (stream.getTracks().every((item) => item.readyState === "ended")) {
            streamRef.current = null;
            setActiveStream(null);
            setSourceType("");
            setTracks([]);
          }
        });
      });
    } catch (captureError) {
      setError(
        captureError?.name === "NotAllowedError"
          ? "Permission was denied or capture was cancelled."
          : captureError?.message || "Unable to start media capture.",
      );
    }
  };

  const stopCapture = () => {
    setError("");
    stopActiveStream();
  };

  const startRecording = () => {
    setError("");

    if (!activeStream) {
      setError("Start camera or screen capture before recording.");
      return;
    }

    if (!capabilities.recording) {
      setError("Recording is not supported by this browser.");
      return;
    }

    if (recorderRef.current?.state === "recording") {
      return;
    }

    try {
      const recorder = new MediaRecorder(activeStream);
      chunksRef.current = [];
      releaseObjectUrl();
      setRecordedBlob(null);
      setRecordingType(recorder.mimeType || "video/webm");

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setError("The media recorder encountered an error.");
        setRecording(false);
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || "video/webm";
        const blob = new Blob(chunksRef.current, { type });

        if (blob.size > 0) {
          setRecordedBlob(blob);
          setRecordingType(type);
        }

        chunksRef.current = [];
        setRecording(false);
        setRecordingSeconds(
          Math.floor((Date.now() - recordingStartRef.current) / 1000),
        );
      };

      recorderRef.current = recorder;
      recordingStartRef.current = Date.now();
      setRecordingSeconds(0);
      setRecording(true);
      recorder.start();
    } catch (recordError) {
      setError(recordError?.message || "Unable to start recording.");
      setRecording(false);
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  };

  const startSpeech = () => {
    setError("");

    if (!speechSupported) {
      setError("Speech recognition is not supported by this browser.");
      return;
    }

    if (recognitionRef.current) return;

    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    try {
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let text = "";

        for (
          let index = event.resultIndex;
          index < event.results.length;
          index += 1
        ) {
          text += event.results[index][0].transcript;
        }

        if (text.trim()) {
          setTranscript(
            (previous) => `${previous}${previous ? " " : ""}${text.trim()}`,
          );
        }
      };

      recognition.onerror = (speechError) => {
        setError(`Speech recognition error: ${speechError.error || "unknown"}`);
        setSpeechActive(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setSpeechActive(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setSpeechActive(true);
    } catch (speechError) {
      recognitionRef.current = null;
      setSpeechActive(false);
      setError(speechError?.message || "Unable to start speech recognition.");
    }
  };

  const stopSpeech = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setSpeechActive(false);
  };

  const exportRecording = () => {
    if (!recordedBlob) return;

    const url = URL.createObjectURL(recordedBlob);
    objectUrlRef.current = url;

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `media-capture-${Date.now()}.webm`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  useEffect(() => {
    if (videoRef.current && activeStream) {
      videoRef.current.srcObject = activeStream;
      const playResult = videoRef.current.play?.();
      if (playResult && typeof playResult.catch === "function") {
        playResult.catch(() => {});
      }
    }
  }, [activeStream]);

  useEffect(() => {
    if (!recording) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
      return undefined;
    }

    timerRef.current = window.setInterval(() => {
      setRecordingSeconds(
        Math.floor((Date.now() - recordingStartRef.current) / 1000),
      );
    }, 1000);

    return () => {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [recording]);

  useEffect(() => {
    return () => {
      window.clearInterval(timerRef.current);

      if (recorderRef.current?.state !== "inactive") {
        recorderRef.current?.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
      recognitionRef.current?.stop();

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const panelStyle = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 19,
    minWidth: 0,
  };

  const titleStyle = {
    fontSize: 16,
    fontWeight: 750,
    margin: "0 0 13px",
    color: "#0f172a",
  };

  const buttonStyle = {
    border: 0,
    borderRadius: 8,
    padding: "10px 13px",
    fontSize: 12,
    fontWeight: 750,
    cursor: "pointer",
  };

  const primaryButton = {
    ...buttonStyle,
    color: "#ffffff",
    background: "#2563eb",
  };

  const secondaryButton = {
    ...buttonStyle,
    color: "#1e40af",
    background: "#dbeafe",
  };

  const dangerButton = {
    ...buttonStyle,
    color: "#ffffff",
    background: "#dc2626",
  };

  const disabledStyle = {
    opacity: 0.45,
    cursor: "not-allowed",
  };

  return (
    <main
      data-testid="media-capture-studio"
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "28px 20px 48px",
        color: "#0f172a",
        fontFamily:
          "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <header style={{ marginBottom: 22 }}>
          <div
            style={{
              color: "#2563eb",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 1.4,
              textTransform: "uppercase",
            }}
          >
            Browser media tools
          </div>
          <h1 style={{ fontSize: 28, margin: "7px 0 5px" }}>
            Media Capture Studio
          </h1>
          <p style={{ color: "#64748b", fontSize: 13, margin: 0 }}>
            Capture, record, transcribe, and export from your browser.
          </p>
        </header>

        <section
          data-testid="capability-status"
          style={{ ...panelStyle, marginBottom: 16 }}
        >
          <h2 style={titleStyle}>Browser capabilities</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 10,
            }}
          >
            {Object.entries({
              Camera: capabilities.camera,
              "Screen capture": capabilities.screen,
              Recording: capabilities.recording,
              "Speech recognition": capabilities.speech,
            }).map(([name, supported]) => (
              <div
                key={name}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  background: "#f8fafc",
                  borderRadius: 9,
                  padding: 11,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 650 }}>{name}</span>
                <Status tone={supported ? "good" : "bad"}>
                  {supported ? "Supported" : "Unsupported"}
                </Status>
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div
            data-testid="capture-error"
            role="alert"
            style={{
              background: "#fee2e2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              padding: 12,
              borderRadius: 9,
              fontSize: 13,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <section style={panelStyle}>
            <h2 style={titleStyle}>Camera capture</h2>
            <video
              ref={videoRef}
              data-testid="camera-preview"
              autoPlay
              muted
              playsInline
              aria-label="Camera preview"
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
                background: "#0f172a",
                borderRadius: 9,
                objectFit: "contain",
              }}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button
                type="button"
                data-testid="start-camera-button"
                disabled={!capabilities.camera}
                onClick={() => startCapture("camera")}
                style={{
                  ...primaryButton,
                  ...(!capabilities.camera ? disabledStyle : {}),
                }}
              >
                Start camera
              </button>
              <button
                type="button"
                data-testid="stop-camera-button"
                disabled={sourceType !== "camera"}
                onClick={stopCapture}
                style={{
                  ...secondaryButton,
                  ...(sourceType !== "camera" ? disabledStyle : {}),
                }}
              >
                Stop camera
              </button>
            </div>
          </section>

          <section style={panelStyle}>
            <h2 style={titleStyle}>Screen capture</h2>
            <video
              data-testid="screen-preview"
              autoPlay
              muted
              playsInline
              aria-label="Screen preview"
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
                background: "#0f172a",
                borderRadius: 9,
                objectFit: "contain",
              }}
              ref={(element) => {
                if (element && activeStream && sourceType === "screen") {
                  element.srcObject = activeStream;
                  const playResult = element.play?.();
                  if (playResult && typeof playResult.catch === "function") {
                    playResult.catch(() => {});
                  }
                }
              }}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button
                type="button"
                data-testid="start-screen-button"
                disabled={!capabilities.screen}
                onClick={() => startCapture("screen")}
                style={{
                  ...primaryButton,
                  ...(!capabilities.screen ? disabledStyle : {}),
                }}
              >
                Share screen
              </button>
              <button
                type="button"
                data-testid="stop-screen-button"
                disabled={sourceType !== "screen"}
                onClick={stopCapture}
                style={{
                  ...secondaryButton,
                  ...(sourceType !== "screen" ? disabledStyle : {}),
                }}
              >
                Stop sharing
              </button>
            </div>
          </section>
        </div>

        <section
          data-testid="recording-controls"
          style={{ ...panelStyle, marginBottom: 16 }}
        >
          <h2 style={titleStyle}>Recording controls</h2>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <Status tone={recording ? "bad" : "neutral"}>
              {recording ? "Recording" : "Not recording"}
            </Status>
            <span
              data-testid="recording-status"
              aria-live="polite"
              style={{ fontSize: 12, color: "#475569" }}
            >
              {recording
                ? `Capturing ${sourceType}`
                : activeStream
                  ? `${sourceType} stream ready`
                  : "No active media source"}
            </span>
            <strong
              data-testid="recording-timer"
              style={{ fontSize: 19, fontVariantNumeric: "tabular-nums" }}
            >
              {formatTime(recordingSeconds)}
            </strong>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              data-testid="start-recording-button"
              disabled={!activeStream || !capabilities.recording || recording}
              onClick={startRecording}
              style={{
                ...dangerButton,
                ...(!activeStream || !capabilities.recording || recording
                  ? disabledStyle
                  : {}),
              }}
            >
              Start recording
            </button>
            <button
              type="button"
              data-testid="stop-recording-button"
              disabled={!recording}
              onClick={stopRecording}
              style={{
                ...secondaryButton,
                ...(!recording ? disabledStyle : {}),
              }}
            >
              Stop recording
            </button>
          </div>
          {recordedBlob && (
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
                marginTop: 14,
                padding: 12,
                borderRadius: 9,
                background: "#f0fdf4",
              }}
            >
              <Status tone="good">Recording ready</Status>
              <span style={{ fontSize: 12, color: "#166534" }}>
                {recordingType} · {recordedBlob.size} bytes
              </span>
              <button
                type="button"
                data-testid="export-recording-button"
                onClick={exportRecording}
                style={primaryButton}
              >
                Export recording
              </button>
            </div>
          )}
          {!recordedBlob && (
            <button
              type="button"
              data-testid="export-recording-button"
              disabled
              style={{ ...secondaryButton, ...disabledStyle, marginTop: 12 }}
            >
              Export recording
            </button>
          )}
        </section>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: 16,
          }}
        >
          <section style={panelStyle}>
            <h2 style={titleStyle}>Active media tracks</h2>
            <div data-testid="track-list" aria-live="polite">
              {tracks.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: 12 }}>
                  No active tracks.
                </p>
              ) : (
                tracks.map((track) => (
                  <div
                    key={track.id}
                    data-testid="track-item"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: "10px 0",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 12 }}>{track.label}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {track.kind}
                      </div>
                    </div>
                    <Status tone={track.state === "live" ? "good" : "bad"}>
                      {track.state}
                    </Status>
                  </div>
                ))
              )}
            </div>
          </section>

          <section data-testid="speech-input" style={panelStyle}>
            <h2 style={titleStyle}>Speech input</h2>
            <p style={{ color: "#64748b", fontSize: 12, marginTop: -7 }}>
              Browser speech recognition
            </p>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                data-testid="start-speech-button"
                disabled={!speechSupported || speechActive}
                onClick={startSpeech}
                style={{
                  ...primaryButton,
                  ...(!speechSupported || speechActive ? disabledStyle : {}),
                }}
              >
                Start speech
              </button>
              <button
                type="button"
                data-testid="stop-speech-button"
                disabled={!speechActive}
                onClick={stopSpeech}
                style={{
                  ...secondaryButton,
                  ...(!speechActive ? disabledStyle : {}),
                }}
              >
                Stop speech
              </button>
            </div>
            <div
              data-testid="speech-transcript"
              aria-live="polite"
              style={{
                minHeight: 65,
                padding: 12,
                borderRadius: 9,
                background: "#f8fafc",
                color: "#334155",
                fontSize: 13,
                whiteSpace: "pre-wrap",
              }}
            >
              {transcript || "Recognized speech will appear here."}
            </div>
            {!speechSupported && (
              <p style={{ color: "#991b1b", fontSize: 11 }}>
                Speech recognition is unavailable in this browser.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
