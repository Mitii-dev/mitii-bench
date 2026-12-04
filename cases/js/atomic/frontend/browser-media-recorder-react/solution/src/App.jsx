import { useEffect, useRef, useState } from "react";

const initialStatus = "idle";

const styles = {
  page: {
    minHeight: "100vh",
    padding: "40px 20px",
    boxSizing: "border-box",
    background: "#101827",
    color: "#e5e7eb",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  panel: {
    maxWidth: "620px",
    margin: "40px auto",
    padding: "32px",
    border: "1px solid #334155",
    borderRadius: "16px",
    background: "#1e293b",
    boxShadow: "0 20px 50px rgba(0,0,0,.25)",
  },
  title: {
    margin: "0 0 8px",
    fontSize: "28px",
  },
  description: {
    color: "#94a3b8",
    lineHeight: 1.6,
    marginBottom: "28px",
  },
  status: {
    padding: "14px 16px",
    borderRadius: "10px",
    background: "#0f172a",
    marginBottom: "24px",
    textTransform: "capitalize",
  },
  controls: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "24px",
  },
  button: {
    border: 0,
    borderRadius: "8px",
    padding: "11px 16px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  primary: {
    background: "#38bdf8",
    color: "#082f49",
  },
  secondary: {
    background: "#334155",
    color: "#f8fafc",
  },
  danger: {
    background: "#ef4444",
    color: "#fff",
  },
  disabled: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  section: {
    borderTop: "1px solid #334155",
    paddingTop: "22px",
    marginTop: "22px",
  },
  audio: {
    width: "100%",
    marginTop: "12px",
  },
  download: {
    display: "inline-block",
    marginTop: "14px",
    color: "#7dd3fc",
    fontWeight: 600,
  },
  error: {
    padding: "12px 14px",
    borderRadius: "8px",
    background: "#451a1a",
    color: "#fecaca",
    marginTop: "16px",
  },
};

export function App() {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState("");
  const [audioUrl, setAudioUrl] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioUrlRef = useRef("");

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const releaseAudioUrl = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = "";
    }
    setAudioUrl("");
  };

  const clearPreviousRecording = () => {
    releaseAudioUrl();
    chunksRef.current = [];
  };

  const startRecording = async () => {
    if (
      status === "requesting" ||
      status === "recording" ||
      status === "paused"
    ) {
      return;
    }

    setError("");
    clearPreviousRecording();
    setStatus("requesting");

    try {
      if (
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        throw new Error("Microphone access is not supported by this browser.");
      }

      if (typeof MediaRecorder === "undefined") {
        throw new Error("Audio recording is not supported by this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setError("An error occurred while recording audio.");
        releaseStream();
        recorderRef.current = null;
        setStatus("idle");
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          setAudioUrl(url);
          setStatus("ready");
        } else {
          setStatus("idle");
          setError("No audio data was recorded. Please try again.");
        }

        releaseStream();
        recorderRef.current = null;
      };

      recorder.start();
      setStatus("recording");
    } catch (err) {
      releaseStream();
      recorderRef.current = null;
      setStatus("idle");

      const isPermissionDenied =
        err?.name === "NotAllowedError" ||
        err?.name === "PermissionDeniedError" ||
        /permission denied/i.test(err?.message || "");

      setError(
        isPermissionDenied
          ? "Permission denied. Please allow microphone access."
          : err instanceof Error
            ? err.message
            : "Unable to access the microphone.",
      );
    }
  };

  const pauseRecording = () => {
    const recorder = recorderRef.current;

    if (status !== "recording" || !recorder || recorder.state !== "recording") {
      return;
    }

    try {
      recorder.pause();
      setStatus("paused");
    } catch {
      setError("Unable to pause the recording.");
    }
  };

  const resumeRecording = () => {
    const recorder = recorderRef.current;

    if (status !== "paused" || !recorder || recorder.state !== "paused") {
      return;
    }

    try {
      recorder.resume();
      setStatus("recording");
    } catch {
      setError("Unable to resume the recording.");
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;

    if (
      !recorder ||
      (recorder.state !== "recording" && recorder.state !== "paused")
    ) {
      return;
    }

    try {
      recorder.stop();
    } catch {
      setError("Unable to stop the recording.");
      releaseStream();
      recorderRef.current = null;
      setStatus("idle");
    }
  };

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const buttonStyle = (variant, disabled) => ({
    ...styles.button,
    ...styles[variant],
    ...(disabled ? styles.disabled : {}),
  });

  return (
    <main style={styles.page}>
      <section style={styles.panel}>
        <h1 style={styles.title}>Media Recording Studio</h1>
        <p style={styles.description}>
          Record audio from your microphone, preview your recording, and
          download it directly to your device.
        </p>

        <div style={styles.status} data-testid="recording-status">
          Status: {status}
        </div>

        <div style={styles.controls}>
          <button
            type="button"
            data-testid="start-recording"
            style={buttonStyle(
              "primary",
              status === "requesting" ||
                status === "recording" ||
                status === "paused",
            )}
            disabled={
              status === "requesting" ||
              status === "recording" ||
              status === "paused"
            }
            onClick={startRecording}
          >
            {status === "ready" ? "Record Again" : "Start Recording"}
          </button>

          <button
            type="button"
            data-testid="pause-recording"
            style={buttonStyle("secondary", status !== "recording")}
            disabled={status !== "recording"}
            onClick={pauseRecording}
          >
            Pause
          </button>

          <button
            type="button"
            data-testid="resume-recording"
            style={buttonStyle("secondary", status !== "paused")}
            disabled={status !== "paused"}
            onClick={resumeRecording}
          >
            Resume
          </button>

          <button
            type="button"
            data-testid="stop-recording"
            style={buttonStyle(
              "danger",
              status !== "recording" && status !== "paused",
            )}
            disabled={status !== "recording" && status !== "paused"}
            onClick={stopRecording}
          >
            Stop
          </button>
        </div>

        {error && (
          <div role="alert" data-testid="recording-error" style={styles.error}>
            {error}
          </div>
        )}

        <div style={styles.section}>
          <h2>Recording preview</h2>

          {audioUrl ? (
            <>
              <audio
                controls
                src={audioUrl}
                data-testid="audio-preview"
                style={styles.audio}
              >
                Your browser does not support audio playback.
              </audio>

              <a
                href={audioUrl}
                download="recording.webm"
                data-testid="download-recording"
                style={styles.download}
              >
                Download recording
              </a>
            </>
          ) : (
            <p style={{ color: "#94a3b8" }}>
              Your recording will appear here after you stop.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
