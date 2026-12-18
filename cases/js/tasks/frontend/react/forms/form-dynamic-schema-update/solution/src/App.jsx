import { useState } from "react";

const schemas = {
  personal: [
    { name: "Name", type: "text" },
    { name: "Age", type: "number" },
  ],
  contact: [
    { name: "Email", type: "email" },
    { name: "Phone", type: "tel" },
  ],
};

export function App() {
  const [selectedSchema, setSelectedSchema] = useState("personal");
  const [values, setValues] = useState({});

  const fields = schemas[selectedSchema];

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  }

  return (
    <main>
      <h1>Dynamic Form</h1>

      <div>
        <button type="button" onClick={() => setSelectedSchema("personal")}>
          Personal Details
        </button>

        <button type="button" onClick={() => setSelectedSchema("contact")}>
          Contact Details
        </button>
      </div>

      <form>
        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name}>{field.name}</label>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              value={values[field.name] ?? ""}
              onChange={handleChange}
            />
          </div>
        ))}
      </form>
    </main>
  );
}
