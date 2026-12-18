import { useEffect, useState } from "react";

const initialValues = {
  name: "",
  email: "",
};

export function App() {
  const [values, setValues] = useState(initialValues);
  const [savedValues, setSavedValues] = useState(initialValues);
  const [page, setPage] = useState("form");
  const [showWarning, setShowWarning] = useState(false);

  const hasUnsavedChanges =
    values.name !== savedValues.name || values.email !== savedValues.email;

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSave = (event) => {
    event.preventDefault();
    setSavedValues({ ...values });
  };

  const navigateAway = (event) => {
    event.preventDefault();

    if (hasUnsavedChanges) {
      setShowWarning(true);
      return;
    }

    setPage("other");
  };

  if (page === "other") {
    return (
      <main>
        <h1>Other page</h1>
        <a href="/">Back to form</a>
      </main>
    );
  }

  return (
    <main>
      <h1>Profile Form</h1>

      <nav>
        <a href="/other" onClick={navigateAway}>
          Other page
        </a>
      </nav>

      <form onSubmit={handleSave}>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            value={values.name}
            onChange={updateField}
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={values.email}
            onChange={updateField}
          />
        </div>

        <button type="submit">Save</button>
      </form>

      {showWarning && (
        <div role="dialog" aria-labelledby="warning-title">
          <h2 id="warning-title">Unsaved changes</h2>
          <p>You have unsaved changes. Are you sure you want to leave?</p>

          <button type="button" onClick={() => setShowWarning(false)}>
            Stay
          </button>

          <button
            type="button"
            onClick={() => {
              setShowWarning(false);
              setPage("other");
            }}
          >
            Leave
          </button>
        </div>
      )}
    </main>
  );
}
