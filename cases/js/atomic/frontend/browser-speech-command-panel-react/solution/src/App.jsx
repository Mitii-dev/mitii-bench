import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const COMMANDS = [
  {
    phrase: "increase count",
    description: "Increase the count by one",
  },
  {
    phrase: "decrease count",
    description: "Decrease the count by one",
  },
  {
    phrase: "reset count",
    description: "Reset the count to zero",
  },
  {
    phrase: "toggle theme",
    description: "Switch between light and dark themes",
  },
  {
    phrase: "show help",
    description: "Show the available commands",
  },
];

export function App() {
  const [count, setCount] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("Idle");
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState(
    "Enter a command or use your microphone to get started.",
  );
  const [commandInput, setCommandInput] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    setSupported(Boolean(SpeechRecognition));

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    };
  }, []);

  function handleCommand(rawCommand) {
    const command = rawCommand
      .trim()
      .toLowerCase()
      .replace(/[.!?,]+$/g, "");

    setTranscript(rawCommand);

    switch (command) {
      case "increase count":
      case "increase":
        setCount((current) => current + 1);
        setFeedback("Count increased.");
        break;

      case "decrease count":
      case "decrease":
        setCount((current) => Math.max(0, current - 1));
        setFeedback("Count decreased.");
        break;

      case "reset count":
      case "reset":
        setCount(0);
        setFeedback("Count reset to zero.");
        break;

      case "toggle theme":
      case "switch theme":
        setDarkMode((current) => !current);
        setFeedback("Theme changed.");
        break;

      case "show help":
      case "help":
        setShowHelp(true);
        setFeedback("Available commands are displayed below.");
        break;

      default:
        setFeedback(
          `Command not recognized: "${rawCommand}". Try "show help" to see available commands.`,
        );
    }
  }

  function startRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("Unsupported");
      setFeedback(
        "Speech recognition is not supported in this browser. Use the text command input instead.",
      );
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setStatus("Listening");
      setFeedback("Listening for a command...");
    };

    recognition.onresult = (event) => {
      const result = event.results[event.results.length - 1];

      if (result) {
        flushSync(() => {
          handleCommand(result[0].transcript);
        });
      }
    };

    recognition.onerror = (event) => {
      let message;

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        message =
          "Microphone permission was denied. Allow microphone access or use the text command input.";
      } else if (event.error === "no-speech") {
        message = "No speech was detected. Please try again.";
      } else if (event.error === "audio-capture") {
        message =
          "No microphone was found. Connect a microphone or use the text command input.";
      } else {
        message = `Speech recognition error: ${event.error}.`;
      }

      flushSync(() => {
        setListening(false);
        setStatus("Error");
        setFeedback(message);
      });
    };

    recognition.onend = () => {
      setListening(false);
      setStatus((current) => (current === "Error" ? "Error" : "Idle"));
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setStatus("Error");
      setFeedback("Unable to start speech recognition. Please try again.");
    }
  }

  function stopRecognition() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      setStatus("Idle");
      setFeedback("Speech recognition stopped.");
    }
  }

  function handleTextSubmit(event) {
    event.preventDefault();

    const command = commandInput.trim();

    if (!command) {
      setFeedback("Enter a command before submitting.");
      return;
    }

    handleCommand(command);
    setCommandInput("");
  }

  function clearMessages() {
    setTranscript("");
    setFeedback("Messages cleared.");
  }

  const theme = {
    background: darkMode ? "#111827" : "#f3f4f6",
    surface: darkMode ? "#1f2937" : "#ffffff",
    text: darkMode ? "#f9fafb" : "#111827",
    muted: darkMode ? "#9ca3af" : "#6b7280",
    border: darkMode ? "#374151" : "#e5e7eb",
    input: darkMode ? "#111827" : "#ffffff",
    accent: "#4f46e5",
    success: darkMode ? "#86efac" : "#15803d",
  };

  const buttonStyle = {
    border: "none",
    borderRadius: "8px",
    padding: "11px 16px",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  };

  const primaryButton = {
    ...buttonStyle,
    background: theme.accent,
    color: "#ffffff",
  };

  const secondaryButton = {
    ...buttonStyle,
    background: darkMode ? "#374151" : "#e5e7eb",
    color: theme.text,
  };

  const cardStyle = {
    background: theme.surface,
    border: `1px solid ${theme.border}`,
    borderRadius: "14px",
    padding: "22px",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "32px 18px",
        background: theme.background,
        color: theme.text,
        fontFamily: "Arial, sans-serif",
        transition: "background 0.2s, color 0.2s",
      }}
    >
      <div
        style={{
          maxWidth: "720px",
          margin: "0 auto",
          display: "grid",
          gap: "20px",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <p
              style={{
                color: theme.accent,
                fontSize: "12px",
                fontWeight: 700,
                letterSpacing: "1.5px",
                textTransform: "uppercase",
                margin: "0 0 8px",
              }}
            >
              Voice control
            </p>

            <h1 style={{ fontSize: "28px", margin: 0 }}>
              Speech Command Panel
            </h1>

            <p style={{ color: theme.muted, marginBottom: 0 }}>
              Control the panel using your voice or keyboard.
            </p>
          </div>

          <button
            type="button"
            style={secondaryButton}
            onClick={() => setDarkMode((current) => !current)}
            aria-label="Toggle color theme"
          >
            {darkMode ? "Light theme" : "Dark theme"}
          </button>
        </header>

        <section style={cardStyle} aria-labelledby="count-heading">
          <p
            id="count-heading"
            style={{ color: theme.muted, margin: "0 0 8px" }}
          >
            Current count
          </p>

          <div
            aria-live="polite"
            aria-atomic="true"
            style={{
              fontSize: "52px",
              fontWeight: 700,
              marginBottom: "18px",
            }}
          >
            {count}
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              style={primaryButton}
              onClick={() => handleCommand("increase count")}
            >
              Increase
            </button>

            <button
              type="button"
              style={secondaryButton}
              onClick={() => handleCommand("decrease count")}
            >
              Decrease
            </button>

            <button
              type="button"
              style={secondaryButton}
              onClick={() => handleCommand("reset count")}
            >
              Reset
            </button>
          </div>
        </section>

        <section style={cardStyle} aria-labelledby="voice-heading">
          <h2 id="voice-heading" style={{ fontSize: "18px", marginTop: 0 }}>
            Voice recognition
          </h2>

          <p style={{ color: theme.muted }}>
            Status:{" "}
            <strong style={{ color: listening ? theme.success : theme.text }}>
              {status}
            </strong>
          </p>

          {!supported && (
            <p role="status" style={{ color: theme.muted }}>
              Speech recognition is unavailable in this browser. You can still
              use text commands.
            </p>
          )}

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              style={{
                ...primaryButton,
                opacity: !supported || listening ? 0.5 : 1,
                cursor: !supported || listening ? "not-allowed" : "pointer",
              }}
              onClick={startRecognition}
              disabled={!supported || listening}
              aria-label="Start speech recognition"
            >
              Start listening
            </button>

            <button
              type="button"
              style={{
                ...secondaryButton,
                opacity: !listening ? 0.5 : 1,
                cursor: !listening ? "not-allowed" : "pointer",
              }}
              onClick={stopRecognition}
              disabled={!listening}
              aria-label="Stop speech recognition"
            >
              Stop listening
            </button>
          </div>
        </section>

        <section style={cardStyle} aria-labelledby="text-heading">
          <h2 id="text-heading" style={{ fontSize: "18px", marginTop: 0 }}>
            Text command fallback
          </h2>

          <form
            onSubmit={handleTextSubmit}
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <label
              htmlFor="command-input"
              style={{
                position: "absolute",
                width: "1px",
                height: "1px",
                padding: 0,
                margin: "-1px",
                overflow: "hidden",
                clip: "rect(0, 0, 0, 0)",
                whiteSpace: "nowrap",
                border: 0,
              }}
            >
              Enter a command
            </label>

            <input
              id="command-input"
              type="text"
              value={commandInput}
              onChange={(event) => setCommandInput(event.target.value)}
              placeholder='Try "increase count"'
              style={{
                flex: "1 1 220px",
                minWidth: 0,
                padding: "12px",
                border: `1px solid ${theme.border}`,
                borderRadius: "8px",
                background: theme.input,
                color: theme.text,
                fontSize: "14px",
              }}
            />

            <button type="submit" style={primaryButton}>
              Run command
            </button>
          </form>
        </section>

        <section style={cardStyle} aria-labelledby="feedback-heading">
          <h2 id="feedback-heading" style={{ fontSize: "18px", marginTop: 0 }}>
            Command feedback
          </h2>

          <div
            aria-live="polite"
            aria-atomic="true"
            style={{
              display: "grid",
              gap: "12px",
              color: theme.muted,
            }}
          >
            <p style={{ margin: 0 }}>
              <strong style={{ color: theme.text }}>Last command:</strong>{" "}
              {transcript || "No command yet"}
            </p>

            <p style={{ margin: 0 }}>
              <strong style={{ color: theme.text }}>Feedback:</strong>{" "}
              {feedback}
            </p>
          </div>

          <button
            type="button"
            style={{ ...secondaryButton, marginTop: "16px" }}
            onClick={clearMessages}
          >
            Clear messages
          </button>
        </section>

        <section style={cardStyle} aria-labelledby="help-heading">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <h2 id="help-heading" style={{ fontSize: "18px", margin: 0 }}>
              Available commands
            </h2>

            <button
              type="button"
              style={secondaryButton}
              onClick={() => setShowHelp((current) => !current)}
              aria-expanded={showHelp}
              aria-controls="command-list"
            >
              {showHelp ? "Hide commands" : "Show commands"}
            </button>
          </div>

          {showHelp && (
            <ul
              id="command-list"
              style={{
                paddingLeft: "22px",
                marginBottom: 0,
                color: theme.muted,
              }}
            >
              {COMMANDS.map((command) => (
                <li key={command.phrase} style={{ marginTop: "10px" }}>
                  <strong style={{ color: theme.text }}>
                    "{command.phrase}"
                  </strong>
                  {" — "}
                  {command.description}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
