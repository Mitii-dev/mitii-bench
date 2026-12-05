import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

class MockSpeechRecognition {
  static instance;

  constructor() {
    this.lang = "";
    this.continuous = false;
    this.interimResults = false;
    this.maxAlternatives = 1;

    MockSpeechRecognition.instance = this;
  }

  start() {
    this.onstart?.();
  }

  stop() {
    this.onend?.();
  }

  emitResult(transcript) {
    this.onresult?.({
      results: [
        [
          {
            transcript,
            confidence: 0.99,
          },
        ],
      ],
    });
  }

  emitError(error) {
    this.onerror?.({ error });
  }
}

function renderApp() {
  render(<App />);

  return {
    countSection: screen.getByRole("region", {
      name: "Current count",
    }),
    commandInput: screen.getByRole("textbox", {
      name: "Enter a command",
    }),
    submitButton: screen.getByRole("button", {
      name: "Run command",
    }),
  };
}

function submitTextCommand(input, command) {
  fireEvent.change(input, {
    target: { value: command },
  });

  fireEvent.click(screen.getByRole("button", { name: "Run command" }));
}

describe("Speech Command Interface", () => {
  beforeEach(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      writable: true,
      value: MockSpeechRecognition,
    });

    delete window.webkitSpeechRecognition;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });

  describe("initial interface", () => {
    it("renders the main interface and initial count", () => {
      const { countSection } = renderApp();

      expect(
        screen.getByRole("heading", {
          name: "Speech Command Panel",
        }),
      ).toBeTruthy();

      expect(within(countSection).getByText("0")).toBeTruthy();

      expect(
        screen.getByRole("heading", {
          name: "Voice recognition",
        }),
      ).toBeTruthy();

      expect(
        screen.getByRole("heading", {
          name: "Text command fallback",
        }),
      ).toBeTruthy();
    });

    it("displays the initial recognition status", () => {
      renderApp();

      expect(screen.getByText("Idle")).toBeTruthy();
    });
  });

  describe("typed commands", () => {
    it("increases the count", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "increase count");

      expect(within(countSection).getByText("1")).toBeTruthy();
      expect(screen.getByText("Count increased.")).toBeTruthy();
    });

    it("decreases the count", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "increase count");
      submitTextCommand(commandInput, "decrease count");

      expect(within(countSection).getByText("0")).toBeTruthy();
      expect(screen.getByText("Count decreased.")).toBeTruthy();
    });

    it("does not allow the count to become negative", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "decrease count");

      expect(within(countSection).getByText("0")).toBeTruthy();
    });

    it("resets the count to zero", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "increase count");
      submitTextCommand(commandInput, "increase count");
      submitTextCommand(commandInput, "reset count");

      expect(within(countSection).getByText("0")).toBeTruthy();
      expect(screen.getByText("Count reset to zero.")).toBeTruthy();
    });

    it("handles commands without case sensitivity", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "INCREASE COUNT");

      expect(within(countSection).getByText("1")).toBeTruthy();
    });

    it("handles surrounding whitespace and trailing punctuation", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "  Increase Count!  ");

      expect(within(countSection).getByText("1")).toBeTruthy();
    });

    it("shows feedback for an unsupported command", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "open settings");

      expect(within(countSection).getByText("0")).toBeTruthy();

      expect(screen.getByText(/Command not recognized/)).toBeTruthy();
    });

    it("does not execute an empty command", () => {
      const { countSection, commandInput } = renderApp();

      submitTextCommand(commandInput, "   ");

      expect(within(countSection).getByText("0")).toBeTruthy();
      expect(
        screen.getByText("Enter a command before submitting."),
      ).toBeTruthy();
    });

    it("clears the input after submitting a command", () => {
      const { commandInput } = renderApp();

      submitTextCommand(commandInput, "increase count");

      expect(commandInput.value).toBe("");
    });
  });

  describe("theme commands", () => {
    it("toggles the theme using the theme button", () => {
      renderApp();

      const themeButton = screen.getByRole("button", {
        name: "Toggle color theme",
      });

      fireEvent.click(themeButton);

      expect(themeButton.textContent).toBe("Light theme");
    });

    it("toggles the theme using a text command", () => {
      const { commandInput } = renderApp();

      submitTextCommand(commandInput, "toggle theme");

      expect(
        screen.getByRole("button", {
          name: "Toggle color theme",
        }).textContent,
      ).toBe("Light theme");

      expect(screen.getByText("Theme changed.")).toBeTruthy();
    });
  });

  describe("help commands", () => {
    it("displays available commands when requested", () => {
      const { commandInput } = renderApp();

      submitTextCommand(commandInput, "show help");

      expect(screen.getByText('"increase count"')).toBeTruthy();
      expect(screen.getByText('"decrease count"')).toBeTruthy();
      expect(screen.getByText('"reset count"')).toBeTruthy();
      expect(screen.getByText('"toggle theme"')).toBeTruthy();
      expect(screen.getByText('"show help"')).toBeTruthy();
    });

    it("allows the command list to be hidden", () => {
      renderApp();

      fireEvent.click(screen.getByRole("button", { name: "Show commands" }));

      expect(screen.getByText('"increase count"')).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Hide commands" }));

      expect(screen.queryByText('"increase count"')).toBeNull();
    });
  });

  describe("speech recognition", () => {
    it("starts speech recognition", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      expect(screen.getByText("Listening")).toBeTruthy();
      expect(MockSpeechRecognition.instance).toBeTruthy();
    });

    it("configures recognition for a single final result", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      const recognition = MockSpeechRecognition.instance;

      expect(recognition.lang).toBe("en-US");
      expect(recognition.continuous).toBe(false);
      expect(recognition.interimResults).toBe(false);
      expect(recognition.maxAlternatives).toBe(1);
    });

    it("executes a recognized voice command", () => {
      const { countSection } = renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      MockSpeechRecognition.instance.emitResult("increase count");

      expect(within(countSection).getByText("1")).toBeTruthy();
      expect(screen.getByText("increase count")).toBeTruthy();
      expect(screen.getByText("Count increased.")).toBeTruthy();
    });

    it("executes a recognized reset command", () => {
      const { countSection } = renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      MockSpeechRecognition.instance.emitResult("reset count");

      expect(within(countSection).getByText("0")).toBeTruthy();
    });

    it("stops speech recognition", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Stop speech recognition" }),
      );

      expect(screen.getByText("Idle")).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "Start speech recognition" })
          .disabled,
      ).toBe(false);
    });

    it("handles microphone permission denial", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      MockSpeechRecognition.instance.emitError("not-allowed");

      expect(screen.getByText(/Microphone permission was denied/)).toBeTruthy();

      expect(screen.getByText("Error")).toBeTruthy();
    });

    it("handles the absence of detected speech", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      MockSpeechRecognition.instance.emitError("no-speech");

      expect(
        screen.getByText("No speech was detected. Please try again."),
      ).toBeTruthy();
    });

    it("handles a missing microphone", () => {
      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      MockSpeechRecognition.instance.emitError("audio-capture");

      expect(screen.getByText(/No microphone was found/)).toBeTruthy();
    });

    it("uses the webkit speech recognition fallback", () => {
      delete window.SpeechRecognition;

      window.webkitSpeechRecognition = MockSpeechRecognition;

      renderApp();

      fireEvent.click(
        screen.getByRole("button", { name: "Start speech recognition" }),
      );

      expect(screen.getByText("Listening")).toBeTruthy();
    });

    it("keeps text commands available when speech recognition is unsupported", () => {
      delete window.SpeechRecognition;

      renderApp();

      expect(
        screen.getByText(/Speech recognition is unavailable/),
      ).toBeTruthy();

      const input = screen.getByRole("textbox", {
        name: "Enter a command",
      });

      submitTextCommand(input, "increase count");

      expect(screen.getByText("Count increased.")).toBeTruthy();
    });
  });

  describe("message handling", () => {
    it("clears the transcript and feedback messages", () => {
      const { commandInput } = renderApp();

      submitTextCommand(commandInput, "increase count");

      expect(screen.getByText("increase count")).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Clear messages" }));

      expect(screen.getByText("No command yet")).toBeTruthy();
      expect(screen.getByText("Messages cleared.")).toBeTruthy();
    });
  });
});
