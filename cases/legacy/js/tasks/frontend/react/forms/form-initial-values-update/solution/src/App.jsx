import { useEffect, useState } from "react";

const contacts = [
  {
    name: "Alex Smith",
    email: "alex@example.com",
    phone: "9876543210",
  },
  {
    name: "Jordan Lee",
    email: "jordan@example.com",
    phone: "9123456780",
  },
];

function ContactForm({ initialValues }) {
  const [values, setValues] = useState(initialValues);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  }

  return (
    <form>
      <label htmlFor="name">Name</label>
      <input
        id="name"
        name="name"
        value={values.name}
        onChange={handleChange}
      />

      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        value={values.email}
        onChange={handleChange}
      />

      <label htmlFor="phone">Phone</label>
      <input
        id="phone"
        name="phone"
        type="tel"
        value={values.phone}
        onChange={handleChange}
      />
    </form>
  );
}

export function App() {
  const [contactIndex, setContactIndex] = useState(0);

  return (
    <main>
      <h1>Contact Form</h1>

      <ContactForm initialValues={contacts[contactIndex]} />

      <button
        type="button"
        onClick={() =>
          setContactIndex((current) => (current + 1) % contacts.length)
        }
      >
        Load next contact
      </button>
    </main>
  );
}
