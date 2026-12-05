import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setup() {
  render(<App />);
}

function click(testId) {
  fireEvent.click(screen.getByTestId(testId));
}

function begin() {
  click("begin-transaction");
}

function commit() {
  click("commit-transaction");
}

function rollback() {
  click("rollback-transaction");
}

function transfer(from, to, amount) {
  fireEvent.change(screen.getByTestId("transfer-from"), {
    target: { value: from },
  });

  fireEvent.change(screen.getByTestId("transfer-to"), {
    target: { value: to },
  });

  fireEvent.change(screen.getByTestId("transfer-amount"), {
    target: { value: String(amount) },
  });

  click("transfer-submit");
}

function balance(type, account) {
  return screen.getByTestId(`${type}-balance-${account}`).textContent;
}

function expectDepth(depth) {
  expect(screen.getByTestId("transaction-depth").textContent).toBe(
    String(depth),
  );
}

describe("Transactional UI State", () => {
  it("starts with the initial committed and working balances", () => {
    setup();

    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expect(balance("working", "carol")).toBe("$100.00");

    expect(balance("committed", "alice")).toBe("$100.00");
    expect(balance("committed", "bob")).toBe("$100.00");
    expect(balance("committed", "carol")).toBe("$100.00");

    expectDepth(0);
  });

  it("requires an active transaction before transferring", () => {
    setup();

    transfer("alice", "bob", "10");

    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expectDepth(0);

    expect(screen.getByTestId("transaction-status").textContent).toMatch(
      /begin a transaction first/i,
    );
  });

  it("keeps uncommitted changes separate from committed balances", () => {
    setup();

    begin();
    transfer("alice", "bob", "25");

    expect(balance("working", "alice")).toBe("$75.00");
    expect(balance("working", "bob")).toBe("$125.00");

    expect(balance("committed", "alice")).toBe("$100.00");
    expect(balance("committed", "bob")).toBe("$100.00");

    expectDepth(1);
  });

  it("persists working balances when the outer transaction commits", () => {
    setup();

    begin();
    transfer("alice", "bob", "25");
    commit();

    expect(balance("working", "alice")).toBe("$75.00");
    expect(balance("working", "bob")).toBe("$125.00");

    expect(balance("committed", "alice")).toBe("$75.00");
    expect(balance("committed", "bob")).toBe("$125.00");

    expectDepth(0);
  });

  it("restores the original balances when the outer transaction rolls back", () => {
    setup();

    begin();
    transfer("alice", "bob", "30");
    transfer("bob", "carol", "10");
    rollback();

    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expect(balance("working", "carol")).toBe("$100.00");

    expect(balance("committed", "alice")).toBe("$100.00");
    expectDepth(0);
  });

  it("rolls back only the nested transaction savepoint", () => {
    setup();

    begin();
    transfer("alice", "bob", "10");

    begin();
    transfer("bob", "carol", "20");

    expectDepth(2);
    expect(balance("working", "alice")).toBe("$90.00");
    expect(balance("working", "bob")).toBe("$90.00");
    expect(balance("working", "carol")).toBe("$120.00");

    rollback();

    expectDepth(1);
    expect(balance("working", "alice")).toBe("$90.00");
    expect(balance("working", "bob")).toBe("$110.00");
    expect(balance("working", "carol")).toBe("$100.00");

    expect(balance("committed", "alice")).toBe("$100.00");
    expect(balance("committed", "bob")).toBe("$100.00");
  });

  it("commits a nested transaction without persisting the outer transaction", () => {
    setup();

    begin();
    transfer("alice", "bob", "10");

    begin();
    transfer("bob", "carol", "20");
    commit();

    expectDepth(1);
    expect(balance("working", "alice")).toBe("$90.00");
    expect(balance("working", "bob")).toBe("$90.00");
    expect(balance("working", "carol")).toBe("$120.00");

    expect(balance("committed", "alice")).toBe("$100.00");
    expect(balance("committed", "bob")).toBe("$100.00");

    commit();

    expectDepth(0);
    expect(balance("committed", "alice")).toBe("$90.00");
    expect(balance("committed", "bob")).toBe("$90.00");
    expect(balance("committed", "carol")).toBe("$120.00");
  });

  it("allows an outer rollback after a nested transaction commits", () => {
    setup();

    begin();
    transfer("alice", "bob", "15");

    begin();
    transfer("bob", "carol", "5");
    commit();

    expectDepth(1);

    rollback();

    expectDepth(0);
    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expect(balance("working", "carol")).toBe("$100.00");
  });

  it("supports multiple nested savepoints", () => {
    setup();

    begin();
    transfer("alice", "bob", "10");

    begin();
    transfer("bob", "carol", "10");

    begin();
    transfer("carol", "alice", "5");

    expectDepth(3);

    rollback();

    expectDepth(2);
    expect(balance("working", "alice")).toBe("$90.00");
    expect(balance("working", "bob")).toBe("$90.00");
    expect(balance("working", "carol")).toBe("$110.00");
  });

  it("rejects transaction nesting beyond the maximum depth", () => {
    setup();

    begin();
    begin();
    begin();
    begin();

    expectDepth(3);
    expect(screen.getByTestId("transaction-status").textContent).toMatch(
      /maximum transaction depth/i,
    );
    expect(balance("working", "alice")).toBe("$100.00");
  });

  it("recovers after an insufficient-funds transfer", () => {
    setup();

    begin();
    transfer("alice", "bob", "100.01");

    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expectDepth(1);

    expect(screen.getByTestId("transaction-status").textContent).toMatch(
      /insufficient funds/i,
    );

    transfer("alice", "bob", "20");

    expect(balance("working", "alice")).toBe("$80.00");
    expect(balance("working", "bob")).toBe("$120.00");
    expectDepth(1);

    commit();

    expect(balance("committed", "alice")).toBe("$80.00");
    expect(balance("committed", "bob")).toBe("$120.00");
  });

  it("rejects transfers between the same account without changing balances", () => {
    setup();

    begin();
    transfer("alice", "alice", "10");

    expect(balance("working", "alice")).toBe("$100.00");
    expectDepth(1);

    expect(screen.getByTestId("transaction-status").textContent).toMatch(
      /must differ/i,
    );
  });

  it("rejects invalid monetary amounts without changing balances", () => {
    setup();

    begin();
    transfer("alice", "bob", "-5");

    expect(balance("working", "alice")).toBe("$100.00");
    expect(balance("working", "bob")).toBe("$100.00");
    expectDepth(1);

    expect(screen.getByTestId("transaction-status").textContent).toMatch(
      /valid positive amount/i,
    );
  });
});
