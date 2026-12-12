"use client";

import { useFormState, useFormStatus } from "react-dom";
import { submitForm } from "./actions";

const initialState = {
  status: "idle",
  message: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? "Submitting..." : "Submit"}
    </button>
  );
}

export default function Page() {
  const [state, formAction] = useFormState(submitForm, initialState);

  return (
    <main>
      <h1>Contact Form</h1>

      <form action={formAction}>
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" />
        </div>

        <SubmitButton />
      </form>

      {state.message && <p role="status">{state.message}</p>}
    </main>
  );
}
