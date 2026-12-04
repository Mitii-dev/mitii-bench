import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const STORAGE_KEY = "onboarding-portal-progress";

function startApplication() {
  render(<App />);
  fireEvent.click(screen.getByTestId("start-new-application"));
}

function completePersonalDetails(container, overrides = {}) {
  const values = {
    fullName: "Jordan Lee",
    email: "jordan@example.com",
    age: "28",
    country: "India",
    ...overrides,
  };

  fireEvent.change(container.querySelector('input[type="text"]'), {
    target: { value: values.fullName },
  });
  fireEvent.change(container.querySelector('input[type="email"]'), {
    target: { value: values.email },
  });
  fireEvent.change(container.querySelector('input[type="number"]'), {
    target: { value: values.age },
  });
  fireEvent.change(container.querySelector("select"), {
    target: { value: values.country },
  });
}

function chooseApplicantType(type) {
  fireEvent.click(screen.getByRole("radio", { name: type }));
}

describe("Onboarding Portal", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("renders the welcome screen and starts a new application", () => {
    startApplication();

    expect(screen.getByTestId("onboarding-portal")).toBeInTheDocument();
    expect(screen.getByTestId("step-personal")).toBeInTheDocument();
    expect(screen.getByTestId("step-progress")).toBeInTheDocument();
  });

  it("validates required personal details and email format", () => {
    startApplication();

    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByText("Full name is required.")).toBeInTheDocument();
    expect(screen.getByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Age is required.")).toBeInTheDocument();
    expect(screen.getByText("Select your country.")).toBeInTheDocument();
  });

  it("rejects an invalid email and applicants under 18", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container, {
      email: "not-an-email",
      age: "17",
    });

    fireEvent.click(screen.getByTestId("continue-button"));

    expect(
      screen.getByText("Enter a valid email address."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You must be at least 18 years old."),
    ).toBeInTheDocument();
  });

  it("follows the individual path and skips business details", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("step-eligibility")).toBeInTheDocument();
    expect(screen.queryByTestId("step-business")).not.toBeInTheDocument();
  });

  it("requires an applicant type before continuing", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByText("Select an applicant type.")).toBeInTheDocument();
  });

  it("requires business details on the business path", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Business");
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("step-business")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByText("Business name is required.")).toBeInTheDocument();
    expect(
      screen.getByText("Registration number is required."),
    ).toBeInTheDocument();
  });

  it("shows an eligible result for an adult in a supported country", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("eligibility-result")).toHaveTextContent(
      "You are eligible.",
    );
  });

  it("blocks an applicant from an unsupported country", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container, { country: "Australia" });
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("eligibility-result")).toHaveTextContent(
      "You are not eligible.",
    );
    expect(screen.getByTestId("continue-button")).toBeDisabled();
  });

  it("allows an eligible individual to review and submit an application", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));
    fireEvent.click(screen.getByTestId("continue-button"));

    expect(screen.getByTestId("step-review")).toBeInTheDocument();
    expect(screen.getByText("Jordan Lee")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("submit-application"));

    expect(screen.getByTestId("completion-status")).toHaveTextContent(
      "Application completed",
    );
    expect(screen.getByTestId("completion-status")).toHaveTextContent(
      "Completion status: Complete",
    );
  });

  it("saves progress and offers the option to resume after reload", async () => {
    const firstRender = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    const input = firstRender.container.querySelector('input[type="text"]');
    fireEvent.change(input, { target: { value: "Jordan Lee" } });

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      expect(saved.data.fullName).toBe("Jordan Lee");
    });

    firstRender.unmount();
    render(<App />);

    expect(screen.getByTestId("resume-application")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("resume-application"));

    expect(screen.getByTestId("step-personal")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Jordan Lee")).toBeInTheDocument();
  });

  it("starts a fresh application and discards saved progress", async () => {
    const firstRender = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    fireEvent.change(
      firstRender.container.querySelector('input[type="text"]'),
      { target: { value: "Old Applicant" } },
    );

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });

    firstRender.unmount();
    render(<App />);

    fireEvent.click(screen.getByTestId("start-new-application"));

    expect(screen.getByTestId("step-personal")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Old Applicant")).not.toBeInTheDocument();
  });

  it("supports navigating back without losing entered information", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));

    fireEvent.click(screen.getByTestId("back-button"));

    expect(screen.getByTestId("step-applicant-type")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Individual" })).toBeChecked();
  });

  it("persists the completed application and allows it to be reopened", () => {
    const { container, unmount } = render(<App />);
    fireEvent.click(screen.getByTestId("start-new-application"));

    completePersonalDetails(container);
    fireEvent.click(screen.getByTestId("continue-button"));

    chooseApplicantType("Individual");
    fireEvent.click(screen.getByTestId("continue-button"));
    fireEvent.click(screen.getByTestId("continue-button"));
    fireEvent.click(screen.getByTestId("submit-application"));

    expect(screen.getByTestId("completion-status")).toBeInTheDocument();

    unmount();
    render(<App />);

    fireEvent.click(screen.getByTestId("resume-application"));

    expect(screen.getByTestId("completion-status")).toBeInTheDocument();
  });
});
