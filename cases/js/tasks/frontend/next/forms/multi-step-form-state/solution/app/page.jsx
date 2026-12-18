"use client";

import { useState } from "react";

export default function Page() {
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  return (
    <main>
      <h1>Contact Form</h1>

      {step === 1 ? (
        <section>
          <div>
            <label htmlFor="name">Name</label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
            />
          </div>
        </section>
      ) : (
        <section>
          <div>
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
            />
          </div>
        </section>
      )}

      <div>
        <button type="button" onClick={() => setStep(1)} disabled={step === 1}>
          Back
        </button>

        <button type="button" onClick={() => setStep(2)} disabled={step === 2}>
          Next
        </button>
      </div>
    </main>
  );
}
