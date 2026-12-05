import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { App } from "../src/App.jsx";

function setup() {
  render(<App />);
}

function activate(id) {
  fireEvent.click(screen.getByTestId(`activate-plugin-${id}`));
}

function deactivate(id) {
  fireEvent.click(screen.getByTestId(`deactivate-plugin-${id}`));
}

function status(id) {
  return screen.getByTestId(`plugin-status-${id}`).textContent;
}

describe("Dynamic Plugin Registry", () => {
  beforeEach(() => {
    setup();
  });

  it("registers the initial plugins", () => {
    expect(screen.getByTestId("plugin-count")).toHaveTextContent("4");
    expect(screen.getByTestId("plugin-card-notes-plugin")).toBeInTheDocument();
    expect(
      screen.getByTestId("plugin-card-analytics-plugin"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("plugin-card-export-plugin")).toBeInTheDocument();
    expect(screen.getByTestId("plugin-card-faulty-plugin")).toBeInTheDocument();
  });

  it("activates a plugin when its required capability is granted", async () => {
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });

    expect(
      screen.queryByTestId("plugin-error-notes-plugin"),
    ).not.toBeInTheDocument();
  });

  it("blocks activation when a required capability is revoked", async () => {
    fireEvent.click(screen.getByTestId("capability-toggle-storage"));
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Blocked");
    });

    expect(screen.getByTestId("plugin-error-notes-plugin")).toHaveTextContent(
      /storage/i,
    );
  });

  it("allows activation after a missing capability is granted again", async () => {
    fireEvent.click(screen.getByTestId("capability-toggle-storage"));
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Blocked");
    });

    fireEvent.click(screen.getByTestId("capability-toggle-storage"));
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });
  });

  it("deactivates an active plugin and returns it to registered state", async () => {
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });

    deactivate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Registered");
    });
  });

  it("isolates an activation failure to the failing plugin", async () => {
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });

    activate("faulty-plugin");

    await waitFor(() => {
      expect(status("faulty-plugin")).toBe("Error");
    });

    expect(screen.getByTestId("plugin-error-faulty-plugin")).toHaveTextContent(
      /failed intentionally/i,
    );

    expect(status("notes-plugin")).toBe("Active");
  });

  it("registers the Calendar plugin dynamically", async () => {
    fireEvent.click(screen.getByTestId("register-plugin-calendar-plugin"));

    expect(
      await screen.findByTestId("plugin-card-calendar-plugin"),
    ).toBeInTheDocument();

    expect(screen.getByTestId("plugin-count")).toHaveTextContent("5");
    expect(status("calendar-plugin")).toBe("Registered");
  });

  it("does not create duplicate Calendar registrations", async () => {
    const registerButton = screen.getByTestId(
      "register-plugin-calendar-plugin",
    );

    fireEvent.click(registerButton);

    await screen.findByTestId("plugin-card-calendar-plugin");

    expect(registerButton).toBeDisabled();
    expect(screen.getByTestId("plugin-count")).toHaveTextContent("5");
    expect(screen.getAllByTestId("plugin-card-calendar-plugin")).toHaveLength(
      1,
    );
  });

  it("checks Calendar capability before activation", async () => {
    fireEvent.click(screen.getByTestId("register-plugin-calendar-plugin"));

    await screen.findByTestId("plugin-card-calendar-plugin");

    fireEvent.click(screen.getByTestId("capability-toggle-calendar-sync"));
    activate("calendar-plugin");

    await waitFor(() => {
      expect(status("calendar-plugin")).toBe("Blocked");
    });

    expect(
      screen.getByTestId("plugin-error-calendar-plugin"),
    ).toHaveTextContent(/calendar-sync/i);
  });

  it("unregisters a plugin that is not active", async () => {
    fireEvent.click(screen.getByTestId("register-plugin-calendar-plugin"));

    await screen.findByTestId("plugin-card-calendar-plugin");

    fireEvent.click(screen.getByTestId("unregister-plugin-calendar-plugin"));

    await waitFor(() => {
      expect(
        screen.queryByTestId("plugin-card-calendar-plugin"),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByTestId("plugin-count")).toHaveTextContent("4");
  });

  it("does not allow unregistering an active plugin", async () => {
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });

    expect(screen.getByTestId("unregister-plugin-notes-plugin")).toBeDisabled();
  });

  it("records lifecycle events", async () => {
    activate("notes-plugin");

    await waitFor(() => {
      expect(status("notes-plugin")).toBe("Active");
    });

    expect(screen.getByTestId("lifecycle-log")).toHaveTextContent(
      /Notes activated successfully/i,
    );
  });

  it("keeps other plugins operational after a failed activation", async () => {
    activate("faulty-plugin");

    await waitFor(() => {
      expect(status("faulty-plugin")).toBe("Error");
    });

    activate("analytics-plugin");

    await waitFor(() => {
      expect(status("analytics-plugin")).toBe("Active");
    });
  });
});
