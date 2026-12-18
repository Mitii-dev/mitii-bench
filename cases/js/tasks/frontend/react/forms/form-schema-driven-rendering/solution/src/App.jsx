import React, { useState } from "react";

const formConfig = {
  title: "User Registration",
  description: "Enter your details to register.",
  fields: [
    {
      name: "fullName",
      label: "Full Name",
      type: "text",
      required: true,
      placeholder: "Enter your full name",
    },
    {
      name: "email",
      label: "Email Address",
      type: "email",
      required: true,
      placeholder: "Enter your email",
    },
    {
      name: "age",
      label: "Age",
      type: "number",
      required: false,
      placeholder: "Enter your age",
    },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: ["Developer", "Designer", "Tester"],
    },
  ],
};

export function App() {
  const [formData, setFormData] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (name, value) => {
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
    setSubmitted(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <main>
      <h1>{formConfig.title}</h1>
      <p>{formConfig.description}</p>

      <form data-testid="generated-form" onSubmit={handleSubmit}>
        {formConfig.fields.map((field) => (
          <div key={field.name} data-testid={`field-${field.name}`}>
            <label htmlFor={field.name}>
              {field.label}
              {field.required && " *"}
            </label>

            {field.type === "select" ? (
              <select
                id={field.name}
                name={field.name}
                data-testid={`input-${field.name}`}
                required={field.required}
                value={formData[field.name] || ""}
                onChange={(event) =>
                  handleChange(field.name, event.target.value)
                }
              >
                <option value="">Select {field.label}</option>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                data-testid={`input-${field.name}`}
                required={field.required}
                placeholder={field.placeholder}
                value={formData[field.name] || ""}
                onChange={(event) =>
                  handleChange(field.name, event.target.value)
                }
              />
            )}
          </div>
        ))}

        <button type="submit" data-testid="submit-button">
          Submit
        </button>
      </form>

      {submitted && (
        <div data-testid="submission-result">
          <h2>Registration Submitted</h2>
          <pre>{JSON.stringify(formData, null, 2)}</pre>
        </div>
      )}
    </main>
  );
}
