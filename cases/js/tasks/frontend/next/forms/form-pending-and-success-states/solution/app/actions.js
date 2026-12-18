"use server";

export async function submitForm(previousState, formData) {
  const email = String(formData.get("email") || "").trim();

  await new Promise((resolve) => setTimeout(resolve, 800));

  if (email === "fail@example.com") {
    return {
      status: "error",
      message: "Something went wrong. Please try again.",
    };
  }

  return {
    status: "success",
    message: "Submission successful",
  };
}
