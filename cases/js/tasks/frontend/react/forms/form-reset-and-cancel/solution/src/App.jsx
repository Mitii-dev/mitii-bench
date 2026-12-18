import { useState } from "react";

const initialValues = {
  name: "",
  email: "",
};

function validate(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = "Name is required";
  }

  if (!values.email.trim()) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address";
  }

  return errors;
}

export function App() {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [success, setSuccess] = useState(false);

  const errors = validate(values);

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess(false);
  }

  function handleBlur(event) {
    const { name } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    setSubmitted(true);
    setTouched({ name: true, email: true });

    if (Object.keys(errors).length === 0) {
      setSuccess(true);
    } else {
      setSuccess(false);
    }
  }

  function handleReset() {
    setValues(initialValues);
    setTouched({});
    setSubmitted(false);
    setSuccess(false);
  }

  return (
    <main>
      <h1>Contact Form</h1>

      <form data-testid="reset-form" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            data-testid="reset-name"
            name="name"
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean((touched.name || submitted) && errors.name)}
          />
          {(touched.name || submitted) && errors.name && (
            <p role="alert">{errors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            data-testid="reset-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean((touched.email || submitted) && errors.email)}
          />
          {(touched.email || submitted) && errors.email && (
            <p role="alert">{errors.email}</p>
          )}
        </div>

        <button type="submit" data-testid="reset-submit">
          Submit
        </button>

        <button type="button" data-testid="reset-button" onClick={handleReset}>
          Reset
        </button>

        {success && <p>Form submitted successfully</p>}
      </form>
    </main>
  );
}
