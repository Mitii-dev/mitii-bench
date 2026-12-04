import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "onboarding-portal-progress";

const COUNTRIES = [
  "India",
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
  "Germany",
];

const ELIGIBLE_COUNTRIES = [
  "India",
  "United States",
  "Canada",
  "United Kingdom",
];

const INITIAL_DATA = {
  fullName: "",
  email: "",
  age: "",
  country: "",
  applicantType: "",
  businessName: "",
  registrationNumber: "",
};

const INITIAL_APPLICATION = {
  currentStep: "personal",
  data: INITIAL_DATA,
  completedSteps: [],
  completed: false,
};

const BASE_STEPS = [
  { id: "personal", label: "Personal details" },
  { id: "applicantType", label: "Applicant type" },
];

const FINAL_STEPS = [
  { id: "eligibility", label: "Eligibility" },
  { id: "review", label: "Review" },
];

function readSavedApplication() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !parsed.data ||
      typeof parsed.data !== "object" ||
      typeof parsed.currentStep !== "string"
    ) {
      return null;
    }

    return {
      ...INITIAL_APPLICATION,
      ...parsed,
      data: { ...INITIAL_DATA, ...parsed.data },
      completedSteps: Array.isArray(parsed.completedSteps)
        ? parsed.completedSteps
        : [],
    };
  } catch {
    return null;
  }
}

function getSteps(applicantType) {
  const steps = [...BASE_STEPS];

  if (applicantType === "Business") {
    steps.push({ id: "business", label: "Business details" });
  }

  return [...steps, ...FINAL_STEPS];
}

function validateStep(step, data) {
  const errors = {};

  if (step === "personal") {
    if (!data.fullName.trim()) {
      errors.fullName = "Full name is required.";
    }

    if (!data.email.trim()) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.email = "Enter a valid email address.";
    }

    const age = Number(data.age);
    if (!data.age.trim()) {
      errors.age = "Age is required.";
    } else if (!Number.isInteger(age) || age < 18) {
      errors.age = "You must be at least 18 years old.";
    }

    if (!data.country) {
      errors.country = "Select your country.";
    }
  }

  if (step === "applicantType" && !data.applicantType) {
    errors.applicantType = "Select an applicant type.";
  }

  if (step === "business") {
    if (!data.businessName.trim()) {
      errors.businessName = "Business name is required.";
    }

    if (!data.registrationNumber.trim()) {
      errors.registrationNumber = "Registration number is required.";
    }
  }

  return errors;
}

function checkEligibility(data) {
  const age = Number(data.age);
  const validAge = Number.isInteger(age) && age >= 18;
  const validCountry = ELIGIBLE_COUNTRIES.includes(data.country);

  return {
    eligible: validAge && validCountry,
    reasons: [
      ...(!validAge ? ["Applicants must be at least 18 years old."] : []),
      ...(!validCountry ? ["Your country is not currently supported."] : []),
    ],
  };
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f5f9",
    color: "#172033",
    padding: "36px 16px",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },
  shell: {
    width: "100%",
    maxWidth: 760,
    margin: "0 auto",
    background: "#ffffff",
    border: "1px solid #e2e7ef",
    borderRadius: 16,
    padding: 28,
    boxSizing: "border-box",
    boxShadow: "0 12px 36px rgba(25, 39, 65, 0.07)",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: 27,
    color: "#172033",
  },
  muted: {
    color: "#68758b",
    lineHeight: 1.5,
  },
  progressTrack: {
    height: 8,
    background: "#e8edf5",
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 12,
  },
  progressFill: {
    height: "100%",
    background: "#4263eb",
    borderRadius: 20,
    transition: "width 180ms ease",
  },
  stepList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    margin: "22px 0 28px",
  },
  stepPill: {
    padding: "7px 11px",
    borderRadius: 20,
    fontSize: 12,
    background: "#f0f2f7",
    color: "#68758b",
  },
  activeStep: {
    background: "#e8edff",
    color: "#2949c7",
    fontWeight: 700,
  },
  completedStep: {
    background: "#e5f6ed",
    color: "#167447",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    marginBottom: 18,
  },
  label: {
    fontWeight: 600,
    fontSize: 14,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #cbd3e0",
    borderRadius: 8,
    fontSize: 15,
    background: "#fff",
    color: "#172033",
  },
  error: {
    color: "#b42318",
    fontSize: 13,
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 28,
  },
  button: {
    border: 0,
    borderRadius: 8,
    padding: "11px 18px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
  primary: {
    background: "#4263eb",
    color: "#fff",
  },
  secondary: {
    background: "#edf0f6",
    color: "#26334a",
  },
  disabled: {
    opacity: 0.5,
    cursor: "not-allowed",
  },
  choice: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    border: "1px solid #d8deea",
    borderRadius: 9,
    padding: 14,
    marginBottom: 10,
    cursor: "pointer",
  },
  notice: {
    borderRadius: 9,
    padding: 14,
    lineHeight: 1.5,
    marginTop: 12,
  },
  reviewRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    borderBottom: "1px solid #edf0f5",
    padding: "11px 0",
  },
};

