import { submitContactForm } from "./actions";

export default function Page({ searchParams }) {
  const { nameError, emailError, success } = searchParams || {};

  return (
    <main>
      <h1>Contact Form</h1>

      <form action={submitContactForm} noValidate>
        <div>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" type="text" />
          {nameError && <p>{nameError}</p>}
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" />
          {emailError && <p>{emailError}</p>}
        </div>

        <button type="submit">Submit</button>
      </form>

      {success && <p>Form submitted successfully</p>}
    </main>
  );
}
