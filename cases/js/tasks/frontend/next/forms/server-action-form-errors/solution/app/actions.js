"use server";

import { redirect } from "next/navigation";

export async function submitContactForm(formData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();

  const errors = new URLSearchParams();

  if (!name) {
    errors.set("nameError", "Name is required");
  }

  if (!email) {
    errors.set("emailError", "Email is required");
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.set("emailError", "Enter a valid email address");
  }

  const errorQuery = errors.toString();

  if (errorQuery) {
    redirect(`/?${errorQuery}`);
  }

  redirect("/?success=1");
}
