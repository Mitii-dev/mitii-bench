"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "contact-form-progress";

const initialValues = {
  name: "",
  email: "",
};

export default function Page() {
  const [values, setValues] = useState(initialValues);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);

        setValues({
          name: typeof parsed.name === "string" ? parsed.name : "",
          email: typeof parsed.email === "string" ? parsed.email : "",
        });
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }

    setLoaded(true);
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    const updatedValues = {
      ...values,
      [name]: value,
    };

    setValues(updatedValues);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedValues));
    } catch {
    }
  }

  if (!loaded) {
    return <main>Loading form...</main>;
  }

  return (
    <main>
      <h1>Contact Form</h1>

      <form>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            value={values.name}
            onChange={handleChange}
          />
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
        </div>
      </form>
    </main>
  );
}
