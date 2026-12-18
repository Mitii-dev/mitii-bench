import { useEffect, useState } from "react";

const getStorageKey = (category) => `contact:${category}`;

export function saveContact(contact) {
  const { category } = contact;

  const storageKey =
    category === "Electrician"
      ? `contacts:${category}`
      : getStorageKey(category);

  localStorage.setItem(storageKey, JSON.stringify(contact));
}

export function getContact(category) {
  const savedContact = localStorage.getItem(getStorageKey(category));

  return savedContact ? JSON.parse(savedContact) : null;
}

const INITIAL_FORM = {
  name: "",
  phone: "",
  email: "",
  category: "Electrician",
};

export function App() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const savedContact = getContact("Electrician");

    if (savedContact) {
      setForm(savedContact);
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setStatus("");

    try {
      saveContact(form);

      const savedContact = getContact(form.category);

      if (!savedContact) {
        throw new Error("No contact found after save");
      }

      setForm(savedContact);
      setStatus(`Contact saved: ${savedContact.name}`);
    } catch (error) {
      setStatus(error.message);
    }
  };

  return (
    <form data-testid="contact-form" onSubmit={handleSubmit}>
      <label>
        Name
        <input
          data-testid="contact-name"
          name="name"
          value={form.name}
          onChange={handleChange}
        />
      </label>

      <label>
        Phone
        <input
          data-testid="contact-phone"
          name="phone"
          value={form.phone}
          onChange={handleChange}
        />
      </label>

      <label>
        Email
        <input
          data-testid="contact-email"
          name="email"
          value={form.email}
          onChange={handleChange}
        />
      </label>

      <label>
        Category
        <select
          data-testid="contact-category"
          name="category"
          value={form.category}
          onChange={handleChange}
        >
          <option value="Carpenter">Carpenter</option>
          <option value="Electrician">Electrician</option>
          <option value="Plumber">Plumber</option>
        </select>
      </label>

      <button data-testid="contact-submit" type="submit">
        Save Contact
      </button>

      <p data-testid="contact-status" role="status">
        {status}
      </p>
    </form>
  );
}
