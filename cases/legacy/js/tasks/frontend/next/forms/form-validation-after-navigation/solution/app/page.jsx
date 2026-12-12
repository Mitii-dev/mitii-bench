"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "contact-form-state";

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
    errors.email = "Please enter a valid email address";
  }

  return errors;
}

export default function Page() {
  const [values, setValues] = useState(initialValues);
  const [submitted, setSubmitted] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        setValues({
          name: parsed.name || "",
          email: parsed.email || "",
        });

        setSubmitted(Boolean(parsed.submitted));
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }

    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;

    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...values, submitted }),
    );
  }, [values, submitted, restored]);

  const errors = submitted ? validate(values) : {};

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main>
      <h1>Contact Form</h1>

      <nav>
        <a href="/about">About</a>
      </nav>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            value={values.name}
            onChange={handleChange}
          />
          {errors.name && <p role="alert">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
          />
          {errors.email && <p role="alert">{errors.email}</p>}
        </div>

        <button type="submit">Submit</button>
      </form>
    </main>
  );
}
