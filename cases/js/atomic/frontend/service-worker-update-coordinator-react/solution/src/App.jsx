import { useEffect, useRef, useState } from "react";

const styles = {
  page: {
    maxWidth: "760px",
    margin: "40px auto",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
    color: "#1f2937",
  },
  panel: {
    border: "1px solid #d1d5db",
    borderRadius: "12px",
    padding: "20px",
    marginTop: "20px",
  },
  heading: {
    marginTop: 0,
  },
  status: {
    padding: "10px 12px",
    borderRadius: "8px",
    background: "#f3f4f6",
    marginTop: "8px",
  },
  textarea: {
    width: "100%",
    minHeight: "140px",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #9ca3af",
    borderRadius: "8px",
    font: "inherit",
    resize: "vertical",
  },
  button: {
    border: 0,
    borderRadius: "8px",
    padding: "10px 16px",
    marginTop: "12px",
    marginRight: "8px",
    background: "#1d4ed8",
    color: "#ffffff",
    fontWeight: 600,
    cursor: "pointer",
  },
  disabledButton: {
    background: "#9ca3af",
    cursor: "not-allowed",
  },
  warning: {
    color: "#92400e",
    background: "#fef3c7",
    padding: "10px 12px",
    borderRadius: "8px",
  },
};

export function App() {
  const [registrationStatus, setRegistrationStatus] = useState(
    "Waiting to register service worker.",
  );
  const [updateStatus, setUpdateStatus] = useState(
    "No service-worker update detected.",
  );
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [workContent, setWorkContent] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [activationError, setActivationError] = useState("");

  const savedContentRef = useRef("");
  const dirtyRef = useRef(false);
  const controllerChangedRef = useRef(false);
  const reloadStartedRef = useRef(false);

  const reloadPage = () => {
    if (reloadStartedRef.current) {
      return;
    }

    reloadStartedRef.current = true;
    window.location.reload();
  };

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      setRegistrationStatus(
        "Service workers are not supported by this browser.",
      );
      return undefined;
    }

    const serviceWorkerContainer = navigator.serviceWorker;
    let disposed = false;
    let registration = null;

    const workerListeners = new Map();

    const detectWaitingWorker = (worker) => {
      if (
        !disposed &&
        worker?.state === "installed" &&
        serviceWorkerContainer.controller
      ) {
        setWaitingWorker(worker);
        setUpdateStatus("A new version is ready to install.");
        setActivationError("");
      }
    };

    const attachWorkerListener = (worker) => {
      if (!worker || workerListeners.has(worker)) {
        return;
      }

      const handleStateChange = () => {
        detectWaitingWorker(worker);

        if (worker.state === "redundant" && !disposed) {
          setUpdateStatus("The detected update is no longer available.");
          setWaitingWorker((current) => (current === worker ? null : current));
        }
      };

      worker.addEventListener("statechange", handleStateChange);
      workerListeners.set(worker, handleStateChange);

      handleStateChange();
    };

    const handleUpdateFound = () => {
      if (!registration) {
        return;
      }

      const installingWorker = registration.installing;

      if (installingWorker) {
        setUpdateStatus("A new service-worker version is installing.");
        attachWorkerListener(installingWorker);
      }
    };

    const handleControllerChange = () => {
      if (disposed) {
        return;
      }

      controllerChangedRef.current = true;

      if (dirtyRef.current) {
        setUpdateStatus(
          "The update is active. Save your work before the page reloads.",
        );
        return;
      }

      setUpdateStatus("The update is active. Reloading the page.");
      reloadPage();
    };

    serviceWorkerContainer.addEventListener(
      "controllerchange",
      handleControllerChange,
    );

    setRegistrationStatus("Registering service worker.");

    serviceWorkerContainer
      .register("/service-worker.js")
      .then((result) => {
        if (disposed) {
          return;
        }

        registration = result;
        setRegistrationStatus("Service worker registered successfully.");

        registration.addEventListener("updatefound", handleUpdateFound);

        if (registration.waiting) {
          detectWaitingWorker(registration.waiting);
        }

        if (registration.installing) {
          attachWorkerListener(registration.installing);
        }
      })
      .catch((error) => {
        if (!disposed) {
          setRegistrationStatus(
            `Service-worker registration failed: ${
              error?.message || "Unknown error"
            }`,
          );
        }
      });

    return () => {
      disposed = true;

      serviceWorkerContainer.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );

      registration?.removeEventListener("updatefound", handleUpdateFound);

      for (const [worker, listener] of workerListeners.entries()) {
        worker.removeEventListener("statechange", listener);
      }

      workerListeners.clear();
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!dirtyRef.current) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    };

    if (isDirty) {
      window.addEventListener("beforeunload", handleBeforeUnload);
    } else {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    }

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  const handleWorkChange = (event) => {
    const nextContent = event.target.value;
    const nextIsDirty = nextContent !== savedContentRef.current;

    setWorkContent(nextContent);
    setIsDirty(nextIsDirty);
    dirtyRef.current = nextIsDirty;
  };

  const handleSave = () => {
    savedContentRef.current = workContent;
    dirtyRef.current = false;
    setIsDirty(false);

    if (controllerChangedRef.current) {
      setUpdateStatus("Work saved. Reloading with the active update.");
      reloadPage();
      return;
    }

    setUpdateStatus((current) =>
      current === "No service-worker update detected."
        ? current
        : "Work saved. The update is ready when you activate it.",
    );
  };

  const handleActivateUpdate = () => {
    if (!waitingWorker || dirtyRef.current) {
      return;
    }

    setActivationError("");

    try {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
      setUpdateStatus("Update activation requested.");
    } catch (error) {
      setActivationError(
        error?.message || "Unable to activate the service-worker update.",
      );
    }
  };

  return (
    <main style={styles.page}>
      <h1>Service Worker Update Coordinator</h1>
      <p>
        Check for application updates and activate them without losing unsaved
        work.
      </p>

      <section style={styles.panel} aria-labelledby="registration-heading">
        <h2 id="registration-heading" style={styles.heading}>
          Service Worker
        </h2>

        <p
          data-testid="registration-status"
          role="status"
          style={styles.status}
        >
          {registrationStatus}
        </p>
      </section>

      <section style={styles.panel} aria-labelledby="update-heading">
        <h2 id="update-heading" style={styles.heading}>
          Application Update
        </h2>

        <p
          data-testid="update-status"
          role="status"
          aria-live="polite"
          style={styles.status}
        >
          {updateStatus}
        </p>

        {waitingWorker && (
          <p data-testid="update-available">
            A newer application version is available.
          </p>
        )}

        {activationError && (
          <p role="alert" style={styles.warning}>
            {activationError}
          </p>
        )}

        <button
          type="button"
          data-testid="activate-update"
          onClick={handleActivateUpdate}
          disabled={!waitingWorker || isDirty}
          style={{
            ...styles.button,
            ...(!waitingWorker || isDirty ? styles.disabledButton : {}),
          }}
        >
          Activate Update
        </button>
      </section>

      <section style={styles.panel} aria-labelledby="work-heading">
        <h2 id="work-heading" style={styles.heading}>
          Your Work
        </h2>

        <label htmlFor="work-content">Draft content</label>

        <textarea
          id="work-content"
          data-testid="work-content"
          value={workContent}
          onChange={handleWorkChange}
          placeholder="Enter work that should be protected during an update..."
          style={styles.textarea}
        />

        <p
          data-testid="unsaved-work"
          role="status"
          style={isDirty ? styles.warning : styles.status}
        >
          {isDirty ? "You have unsaved work." : "All work is saved."}
        </p>

        <button
          type="button"
          data-testid="save-work"
          onClick={handleSave}
          disabled={!isDirty}
          style={{
            ...styles.button,
            ...(!isDirty ? styles.disabledButton : {}),
          }}
        >
          Save Work
        </button>
      </section>
    </main>
  );
}
