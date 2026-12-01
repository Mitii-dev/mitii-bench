import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "form-workflow-react";
const AUTOSAVE_DELAY = 500;
const INITIAL_VALUES = {
  businessName: "",
  businessType: "",
  companySize: "",
  fullName: "",
  email: "",
  phone: "",
};

const FIELD_LABELS = {
  businessName: "Business name",
  businessType: "Business type",
  companySize: "Company size",
  fullName: "Full name",
  email: "Email address",
  phone: "Phone number",
};

const FIELD_IDS = {
  businessName: "business-name",
  businessType: "business-type",
  companySize: "company-size",
  fullName: "full-name",
  email: "email",
  phone: "phone",
};

const STEPS = [
  {
    title: "Business Details",
    fields: ["businessName", "businessType", "companySize"],
  },
  {
    title: "Contact Details",
    fields: ["fullName", "email", "phone"],
  },
  { title: "Review & Submit", fields: [] },
];

const styles = {
  app: {
    minHeight: "100vh",
    padding: 24,
    background: "#10141e",
    color: "#e8edf5",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: { maxWidth: 850, margin: "0 auto" },
  panel: {
    padding: 22,
    background: "#1a2130",
    border: "1px solid #344056",
    borderRadius: 12,
    marginBottom: 16,
  },
  label: {
    display: "block",
    fontSize: 14,
    fontWeight: 600,
    marginBottom: 7,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 11,
    color: "#edf2fa",
    background: "#111825",
    border: "1px solid #46536b",
    borderRadius: 7,
    fontSize: 14,
  },
  button: {
    padding: "10px 15px",
    borderRadius: 7,
    border: "1px solid #53627c",
    background: "#29354a",
    color: "#f0f3fa",
    cursor: "pointer",
  },
  primary: {
    background: "#7058d8",
    borderColor: "#927df0",
  },
  danger: {
    background: "#542b35",
    borderColor: "#9b5261",
  },
  muted: { color: "#a5b1c4", fontSize: 13 },
  error: { color: "#ff9b9b", fontSize: 13 },
  success: { color: "#82d9a8", fontSize: 13 },
  field: { marginBottom: 18 },
};

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function validateEmailAvailability(email) {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      if (email.toLowerCase() === "taken@example.com") {
        resolve("This email address is already registered.");
      } else {
        resolve("");
      }
    }, 300);
  });
}

function validateField(name, value) {
  const normalized = String(value ?? "").trim();

  if (!normalized) return `${FIELD_LABELS[name]} is required.`;

  if (name === "email" && !isValidEmail(normalized)) {
    return "Enter a valid email address.";
  }

  if (name === "phone") {
    const digits = normalized.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return "Phone number must contain 7–15 digits.";
    }
  }

  return "";
}

function validateStep(step, values) {
  const errors = {};

  STEPS[step].fields.forEach((field) => {
    const error = validateField(field, values[field]);
    if (error) errors[field] = error;
  });

  return errors;
}

function readDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const draft = JSON.parse(raw);

    if (
      !draft ||
      typeof draft !== "object" ||
      !draft.values ||
      typeof draft.values !== "object"
    ) {
      return null;
    }

    const values = { ...INITIAL_VALUES };

    Object.keys(INITIAL_VALUES).forEach((key) => {
      if (typeof draft.values[key] === "string") {
        values[key] = draft.values[key];
      }
    });

    const attachments = Array.isArray(draft.attachments)
      ? draft.attachments
          .filter(
            (file) =>
              file &&
              typeof file.name === "string" &&
              typeof file.size === "number",
          )
          .map((file) => ({
            id: String(file.id || `${file.name}-${file.size}`),
            name: file.name,
            size: file.size,
            type: String(file.type || ""),
          }))
      : [];

    return { values, attachments };
  } catch {
    return null;
  }
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Field({ name, value, error, onChange, onBlur, inputRef, children }) {
  const id = FIELD_IDS[name];
  const errorId = `${id}-error`;

  return (
    <div style={styles.field}>
      <label htmlFor={id} style={styles.label}>
        {FIELD_LABELS[name]}
      </label>
      {children ? (
        children
      ) : (
        <input
          ref={inputRef}
          id={id}
          data-testid={id}
          style={{
            ...styles.input,
            ...(error ? { borderColor: "#d96d78" } : {}),
          }}
          value={value}
          onChange={(event) => onChange(name, event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
      )}
      {error && (
        <div id={errorId} style={styles.error} role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

export function App() {
  const [values, setValues] = useState({ ...INITIAL_VALUES });
  const [attachments, setAttachments] = useState([]);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [emailStatus, setEmailStatus] = useState("");
  const [emailChecking, setEmailChecking] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState("Not saved");
  const [recoveryDraft, setRecoveryDraft] = useState(null);
  const [recoveryDecision, setRecoveryDecision] = useState(false);
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [submissionStatus, setSubmissionStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [submitted, setSubmitted] = useState(false);
  const submitLock = useRef(false);

  const emailRequest = useRef(0);
  const emailTimer = useRef(null);
  const fieldRefs = useRef({});
  const submitRequest = useRef(0);

  const dirty = useMemo(
    () =>
      !submitted &&
      JSON.stringify({ values, attachments }) !==
        JSON.stringify({ values: INITIAL_VALUES, attachments: [] }),
    [values, attachments, submitted],
  );

  const allErrors = useMemo(() => {
    const result = { ...errors };

    if (emailStatus) result.email = emailStatus;

    return result;
  }, [errors, emailStatus]);

  const errorEntries = Object.entries(allErrors).filter(([, message]) =>
    Boolean(message),
  );

  useEffect(() => {
    const draft = readDraft();

    if (draft) {
      setRecoveryDraft(draft);
    } else {
      setRecoveryDecision(true);
    }
  }, []);

  useEffect(() => {
    if (!dirty || !recoveryDecision || submitting) return undefined;

    setAutosaveStatus("Unsaved changes");

    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            values,
            attachments,
            updatedAt: new Date().toISOString(),
          }),
        );
        setAutosaveStatus("Saved");
      } catch {
        setAutosaveStatus("Save failed");
      }
    }, AUTOSAVE_DELAY);

    return () => window.clearTimeout(timer);
  }, [values, attachments, dirty, recoveryDecision, submitting]);

  useEffect(() => {
    if (!dirty) return undefined;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [dirty]);

  useEffect(
    () => () => {
      emailRequest.current += 1;
      submitRequest.current += 1;
      if (emailTimer.current) window.clearTimeout(emailTimer.current);
    },
    [],
  );

  const updateField = (name, value) => {
    setSubmitted(false);
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setSubmissionStatus("");

    if (name === "email") {
      emailRequest.current += 1;
      if (emailTimer.current) window.clearTimeout(emailTimer.current);
      setEmailChecking(false);
      setEmailStatus("");
    }
  };

  const checkEmail = async (value) => {
    const email = value.trim();

    if (!email) {
      setEmailStatus("");
      setEmailChecking(false);
      return "";
    }

    if (!isValidEmail(email)) {
      setEmailStatus("Enter a valid email address.");
      setEmailChecking(false);
      return "Enter a valid email address.";
    }

    const requestId = ++emailRequest.current;
    setEmailChecking(true);
    setEmailStatus("");

    const result = await validateEmailAvailability(email);

    if (requestId !== emailRequest.current) return "";

    setEmailChecking(false);
    setEmailStatus(result);
    return result;
  };

  const handleEmailBlur = () => {
    if (emailTimer.current) {
      window.clearTimeout(emailTimer.current);
      emailTimer.current = null;
    }

    void checkEmail(values.email);
  };

  const focusFirstError = (nextErrors) => {
    const firstField = Object.keys(nextErrors).find(
      (field) => nextErrors[field],
    );

    if (firstField) {
      fieldRefs.current[firstField]?.focus();
    }
  };

  const continueStep = async () => {
    const currentStep = step;
    const currentValues = { ...values };
    const nextErrors = validateStep(currentStep, currentValues);

    if (currentStep === 1 && !nextErrors.email) {
      const checkedEmail = currentValues.email.trim();
      const availabilityError = await checkEmail(checkedEmail);

      if (values.email.trim() !== checkedEmail || step !== currentStep) {
        return;
      }

      if (availabilityError) {
        nextErrors.email = availabilityError;
      }
    }

    setErrors((current) => ({ ...current, ...nextErrors }));

    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstError(nextErrors);
      return;
    }

    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const previousStep = () => {
    setStep((current) => Math.max(0, current - 1));
  };

  const handleAttachments = (event) => {
    setSubmitted(false);
    const files = Array.from(event.target.files || []);
    const acceptedTypes = ["application/pdf", "image/png", "image/jpeg"];
    const validFiles = [];
    const rejected = [];

    files.forEach((file) => {
      const extensionAllowed = /\.(pdf|png|jpe?g)$/i.test(file.name);
      const typeAllowed =
        acceptedTypes.includes(file.type) || (!file.type && extensionAllowed);

      if (!typeAllowed) {
        rejected.push(`${file.name}: unsupported file type`);
      } else if (file.size > 5 * 1024 * 1024) {
        rejected.push(`${file.name}: file exceeds 5 MB`);
      } else {
        validFiles.push({
          id: `${file.name}-${file.size}-${file.lastModified}`,
          name: file.name,
          size: file.size,
          type: file.type,
        });
      }
    });

    setAttachments((current) => {
      const existing = new Set(current.map((file) => file.id));
      return [
        ...current,
        ...validFiles.filter((file) => !existing.has(file.id)),
      ];
    });

    setAttachmentError(rejected.join("; "));
    event.target.value = "";
  };

  const removeAttachment = (id) => {
    setSubmitted(false);
    setAttachments((current) => current.filter((file) => file.id !== id));
  };

  const recoverDraft = () => {
    setSubmitted(false);
    if (!recoveryDraft) return;

    setValues(recoveryDraft.values);
    setAttachments(recoveryDraft.attachments);
    setRecoveryDraft(null);
    setRecoveryDecision(true);
    setAutosaveStatus("Draft recovered");
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // The form remains usable if storage is unavailable.
    }

    setRecoveryDraft(null);
    setRecoveryDecision(true);
    setAutosaveStatus("Not saved");
  };

  const confirmReset = () => {
    setValues({ ...INITIAL_VALUES });
    setAttachments([]);
    setErrors({});
    setEmailStatus("");
    setEmailChecking(false);
    setAttachmentError("");
    setSubmissionStatus("");
    setStep(0);
    setShowResetConfirmation(false);
    setAutosaveStatus("Not saved");
    setSubmitted(false);
    setRecoveryDraft(null);
    setRecoveryDecision(true);

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      setAutosaveStatus("Save failed");
    }
  };

  const submitForm = async (event) => {
    event.preventDefault();

    if (submitLock.current) return;

    submitLock.current = true;

    let requestId = null;

    try {
      const businessErrors = validateStep(0, values);
      const contactErrors = validateStep(1, values);
      const nextErrors = { ...businessErrors, ...contactErrors };

      if (!nextErrors.email) {
        const availabilityError = await checkEmail(values.email);

        if (availabilityError) {
          nextErrors.email = availabilityError;
        }
      }

      setErrors(nextErrors);

      // Stop submission when client-side validation fails.
      if (Object.values(nextErrors).some(Boolean)) {
        const hasBusinessErrors =
          nextErrors.businessName ||
          nextErrors.businessType ||
          nextErrors.companySize;

        setStep(hasBusinessErrors ? 0 : 1);
        focusFirstError(nextErrors);
        return;
      }

      requestId = ++submitRequest.current;

      setSubmitting(true);
      setSubmissionStatus("Submitting…");

      // Simulate server request.
      await new Promise((resolve) => window.setTimeout(resolve, 400));

      // Ignore stale or cancelled requests.
      if (requestId !== submitRequest.current) return;

      // Simulate server-side validation failure.
      if (values.email.trim().toLowerCase() === "server-error@example.com") {
        const serverErrors = {
          email: "The server could not accept this email address.",
        };

        setErrors((current) => ({ ...current, ...serverErrors }));
        setStep(1);
        setSubmissionStatus("Submission failed. Review the errors.");
        fieldRefs.current.email?.focus();

        return;
      }

      // Successful submission.
      setSubmitted(true);
      setSubmissionStatus("Form submitted successfully.");
      setAutosaveStatus("Saved");

      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Submission success does not depend on localStorage availability.
      }
    } catch (error) {
      setSubmissionStatus("Submission failed. Please try again.");
    } finally {
      submitLock.current = false;

      if (requestId === null || requestId === submitRequest.current) {
        setSubmitting(false);
      }
    }
  };

  const confirmLeave = () => {
    setShowLeaveConfirmation(false);
    setSubmissionStatus("You chose to leave the form.");
  };

  const renderField = (name, type = "text") => (
    <Field
      key={name}
      name={name}
      value={values[name]}
      error={allErrors[name]}
      onChange={updateField}
      onBlur={name === "email" ? handleEmailBlur : undefined}
      inputRef={(element) => {
        fieldRefs.current[name] = element;
      }}
    >
      {name === "businessType" || name === "companySize" ? (
        <select
          id={FIELD_IDS[name]}
          data-testid={FIELD_IDS[name]}
          style={styles.input}
          value={values[name]}
          onChange={(event) => updateField(name, event.target.value)}
          aria-invalid={Boolean(allErrors[name])}
          aria-describedby={
            allErrors[name] ? `${FIELD_IDS[name]}-error` : undefined
          }
          ref={(element) => {
            fieldRefs.current[name] = element;
          }}
        >
          <option value="">Select {FIELD_LABELS[name].toLowerCase()}</option>
          {(name === "businessType"
            ? ["Technology", "Retail", "Healthcare", "Finance", "Other"]
            : ["1–10", "11–50", "51–200", "201–500", "500+"]
          ).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={FIELD_IDS[name]}
          data-testid={FIELD_IDS[name]}
          type={type}
          style={{
            ...styles.input,
            ...(allErrors[name] ? { borderColor: "#d96d78" } : {}),
          }}
          value={values[name]}
          onChange={(event) => updateField(name, event.target.value)}
          onBlur={name === "email" ? handleEmailBlur : undefined}
          aria-invalid={Boolean(allErrors[name])}
          aria-describedby={
            allErrors[name] ? `${FIELD_IDS[name]}-error` : undefined
          }
          ref={(element) => {
            fieldRefs.current[name] = element;
          }}
        />
      )}
    </Field>
  );

  return (
    <main style={styles.app}>
      <div style={styles.container} data-testid="form-workflow">
        <header style={{ marginBottom: 20 }}>
          <h1 style={{ marginBottom: 5 }}>Business Registration</h1>
          <p style={styles.muted}>
            Complete the form to register your business.
          </p>
        </header>

        {recoveryDraft && !recoveryDecision && (
          <section
            style={styles.panel}
            data-testid="draft-recovery"
            aria-labelledby="draft-recovery-title"
          >
            <h2 id="draft-recovery-title">Saved draft found</h2>
            <p style={styles.muted}>
              A previous draft is available. Would you like to continue where
              you left off?
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                data-testid="recover-draft-button"
                style={{ ...styles.button, ...styles.primary }}
                onClick={recoverDraft}
              >
                Recover Draft
              </button>
              <button
                type="button"
                data-testid="discard-draft-button"
                style={styles.button}
                onClick={discardDraft}
              >
                Discard Draft
              </button>
            </div>
          </section>
        )}

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong data-testid="step-indicator">
                Step {step + 1} of {STEPS.length}: {STEPS[step].title}
              </strong>
              <div style={styles.muted}>
                {STEPS.map((item, index) => (
                  <span key={item.title}>
                    {index > 0 ? " → " : ""}
                    <span
                      style={{
                        color: index === step ? "#b7a6ff" : "#9ba8bc",
                        fontWeight: index === step ? 700 : 400,
                      }}
                    >
                      {item.title}
                    </span>
                  </span>
                ))}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div
                data-testid="autosave-status"
                style={
                  autosaveStatus === "Saved" ? styles.success : styles.muted
                }
                aria-live="polite"
              >
                {autosaveStatus}
              </div>
              {dirty && (
                <div data-testid="dirty-indicator" style={styles.error}>
                  Unsaved changes
                </div>
              )}
            </div>
          </div>
        </section>

        {errorEntries.length > 0 && (
          <section
            style={{ ...styles.panel, borderColor: "#a65361" }}
            data-testid="error-summary"
            aria-labelledby="error-summary-title"
            role="alert"
          >
            <h2 id="error-summary-title" style={styles.error}>
              There are {errorEntries.length} errors to fix
            </h2>
            <ul>
              {errorEntries.map(([field, message]) => (
                <li key={field}>
                  <button
                    type="button"
                    onClick={() => {
                      const fieldStep = STEPS.findIndex((item) =>
                        item.fields.includes(field),
                      );
                      if (fieldStep >= 0) setStep(fieldStep);
                      window.setTimeout(
                        () => fieldRefs.current[field]?.focus(),
                        0,
                      );
                    }}
                    style={{
                      border: 0,
                      padding: 0,
                      background: "transparent",
                      color: "#ffaaaa",
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                  >
                    {FIELD_LABELS[field]}: {message}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form onSubmit={submitForm} noValidate>
          <section style={styles.panel}>
            {step === 0 && (
              <>
                <h2>Business Details</h2>
                {renderField("businessName")}
                {renderField("businessType")}
                {renderField("companySize")}
              </>
            )}

            {step === 1 && (
              <>
                <h2>Contact Details</h2>
                {renderField("fullName")}
                {renderField("email", "email")}
                {emailChecking && (
                  <p
                    data-testid="email-validation-status"
                    style={styles.muted}
                    aria-live="polite"
                  >
                    Checking email availability…
                  </p>
                )}
                {!emailChecking && (
                  <p
                    data-testid="email-validation-status"
                    style={emailStatus ? styles.error : styles.muted}
                    aria-live="polite"
                  >
                    {emailStatus || "Email availability will be checked."}
                  </p>
                )}
                {renderField("phone", "tel")}
              </>
            )}

            {step === 2 && (
              <>
                <h2>Review & Submit</h2>
                <dl>
                  {Object.entries(FIELD_LABELS).map(([key, label]) => (
                    <div
                      key={key}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(130px, 1fr) 2fr",
                        gap: 12,
                        padding: "9px 0",
                        borderBottom: "1px solid #344056",
                      }}
                    >
                      <dt style={styles.muted}>{label}</dt>
                      <dd style={{ margin: 0 }}>
                        {values[key] || "Not provided"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <h3>Attachments</h3>
                {attachments.length ? (
                  <ul>
                    {attachments.map((file) => (
                      <li key={file.id}>
                        {file.name} — {formatFileSize(file.size)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={styles.muted}>No attachments selected.</p>
                )}
              </>
            )}

            {step !== 2 && (
              <>
                <div style={{ marginTop: 12 }}>
                  <label htmlFor="attachment-input" style={styles.label}>
                    Attachments (PDF, PNG, JPG, JPEG; max 5 MB each)
                  </label>
                  <input
                    id="attachment-input"
                    data-testid="attachment-input"
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    onChange={handleAttachments}
                  />
                  {attachmentError && (
                    <p
                      data-testid="attachment-error"
                      role="alert"
                      style={styles.error}
                    >
                      {attachmentError}
                    </p>
                  )}
                  <ul data-testid="attachment-list">
                    {attachments.map((file) => (
                      <li key={file.id} style={{ marginTop: 7 }}>
                        {file.name} ({formatFileSize(file.size)})
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          style={{ ...styles.button, marginLeft: 8 }}
                          onClick={() => removeAttachment(file.id)}
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
                marginTop: 24,
              }}
            >
              <button
                type="button"
                data-testid="previous-button"
                style={styles.button}
                disabled={step === 0}
                onClick={previousStep}
              >
                Previous
              </button>

              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  data-testid="continue-button"
                  style={{ ...styles.button, ...styles.primary }}
                  onClick={continueStep}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  data-testid="submit-button"
                  style={{ ...styles.button, ...styles.primary }}
                  disabled={submitting}
                >
                  {submitting ? "Submitting…" : "Submit Form"}
                </button>
              )}
            </div>
          </section>
        </form>

        <section style={styles.panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              data-testid="reset-button"
              style={{ ...styles.button, ...styles.danger }}
              onClick={() => setShowResetConfirmation(true)}
            >
              Reset Form
            </button>
            <button
              type="button"
              data-testid="leave-button"
              style={styles.button}
              onClick={() => {
                if (dirty) setShowLeaveConfirmation(true);
                else setSubmissionStatus("You can safely leave the form.");
              }}
            >
              Leave Form
            </button>
          </div>
        </section>

        {showLeaveConfirmation && (
          <section
            style={styles.panel}
            data-testid="leave-confirmation"
            role="alertdialog"
            aria-labelledby="leave-title"
            aria-describedby="leave-description"
          >
            <h2 id="leave-title">Leave with unsaved changes?</h2>
            <p id="leave-description" style={styles.muted}>
              Your changes may not be saved. Are you sure you want to leave?
            </p>
            <button
              type="button"
              data-testid="confirm-leave-button"
              style={{ ...styles.button, ...styles.danger }}
              onClick={confirmLeave}
            >
              Leave Anyway
            </button>
            <button
              type="button"
              data-testid="cancel-leave-button"
              style={{ ...styles.button, marginLeft: 8 }}
              onClick={() => setShowLeaveConfirmation(false)}
            >
              Stay
            </button>
          </section>
        )}

        {showResetConfirmation && (
          <section
            style={styles.panel}
            data-testid="reset-confirmation"
            role="alertdialog"
            aria-labelledby="reset-title"
          >
            <h2 id="reset-title">Reset this form?</h2>
            <p style={styles.muted}>
              This will clear all entered values, attachments, and the saved
              draft.
            </p>
            <button
              type="button"
              data-testid="confirm-reset-button"
              style={{ ...styles.button, ...styles.danger }}
              onClick={confirmReset}
            >
              Confirm Reset
            </button>
            <button
              type="button"
              data-testid="cancel-reset-button"
              style={{ ...styles.button, marginLeft: 8 }}
              onClick={() => setShowResetConfirmation(false)}
            >
              Cancel
            </button>
          </section>
        )}

        <div
          data-testid="submission-status"
          role="status"
          aria-live="polite"
          style={
            submissionStatus.includes("success")
              ? styles.success
              : submissionStatus.includes("failed")
                ? styles.error
                : styles.muted
          }
        >
          {submissionStatus}
        </div>
      </div>
    </main>
  );
}
