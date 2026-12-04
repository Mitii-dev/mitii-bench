import { useCallback, useEffect, useRef, useState } from "react";

const DEVICE_CODE_URL = "/api/oauth/device/code";
const TOKEN_URL = "/api/oauth/device/token";
const DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code";

const initialState = {
  status: "idle",
  message: "Start authorization to connect this device.",
  userCode: "",
  verificationUri: "",
  interval: 0,
};

export function App() {
  const [state, setState] = useState(initialState);

  const sessionRef = useRef(0);
  const pollTimerRef = useRef(null);
  const expiryTimerRef = useRef(null);
  const controllerRef = useRef(null);
  const mountedRef = useRef(true);
  const pollingRef = useRef(false);

  const clearSessionResources = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (expiryTimerRef.current !== null) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }

    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }

    pollingRef.current = false;
  }, []);

  const updateSession = useCallback((sessionId, update) => {
    if (mountedRef.current && sessionRef.current === sessionId) {
      setState((current) => ({
        ...current,
        ...update,
      }));
    }
  }, []);

  const finishSession = useCallback(
    (sessionId, status, message) => {
      if (sessionRef.current !== sessionId) return;

      clearSessionResources();

      updateSession(sessionId, {
        status,
        message,
      });
    },
    [clearSessionResources, updateSession],
  );

  const startAuthorization = useCallback(async () => {
    clearSessionResources();

    const sessionId = ++sessionRef.current;

    setState({
      ...initialState,
      status: "requesting",
      message: "Requesting a device authorization code...",
    });

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const response = await fetch(DEVICE_CODE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
        signal: controller.signal,
      });

      if (sessionRef.current !== sessionId) return;

      if (!response.ok) {
        throw new Error("Unable to request a device code.");
      }

      const data = await response.json();

      if (sessionRef.current !== sessionId) return;

      const valid =
        typeof data.device_code === "string" &&
        data.device_code.length > 0 &&
        typeof data.user_code === "string" &&
        data.user_code.length > 0 &&
        typeof data.verification_uri === "string" &&
        data.verification_uri.length > 0 &&
        Number.isFinite(data.expires_in) &&
        data.expires_in > 0 &&
        Number.isFinite(data.interval) &&
        data.interval > 0;

      if (!valid) {
        throw new Error("The device authorization response is invalid.");
      }

      const expiresAt = Date.now() + data.expires_in * 1000;
      let currentInterval = data.interval;

      updateSession(sessionId, {
        status: "pending",
        message: "Waiting for authorization on your other device.",
        userCode: data.user_code,
        verificationUri: data.verification_uri,
        interval: currentInterval,
      });

      expiryTimerRef.current = setTimeout(() => {
        finishSession(
          sessionId,
          "expired",
          "The device code has expired. Start a new authorization session.",
        );
      }, data.expires_in * 1000);

      const schedulePoll = (delaySeconds) => {
        if (sessionRef.current !== sessionId) return;

        pollTimerRef.current = setTimeout(() => {
          pollToken();
        }, delaySeconds * 1000);
      };

      const pollToken = async () => {
        if (sessionRef.current !== sessionId || pollingRef.current) {
          return;
        }

        if (Date.now() >= expiresAt) {
          finishSession(
            sessionId,
            "expired",
            "The device code has expired. Start a new authorization session.",
          );
          return;
        }

        pollingRef.current = true;

        const pollController = new AbortController();
        controllerRef.current = pollController;

        try {
          const tokenResponse = await fetch(TOKEN_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              grant_type: DEVICE_GRANT,
              device_code: data.device_code,
            }),
            signal: pollController.signal,
          });

          if (sessionRef.current !== sessionId) return;

          let result = {};

          try {
            result = await tokenResponse.json();
          } catch {
            result = {};
          }

          if (sessionRef.current !== sessionId) return;

          if (
            tokenResponse.ok &&
            typeof result.access_token === "string" &&
            result.access_token.length > 0
          ) {
            finishSession(
              sessionId,
              "success",
              "Device authorization completed successfully.",
            );
            return;
          }

          if (
            result.error === "authorization_pending" &&
            (tokenResponse.status === 400 || tokenResponse.status === 202)
          ) {
            updateSession(sessionId, {
              status: "pending",
              message: "Authorization is still pending. Checking again soon.",
              interval: currentInterval,
            });
          } else if (
            result.error === "slow_down" &&
            tokenResponse.status === 429
          ) {
            currentInterval += 5;

            updateSession(sessionId, {
              status: "pending",
              message: `The server requested slower polling. New interval: ${currentInterval} seconds.`,
              interval: currentInterval,
            });
          } else if (
            result.error === "access_denied" &&
            tokenResponse.status === 403
          ) {
            finishSession(sessionId, "denied", "Authorization was denied.");
            return;
          } else if (
            result.error === "expired_token" &&
            tokenResponse.status === 400
          ) {
            finishSession(
              sessionId,
              "expired",
              "The device code has expired. Start a new authorization session.",
            );
            return;
          } else if (tokenResponse.status >= 500) {
            updateSession(sessionId, {
              status: "pending",
              message: "Temporary server error. Retrying authorization.",
            });
          } else {
            finishSession(
              sessionId,
              "error",
              result.error_description ||
                result.error ||
                "The authorization server returned an unexpected response.",
            );
            return;
          }
        } catch (error) {
          if (sessionRef.current !== sessionId || error.name === "AbortError") {
            return;
          }

          updateSession(sessionId, {
            status: "pending",
            message: "Network error. Retrying authorization.",
          });
        } finally {
          if (sessionRef.current === sessionId) {
            pollingRef.current = false;
          }
        }

        if (sessionRef.current === sessionId && Date.now() < expiresAt) {
          schedulePoll(currentInterval);
        }
      };

      // RFC 8628 requires waiting for the interval before the first poll.
      schedulePoll(currentInterval);
    } catch (error) {
      if (sessionRef.current !== sessionId || error.name === "AbortError") {
        return;
      }

      finishSession(
        sessionId,
        "error",
        error.message || "Unable to start device authorization.",
      );
    }
  }, [clearSessionResources, finishSession, updateSession]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      sessionRef.current += 1;
      clearSessionResources();
    };
  }, [clearSessionResources]);

  const isTerminal = ["success", "denied", "expired", "error"].includes(
    state.status,
  );

  return (
    <main style={styles.page}>
      <section style={styles.card}>
        <div style={styles.eyebrow}>SECURE DEVICE LOGIN</div>

        <h1 style={styles.heading}>Authorize this device</h1>

        <p style={styles.description}>
          Connect your device using a verification code. Continue authorization
          in your browser or on another device.
        </p>

        {state.status === "idle" && (
          <p data-testid="authorization-status" style={styles.status}>
            {state.message}
          </p>
        )}

        {state.status === "requesting" && (
          <p
            data-testid="authorization-status"
            role="status"
            style={styles.status}
          >
            {state.message}
          </p>
        )}

        {state.userCode && (
          <div style={styles.codePanel}>
            <span style={styles.label}>Your device code</span>
            <strong data-testid="user-code" style={styles.code}>
              {state.userCode}
            </strong>
          </div>
        )}

        {state.verificationUri && (
          <a
            data-testid="verification-link"
            href={state.verificationUri}
            target="_blank"
            rel="noopener noreferrer"
            style={styles.link}
          >
            Open verification page
          </a>
        )}

        {state.status === "pending" && (
          <div style={styles.pollingPanel}>
            <p
              data-testid="authorization-status"
              role="status"
              style={styles.status}
            >
              {state.message}
            </p>

            <p style={styles.interval}>
              Polling interval:{" "}
              <strong data-testid="polling-interval">
                {state.interval} seconds
              </strong>
            </p>
          </div>
        )}

        {isTerminal && (
          <p
            data-testid="authorization-status"
            role="status"
            style={{
              ...styles.status,
              ...(state.status === "success"
                ? styles.success
                : state.status === "error"
                  ? styles.error
                  : styles.warning),
            }}
          >
            {state.message}
          </p>
        )}

        {state.status === "idle" ? (
          <button
            data-testid="start-authorization"
            type="button"
            onClick={startAuthorization}
            style={styles.button}
          >
            Start authorization
          </button>
        ) : null}

        {isTerminal && state.status !== "idle" && (
          <button
            data-testid="restart-authorization"
            type="button"
            onClick={startAuthorization}
            style={styles.button}
          >
            Start a new session
          </button>
        )}
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 24,
    background: "#101827",
    color: "#f8fafc",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 460,
    boxSizing: "border-box",
    padding: 32,
    borderRadius: 18,
    border: "1px solid #334155",
    background: "#182438",
    boxShadow: "0 24px 70px rgba(0,0,0,0.3)",
  },
  eyebrow: {
    color: "#93c5fd",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 2,
  },
  heading: {
    margin: "14px 0 10px",
    fontSize: 28,
    lineHeight: 1.2,
  },
  description: {
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.7,
    marginBottom: 26,
  },
  label: {
    display: "block",
    color: "#94a3b8",
    fontSize: 12,
    marginBottom: 10,
  },
  codePanel: {
    padding: 20,
    textAlign: "center",
    borderRadius: 12,
    background: "#0f172a",
    border: "1px solid #334155",
    marginBottom: 18,
  },
  code: {
    display: "block",
    fontSize: 30,
    letterSpacing: 4,
    color: "#f8fafc",
  },
  link: {
    display: "block",
    color: "#93c5fd",
    textAlign: "center",
    marginBottom: 22,
    textDecoration: "underline",
  },
  pollingPanel: {
    padding: 14,
    borderRadius: 10,
    background: "#0f172a",
    marginTop: 18,
  },
  status: {
    color: "#cbd5e1",
    fontSize: 14,
    lineHeight: 1.6,
  },
  interval: {
    color: "#94a3b8",
    fontSize: 12,
    marginBottom: 0,
  },
  success: {
    color: "#86efac",
  },
  warning: {
    color: "#fcd34d",
  },
  error: {
    color: "#fca5a5",
  },
  button: {
    width: "100%",
    border: 0,
    borderRadius: 9,
    padding: "13px 16px",
    marginTop: 20,
    background: "#2563eb",
    color: "#ffffff",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
};
