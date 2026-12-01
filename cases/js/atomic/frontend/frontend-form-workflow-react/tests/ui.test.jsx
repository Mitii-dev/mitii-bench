import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "form-workflow-react";

function fillBusinessDetails() {
  fireEvent.change(screen.getByTestId("business-name"), {
    target: { value: "Acme Solutions" },
  });
  fireEvent.change(screen.getByTestId("business-type"), {
    target: { value: "Technology" },
  });
  fireEvent.change(screen.getByTestId("company-size"), {
    target: { value: "11–50" },
  });
}

function fillContactDetails(email = "owner@example.com") {
  fireEvent.change(screen.getByTestId("full-name"), {
    target: { value: "Alex Morgan" },
  });
  fireEvent.change(screen.getByTestId("email"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByTestId("phone"), {
    target: { value: "+1 555 123 4567" },
  });
}

async function reachReviewStep(email = "owner@example.com") {
  fillBusinessDetails();
  fireEvent.click(screen.getByTestId("continue-button"));

  await screen.findByTestId("full-name");
  fillContactDetails(email);

  fireEvent.blur(screen.getByTestId("email"));

  await waitFor(() => {
    expect(screen.getByTestId("email-validation-status")).not.toHaveTextContent(
      /checking/i,
    );
  });

  if (email === "taken@example.com") {
    expect(screen.getByTestId("email-validation-status")).toHaveTextContent(
      "This email address is already registered.",
    );
    return;
  }

  fireEvent.click(screen.getByTestId("continue-button"));

  await waitFor(() => {
    expect(screen.getByTestId("step-indicator")).toHaveTextContent(
      /Step\s*3\s*of\s*3/,
    );
  });

  expect(screen.getByTestId("submit-button")).toBeInTheDocument();
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Form Workflow", () => {
  it("renders the first step and workflow controls", () => {
    render(<App />);

    expect(screen.getByTestId("form-workflow")).toBeInTheDocument();
    expect(screen.getByTestId("step-indicator")).toHaveTextContent(
      "Step 1 of 3",
    );
    expect(screen.getByTestId("business-name")).toBeInTheDocument();
    expect(screen.getByTestId("business-type")).toBeInTheDocument();
    expect(screen.getByTestId("company-size")).toBeInTheDocument();
    expect(screen.getByTestId("reset-button")).toBeInTheDocument();
  });

  it("prevents progression when required business fields are empty", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("step-indicator")).toHaveTextContent(
      "Step 1 of 3",
    );
    expect(screen.getByTestId("error-summary")).toBeInTheDocument();
    expect(screen.getByTestId("business-name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("moves between steps while preserving entered values", async () => {
    render(<App />);

    fillBusinessDetails();
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(await screen.findByTestId("email")).toBeInTheDocument();

    fillContactDetails();
    fireEvent.click(screen.getByTestId("previous-button"));

    expect(screen.getByTestId("business-name")).toHaveValue("Acme Solutions");

    fireEvent.click(screen.getByTestId("continue-button"));

    expect(await screen.findByTestId("email")).toHaveValue("owner@example.com");
  });

  it("validates email asynchronously and rejects an unavailable address", async () => {
    render(<App />);

    fillBusinessDetails();
    fireEvent.click(screen.getByTestId("continue-button"));

    const email = await screen.findByTestId("email");

    fireEvent.change(email, {
      target: { value: "taken@example.com" },
    });
    fireEvent.blur(email);

    await waitFor(() => {
      expect(screen.getByTestId("email-validation-status")).toHaveTextContent(
        "This email address is already registered.",
      );
    });

    expect(screen.getByTestId("email")).toHaveAttribute("aria-invalid", "true");
  });

  it("rejects malformed email addresses", async () => {
    render(<App />);

    fillBusinessDetails();
    fireEvent.click(screen.getByTestId("continue-button"));

    const email = await screen.findByTestId("email");

    fireEvent.change(email, {
      target: { value: "not-an-email" },
    });
    fireEvent.blur(email);

    expect(screen.getByTestId("email-validation-status")).toHaveTextContent(
      "Enter a valid email address.",
    );

    expect(screen.getByTestId("email")).toHaveAttribute("aria-invalid", "true");
  });

  it("does not let an older email validation result overwrite newer input", async () => {
    render(<App />);

    fillBusinessDetails();
    fireEvent.click(screen.getByTestId("continue-button"));

    const email = await screen.findByTestId("email");

    fireEvent.change(email, {
      target: { value: "taken@example.com" },
    });
    fireEvent.blur(email);

    fireEvent.change(email, {
      target: { value: "new@example.com" },
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
    });

    expect(screen.getByTestId("email")).toHaveValue("new@example.com");
    expect(
      screen.queryByText("This email address is already registered."),
    ).not.toBeInTheDocument();
  });

  it("autosaves changes to localStorage after 500ms", async () => {
    render(<App />);

    fillBusinessDetails();

    await waitFor(
      () => {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        expect(saved.values.businessName).toBe("Acme Solutions");
      },
      { timeout: 1500 },
    );

    expect(screen.getByTestId("autosave-status")).toHaveTextContent("Saved");
  });

  it("offers recovery when a saved draft exists", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        values: {
          businessName: "Recovered Company",
          businessType: "Technology",
          companySize: "11–50",
          fullName: "Sam Lee",
          email: "sam@example.com",
          phone: "1234567890",
        },
        attachments: [],
      }),
    );

    render(<App />);

    expect(await screen.findByTestId("draft-recovery")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("recover-draft-button"));

    expect(screen.getByTestId("business-name")).toHaveValue(
      "Recovered Company",
    );
    expect(screen.queryByTestId("draft-recovery")).not.toBeInTheDocument();
  });

  it("discards an existing draft and starts with empty values", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        values: { ...INITIAL_VALUES_FOR_TEST, businessName: "Old Company" },
        attachments: [],
      }),
    );

    render(<App />);

    expect(await screen.findByTestId("draft-recovery")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("discard-draft-button"));

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(screen.getByTestId("business-name")).toHaveValue("");
  });

  it("handles malformed saved draft data without crashing", async () => {
    localStorage.setItem(STORAGE_KEY, "{invalid-json");

    render(<App />);

    expect(screen.getByTestId("form-workflow")).toBeInTheDocument();
    expect(screen.getByTestId("business-name")).toBeInTheDocument();
    expect(screen.queryByTestId("draft-recovery")).not.toBeInTheDocument();
  });

  it("shows a leave confirmation when the form is dirty", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "Acme" },
    });

    expect(screen.getByTestId("dirty-indicator")).toHaveTextContent(
      "Unsaved changes",
    );

    fireEvent.click(screen.getByTestId("leave-button"));

    expect(screen.getByTestId("leave-confirmation")).toBeInTheDocument();
  });

  it("allows the user to cancel leaving the form", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "Acme" },
    });

    fireEvent.click(screen.getByTestId("leave-button"));
    fireEvent.click(screen.getByTestId("cancel-leave-button"));

    expect(screen.queryByTestId("leave-confirmation")).not.toBeInTheDocument();
    expect(screen.getByTestId("business-name")).toHaveValue("Acme");
  });

  it("requires confirmation before resetting and preserves data on cancel", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "Acme" },
    });

    fireEvent.click(screen.getByTestId("reset-button"));

    expect(screen.getByTestId("reset-confirmation")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("cancel-reset-button"));

    expect(screen.getByTestId("business-name")).toHaveValue("Acme");
  });

  it("clears form values and saved draft after confirmed reset", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("business-name"), {
      target: { value: "Acme" },
    });

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ values: {}, attachments: [] }),
    );

    fireEvent.click(screen.getByTestId("reset-button"));
    fireEvent.click(screen.getByTestId("confirm-reset-button"));

    expect(screen.getByTestId("business-name")).toHaveValue("");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(screen.queryByTestId("reset-confirmation")).not.toBeInTheDocument();
  });

  it("accepts a supported attachment and allows removing it", () => {
    render(<App />);

    const file = new File(["sample pdf"], "contract.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByTestId("attachment-input"), {
      target: { files: [file] },
    });

    expect(screen.getByTestId("attachment-list")).toHaveTextContent(
      "contract.pdf",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Remove contract.pdf" }),
    );

    expect(screen.getByTestId("attachment-list")).not.toHaveTextContent(
      "contract.pdf",
    );
  });

  it("rejects unsupported attachment types", () => {
    render(<App />);

    const file = new File(["script"], "script.exe", {
      type: "application/octet-stream",
    });

    fireEvent.change(screen.getByTestId("attachment-input"), {
      target: { files: [file] },
    });

    expect(screen.getByTestId("attachment-error")).toHaveTextContent(
      "unsupported file type",
    );
    expect(screen.getByTestId("attachment-list")).not.toHaveTextContent(
      "script.exe",
    );
  });

  it("rejects attachments larger than 5 MB", () => {
    render(<App />);

    const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByTestId("attachment-input"), {
      target: { files: [file] },
    });

    expect(screen.getByTestId("attachment-error")).toHaveTextContent(
      "file exceeds 5 MB",
    );
    expect(screen.getByTestId("attachment-list")).not.toHaveTextContent(
      "large.pdf",
    );
  });

  it("shows a server field error and preserves entered values", async () => {
    render(<App />);

    await reachReviewStep("server-error@example.com");

    fireEvent.click(screen.getByTestId("submit-button"));

    expect(
      await screen.findByText(
        "The server could not accept this email address.",
        {},
        { timeout: 2000 },
      ),
    ).toBeInTheDocument();

    expect(screen.getByTestId("email")).toHaveValue("server-error@example.com");
    expect(screen.getByTestId("error-summary")).toBeInTheDocument();
    expect(screen.getByTestId("submission-status")).toHaveTextContent(
      "Submission failed",
    );
  });

  it("submits a valid form successfully and clears its saved draft", async () => {
    render(<App />);

    await reachReviewStep();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ values: {}, attachments: [] }),
    );

    fireEvent.click(screen.getByTestId("submit-button"));

    expect(
      await screen.findByText(
        "Form submitted successfully.",
        {},
        {
          timeout: 2000,
        },
      ),
    ).toBeInTheDocument();

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

const INITIAL_VALUES_FOR_TEST = {
  businessName: "",
  businessType: "",
  companySize: "",
  fullName: "",
  email: "",
  phone: "",
};
