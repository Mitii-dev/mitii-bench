"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function ContactForm() {
  const searchParams = useSearchParams();

  const [name, setName] = useState(searchParams.get("name") || "");
  const [email, setEmail] = useState(searchParams.get("email") || "");

  return (
    <main>
      <h1>Contact Form</h1>

      <form>
        <div>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      </form>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading form...</p>}>
      <ContactForm />
    </Suspense>
  );
}