function Field({ label, error, children }) {
  return (
    <div style={styles.field}>
      <label
        style={{
          ...styles.label,
          display: "flex",
          flexDirection: "column",
          gap: 7,
        }}
      >
        {label}
        {children}
      </label>
      {error && <span style={styles.error}>{error}</span>}
    </div>
  );
}

function App() {
  const [savedApplication, setSavedApplication] =
    useState(readSavedApplication);
  const [application, setApplication] = useState(null);
  const [errors, setErrors] = useState({});

  const activeApplication = application;
  const data = activeApplication?.data ?? INITIAL_DATA;

  const steps = useMemo(
    () => getSteps(data.applicantType),
    [data.applicantType],
  );

  const currentIndex = activeApplication
    ? steps.findIndex((step) => step.id === activeApplication.currentStep)
    : -1;

  const progress = activeApplication
    ? activeApplication.completed
      ? 100
      : Math.round(
          (activeApplication.completedSteps.length / steps.length) * 100,
        )
    : 0;

  useEffect(() => {
    if (!activeApplication) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeApplication));
      setSavedApplication(activeApplication);
    } catch {
      // The current session remains usable if browser storage is unavailable.
    }
  }, [activeApplication]);

  function startNewApplication() {
    const fresh = {
      ...INITIAL_APPLICATION,
      data: { ...INITIAL_DATA },
      completedSteps: [],
    };

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Continue with an in-memory application if storage is unavailable.
    }

    setSavedApplication(null);
    setErrors({});
    setApplication(fresh);
  }

  function resumeApplication() {
    if (!savedApplication) return;

    setErrors({});
    setApplication({
      ...INITIAL_APPLICATION,
      ...savedApplication,
      data: { ...INITIAL_DATA, ...savedApplication.data },
    });
  }

  function updateField(field, value) {
    setApplication((current) => ({
      ...current,
      data: {
        ...current.data,
        [field]: value,
      },
    }));

    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function markStepComplete(stepId) {
    setApplication((current) => ({
      ...current,
      completedSteps: current.completedSteps.includes(stepId)
        ? current.completedSteps
        : [...current.completedSteps, stepId],
    }));
  }

  function goNext() {
    if (!activeApplication) return;

    const currentStep = activeApplication.currentStep;
    const validationErrors = validateStep(currentStep, data);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (currentStep === "eligibility" && !checkEligibility(data).eligible) {
      return;
    }

    const currentPosition = steps.findIndex((step) => step.id === currentStep);
    const nextStep = steps[currentPosition + 1];

    if (!nextStep) return;

    setErrors({});
    setApplication((current) => ({
      ...current,
      currentStep: nextStep.id,
      completedSteps: current.completedSteps.includes(currentStep)
        ? current.completedSteps
        : [...current.completedSteps, currentStep],
    }));
  }

  function goBack() {
    if (!activeApplication || currentIndex <= 0) return;

    const previousStep = steps[currentIndex - 1];

    setErrors({});
    setApplication((current) => ({
      ...current,
      currentStep: previousStep.id,
    }));
  }

  function submitApplication() {
    if (!activeApplication) return;

    const eligibility = checkEligibility(data);
    if (!eligibility.eligible) return;

    const requiredSteps = steps
      .filter((step) => step.id !== "review")
      .map((step) => step.id);

    const allStepsValid = requiredSteps.every(
      (stepId) => Object.keys(validateStep(stepId, data)).length === 0,
    );

    if (!allStepsValid) return;

    setApplication((current) => ({
      ...current,
      currentStep: "complete",
      completed: true,
      completedSteps: steps.map((step) => step.id),
    }));
  }

  function renderPersonalStep() {
    return (
      <section data-testid="step-personal">
        <h2>Personal details</h2>
        <p style={styles.muted}>Tell us a little about yourself.</p>

        <Field label="Full name" error={errors.fullName}>
          <input
            type="text"
            style={styles.input}
            value={data.fullName}
            onChange={(event) => updateField("fullName", event.target.value)}
            autoComplete="name"
          />
        </Field>

        <Field label="Email address" error={errors.email}>
          <input
            type="email"
            style={styles.input}
            value={data.email}
            onChange={(event) => updateField("email", event.target.value)}
            autoComplete="email"
          />
        </Field>

        <Field label="Age" error={errors.age}>
          <input
            type="number"
            min="0"
            style={styles.input}
            value={data.age}
            onChange={(event) => updateField("age", event.target.value)}
          />
        </Field>

        <Field label="Country" error={errors.country}>
          <select
            style={styles.input}
            value={data.country}
            onChange={(event) => updateField("country", event.target.value)}
          >
            <option value="">Select your country</option>
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </Field>
      </section>
    );
  }

  function renderApplicantTypeStep() {
    return (
      <section data-testid="step-applicant-type">
        <h2>Applicant type</h2>
        <p style={styles.muted}>
          Choose the type of application you are making.
        </p>

        {["Individual", "Business"].map((type) => (
          <label key={type} style={styles.choice}>
            <input
              type="radio"
              name="applicantType"
              value={type}
              checked={data.applicantType === type}
              onChange={() => updateField("applicantType", type)}
            />
            <span>{type}</span>
          </label>
        ))}

        {errors.applicantType && (
          <p style={styles.error}>{errors.applicantType}</p>
        )}
      </section>
    );
  }

  function renderBusinessStep() {
    return (
      <section data-testid="step-business">
        <h2>Business details</h2>
        <p style={styles.muted}>Provide your business registration details.</p>

        <Field label="Business name" error={errors.businessName}>
          <input
            style={styles.input}
            value={data.businessName}
            onChange={(event) =>
              updateField("businessName", event.target.value)
            }
          />
        </Field>

        <Field
          label="Business registration number"
          error={errors.registrationNumber}
        >
          <input
            style={styles.input}
            value={data.registrationNumber}
            onChange={(event) =>
              updateField("registrationNumber", event.target.value)
            }
          />
        </Field>
      </section>
    );
  }

  function renderEligibilityStep() {
    const result = checkEligibility(data);

    return (
      <section data-testid="step-eligibility">
        <h2>Eligibility check</h2>
        <p style={styles.muted}>
          We use your age and country to check whether you can continue.
        </p>

        <div
          data-testid="eligibility-result"
          role="status"
          style={{
            ...styles.notice,
            background: result.eligible ? "#e8f7ee" : "#fff0ee",
            color: result.eligible ? "#176b3a" : "#a12b20",
          }}
        >
          <strong>
            {result.eligible ? "You are eligible." : "You are not eligible."}
          </strong>

          {result.reasons.length > 0 && (
            <ul>
              {result.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  function renderReviewStep() {
    const reviewItems = [
      ["Full name", data.fullName],
      ["Email", data.email],
      ["Age", data.age],
      ["Country", data.country],
      ["Applicant type", data.applicantType],
    ];

    if (data.applicantType === "Business") {
      reviewItems.push(
        ["Business name", data.businessName],
        ["Registration number", data.registrationNumber],
      );
    }

    return (
      <section data-testid="step-review">
        <h2>Review your application</h2>
        <p style={styles.muted}>
          Check your details before submitting your application.
        </p>

        <div>
          {reviewItems.map(([label, value]) => (
            <div key={label} style={styles.reviewRow}>
              <strong>{label}</strong>
              <span>{value || "—"}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  function renderCompletionStep() {
    return (
      <section data-testid="completion-status">
        <div
          style={{
            ...styles.notice,
            background: "#e8f7ee",
            color: "#176b3a",
          }}
        >
          <h2>Application completed</h2>
          <p>Your onboarding application has been submitted successfully.</p>
          <strong>Completion status: Complete</strong>
          <p>Applicant: {data.fullName}</p>
          <p>Applicant type: {data.applicantType}</p>
          <p>Completed steps: {activeApplication.completedSteps.length}</p>
        </div>
      </section>
    );
  }

  function renderCurrentStep() {
    switch (activeApplication.currentStep) {
      case "personal":
        return renderPersonalStep();
      case "applicantType":
        return renderApplicantTypeStep();
      case "business":
        return renderBusinessStep();
      case "eligibility":
        return renderEligibilityStep();
      case "review":
        return renderReviewStep();
      case "complete":
        return renderCompletionStep();
      default:
        return renderPersonalStep();
    }
  }

  if (!activeApplication) {
    return (
      <main style={styles.page}>
        <div style={styles.shell} data-testid="onboarding-portal">
          <h1 style={styles.heading}>Welcome to onboarding</h1>
          <p style={styles.muted}>
            Complete a few guided steps to submit your onboarding application.
            Your progress is saved automatically.
          </p>

          {savedApplication && (
            <div style={{ ...styles.notice, background: "#f0f4ff" }}>
              <strong>
                {savedApplication.completed
                  ? "A completed application was found."
                  : "You have an application in progress."}
              </strong>
              <p style={styles.muted}>
                {savedApplication.completed
                  ? "You can reopen your completed application."
                  : "Resume where you left off or start a new application."}
              </p>
              <button
                type="button"
                data-testid="resume-application"
                style={{ ...styles.button, ...styles.primary }}
                onClick={resumeApplication}
              >
                {savedApplication.completed
                  ? "View completed application"
                  : "Resume application"}
              </button>
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <button
              type="button"
              data-testid="start-new-application"
              style={{ ...styles.button, ...styles.secondary }}
              onClick={startNewApplication}
            >
              Start new application
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isComplete = activeApplication.completed;
  const isEligible = checkEligibility(data).eligible;
  const isLastStep = activeApplication.currentStep === "review";

  return (
    <main style={styles.page}>
      <div style={styles.shell} data-testid="onboarding-portal">
        <h1 style={styles.heading}>Onboarding application</h1>
        <p style={styles.muted}>
          Complete each step to submit your application. Your progress is saved
          automatically.
        </p>

        <div data-testid="step-progress" aria-label="Application progress">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>
              {isComplete
                ? "Completed"
                : `Step ${currentIndex + 1} of ${steps.length}`}
            </span>
            <span>{progress}%</span>
          </div>
          <div style={styles.progressTrack}>
            <div
              style={{
                ...styles.progressFill,
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        <nav aria-label="Onboarding steps" style={styles.stepList}>
          {steps.map((step, index) => {
            const complete = activeApplication.completedSteps.includes(step.id);
            const active = step.id === activeApplication.currentStep;

            return (
              <span
                key={step.id}
                style={{
                  ...styles.stepPill,
                  ...(complete ? styles.completedStep : {}),
                  ...(active ? styles.activeStep : {}),
                }}
                aria-current={active ? "step" : undefined}
              >
                {index + 1}. {step.label}
              </span>
            );
          })}
        </nav>

        {renderCurrentStep()}

        {!isComplete && (
          <div style={styles.actions}>
            <button
              type="button"
              data-testid="back-button"
              style={{
                ...styles.button,
                ...styles.secondary,
                ...(currentIndex <= 0 ? styles.disabled : {}),
              }}
              disabled={currentIndex <= 0}
              onClick={goBack}
            >
              Back
            </button>

            {isLastStep ? (
              <button
                type="button"
                data-testid="submit-application"
                style={{
                  ...styles.button,
                  ...styles.primary,
                  ...(!isEligible ? styles.disabled : {}),
                }}
                disabled={!isEligible}
                onClick={submitApplication}
              >
                Submit application
              </button>
            ) : (
              <button
                type="button"
                data-testid="continue-button"
                style={{
                  ...styles.button,
                  ...styles.primary,
                  ...(activeApplication.currentStep === "eligibility" &&
                  !isEligible
                    ? styles.disabled
                    : {}),
                }}
                disabled={
                  activeApplication.currentStep === "eligibility" && !isEligible
                }
                onClick={goNext}
              >
                Continue
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export { App };
