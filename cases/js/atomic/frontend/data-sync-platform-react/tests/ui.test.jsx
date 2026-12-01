import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Data Sync Platform", () => {
  it("renders the console and active tenant connectors", () => {
    render(<App />);

    expect(screen.getByTestId("data-sync-platform")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-selector")).toHaveValue("acme");
    expect(screen.getAllByTestId("connector-card")).toHaveLength(2);
    expect(screen.getByTestId("checkpoint")).toHaveTextContent("cursor-101");
  });

  it("saves connector configuration independently for each tenant", async () => {
    const user = userEvent.setup();
    render(<App />);

    const endpoint = screen.getByLabelText("CRM endpoint");
    await user.clear(endpoint);
    await user.type(endpoint, "https://acme-new.example.com/crm");
    await user.click(screen.getAllByTestId("save-connector")[0]);

    expect(endpoint).toHaveValue("https://acme-new.example.com/crm");

    await user.selectOptions(screen.getByTestId("tenant-selector"), "globex");

    expect(screen.getByLabelText("CRM endpoint")).toHaveValue(
      "https://globex.example.com/crm",
    );
  });

  it("rejects an invalid connector endpoint", async () => {
    const user = userEvent.setup();
    render(<App />);

    const endpoint = screen.getByLabelText("CRM endpoint");
    await user.clear(endpoint);
    await user.type(endpoint, "not-a-url");
    await user.click(screen.getAllByTestId("save-connector")[0]);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Enter a valid HTTP or HTTPS connector endpoint.",
    );
  });

  it("keeps field mappings isolated between tenants", async () => {
    const user = userEvent.setup();
    render(<App />);

    const acmeMapping = screen.getByRole("combobox", {
      name: "Target field for customer_id",
    });

    await user.selectOptions(acmeMapping, "phone");
    await user.click(screen.getAllByTestId("save-mapping")[0]);
    expect(acmeMapping).toHaveValue("phone");

    await user.selectOptions(screen.getByTestId("tenant-selector"), "globex");

    expect(
      screen.getByRole("combobox", {
        name: "Target field for customer_id",
      }),
    ).toHaveValue("id");

    await user.selectOptions(screen.getByTestId("tenant-selector"), "acme");

    expect(
      screen.getByRole("combobox", {
        name: "Target field for customer_id",
      }),
    ).toHaveValue("phone");
  });

  it("rejects an empty target mapping", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Target field for customer_id",
      }),
      "",
    );
    await user.click(screen.getAllByTestId("save-mapping")[0]);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Select a target field before saving the mapping.",
    );
  });

  it("resolves schema drift and updates its status", async () => {
    const user = userEvent.setup();
    render(<App />);

    const drift = screen.getByTestId("schema-drift");
    expect(within(drift).getAllByText("Open")).toHaveLength(2);

    await user.click(within(drift).getAllByTestId("resolve-drift")[0]);

    expect(within(drift).getByText("Resolved")).toBeInTheDocument();
    expect(within(drift).getAllByText("Open")).toHaveLength(1);
  });

  it("saves source-of-truth rules", async () => {
    const user = userEvent.setup();
    render(<App />);

    const emailRule = screen.getByRole("combobox", {
      name: "Source of truth for email",
    });

    await user.selectOptions(emailRule, "Data Warehouse");
    await user.click(screen.getAllByTestId("save-source-rule")[0]);

    expect(emailRule).toHaveValue("Data Warehouse");
  });

  it("updates scheduling configuration", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("schedule-enabled"));
    await user.selectOptions(
      screen.getByTestId("schedule-interval"),
      "Every 30 minutes",
    );

    expect(screen.getByTestId("schedule-enabled")).not.toBeChecked();
    expect(screen.getByTestId("schedule-interval")).toHaveValue(
      "Every 30 minutes",
    );
  });

  it("creates a synchronization run and advances the checkpoint", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("run-sync"));

    expect(screen.getByTestId("checkpoint")).not.toHaveTextContent(
      "cursor-101",
    );
    expect(screen.getByTestId("run-history")).toHaveTextContent("RUN-300");
    expect(screen.getByRole("status")).toHaveTextContent(
      "synchronization completed",
    );
  });

  it("prevents synchronization when a connector is disabled", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("tenant-selector"), "globex");

    expect(
      screen.getByRole("checkbox", { name: "Enable Data Warehouse" }),
    ).not.toBeChecked();

    await user.click(screen.getByTestId("run-sync"));

    expect(screen.getByTestId("run-history")).not.toHaveTextContent("RUN-300");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Data Warehouse is disabled",
    );
  });

  it("retries a failed job and increments its attempt count", async () => {
    const user = userEvent.setup();
    render(<App />);

    const queue = screen.getByTestId("job-list");
    expect(queue).toHaveTextContent("Failed");
    expect(queue).toHaveTextContent("2 attempts");

    await user.click(within(queue).getByTestId("retry-job"));

    expect(queue).toHaveTextContent("Completed");
    expect(queue).toHaveTextContent("3 attempts");
  });

  it("retries and dismisses dead-letter records", async () => {
    const user = userEvent.setup();
    render(<App />);

    const queue = screen.getByTestId("dead-letter-list");

    await user.click(within(queue).getAllByTestId("retry-dead-letter")[0]);

    expect(queue).toHaveTextContent("Retried");
    expect(queue).toHaveTextContent("1 attempts");

    await user.click(within(queue).getAllByTestId("dismiss-dead-letter")[0]);

    expect(queue).toHaveTextContent("Dismissed");
  });

  it("validates backfill date ranges", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("backfill-start"), {
      target: { value: "2026-12-10" },
    });
    fireEvent.change(screen.getByTestId("backfill-end"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.click(screen.getByTestId("start-backfill"));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Backfill start date must not be after the end date.",
    );
    expect(screen.getByTestId("run-history")).not.toHaveTextContent("Backfill");
  });

  it("creates a backfill run for a valid date range", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("backfill-start"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.change(screen.getByTestId("backfill-end"), {
      target: { value: "2026-11-15" },
    });
    fireEvent.click(screen.getByTestId("start-backfill"));

    expect(screen.getByTestId("run-history")).toHaveTextContent("Backfill");
    expect(screen.getByTestId("run-history")).toHaveTextContent("RUN-300");
  });

  it("rolls back the latest eligible run and restores its checkpoint", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("rollback-run"));

    expect(screen.getByTestId("checkpoint")).toHaveTextContent("cursor-100");
    expect(screen.getByTestId("run-history")).toHaveTextContent(
      "ROLLBACK-RUN-101",
    );
    expect(screen.getByTestId("run-history")).toHaveTextContent(
      "RUN-101 (rolled back)",
    );
  });

  it("does not roll back the same run twice", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("rollback-run"));
    await user.click(screen.getByTestId("rollback-run"));

    expect(screen.getByTestId("checkpoint")).toHaveTextContent("cursor-099");
    expect(screen.getByTestId("run-history")).toHaveTextContent(
      "RUN-100 (rolled back)",
    );
  });

  it("compares two runs from the active tenant", () => {
    render(<App />);

    const comparison = screen.getByTestId("run-comparison");

    expect(comparison).toHaveTextContent("RUN-101");
    expect(comparison).toHaveTextContent("RUN-100");
    expect(comparison).toHaveTextContent("+15");
  });

  it("keeps run history and checkpoints isolated between tenants", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("run-sync"));
    expect(screen.getByTestId("run-history")).toHaveTextContent("RUN-300");

    await user.selectOptions(screen.getByTestId("tenant-selector"), "globex");

    expect(screen.getByTestId("run-history")).not.toHaveTextContent("RUN-300");
    expect(screen.getByTestId("run-history")).toHaveTextContent("RUN-201");
    expect(screen.getByTestId("checkpoint")).toHaveTextContent("globex-201");
  });
});
