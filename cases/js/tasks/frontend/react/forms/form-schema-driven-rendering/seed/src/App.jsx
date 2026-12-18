
import React from "react";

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
  return (
    <main>
      <h1>{formConfig.title}</h1>
      <p>{formConfig.description}</p>

      <form data-testid="generated-form">
        
        <button type="submit" data-testid="submit-button">
          Submit
        </button>
      </form>
      <div data-testid="submission-result" />
    </main>
  );
}
