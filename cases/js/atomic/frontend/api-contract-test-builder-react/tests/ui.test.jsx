import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

const validContract = {
  operations: [
    {
      id: "get-user",
      method: "GET",
      path: "/users/{id}",
      request: {
        requiredQuery: ["includePosts"],
      },
      response: {
        status: 200,
        requiredBodyFields: ["id", "name"],
      },
    },
  ],
};

const validScenarios = [
  {
    operationId: "get-user",
    request: {
      method: "GET",
      path: "/users/42",
      query: {
        includePosts: "true",
      },
    },
    response: {
      status: 200,
      body: {
        id: "42",
        name: "Ada",
      },
    },
  },
];

function setEditor(testId, value) {
  fireEvent.change(screen.getByTestId(testId), {
    target: {
      value: typeof value === "string" ? value : JSON.stringify(value, null, 2),
    },
  });
}

function generate(contract = validContract) {
  setEditor("contract-editor", contract);
  fireEvent.click(screen.getByTestId("generate-checks"));
}

function runWith(scenarios = validScenarios) {
  setEditor("scenarios-editor", scenarios);
  fireEvent.click(screen.getByTestId("run-tests"));
}

describe("API Contract Test Builder", () => {
  it("renders both JSON editors and the primary actions", () => {
    render(<App />);

    expect(screen.getByTestId("contract-editor")).toBeTruthy();
    expect(screen.getByTestId("scenarios-editor")).toBeTruthy();
    expect(screen.getByTestId("generate-checks")).toBeTruthy();
    expect(screen.getByTestId("run-tests")).toBeTruthy();
    expect(screen.getByTestId("test-results")).toBeTruthy();
  });

  it("generates checks for every valid contract operation", () => {
    render(<App />);

    generate();

    expect(screen.getByTestId("generated-checks")).toBeTruthy();
    expect(screen.getByText("get-user")).toBeTruthy();
    expect(
      screen.getByText(
        "1 operation(s) generated. Configure the assertions before running the mock tests.",
      ),
    ).toBeTruthy();
  });

  it("passes when request and response satisfy the generated checks", () => {
    render(<App />);

    generate();
    runWith();

    expect(screen.getByTestId("overall-result").textContent).toContain(
      "All tests passed.",
    );
    expect(screen.getByTestId("operation-result").textContent).toContain(
      "PASS",
    );
  });

  it("fails when the request method does not match the contract", () => {
    render(<App />);

    generate();

    runWith([
      {
        ...validScenarios[0],
        request: {
          ...validScenarios[0].request,
          method: "POST",
        },
      },
    ]);

    expect(screen.getByTestId("overall-result").textContent).toContain(
      "Some tests failed.",
    );
    expect(screen.getByTestId("operation-result").textContent).toContain(
      "Request method",
    );
  });

  it("fails when a required query parameter is missing", () => {
    render(<App />);

    generate();

    runWith([
      {
        ...validScenarios[0],
        request: {
          ...validScenarios[0].request,
          query: {},
        },
      },
    ]);

    expect(screen.getByTestId("operation-result").textContent).toContain(
      "Missing query parameter",
    );
  });

  it("matches a path parameter to one non-empty path segment", () => {
    render(<App />);

    generate();

    runWith([
      {
        ...validScenarios[0],
        request: {
          ...validScenarios[0].request,
          path: "/users/",
        },
      },
    ]);

    expect(screen.getByTestId("operation-result").textContent).toContain(
      "Request path",
    );
    expect(screen.getByTestId("overall-result").textContent).toContain(
      "Some tests failed.",
    );
  });

  it("fails when the response status or required body fields do not match", () => {
    render(<App />);

    generate();

    runWith([
      {
        ...validScenarios[0],
        response: {
          status: 500,
          body: {
            id: "42",
          },
        },
      },
    ]);

    const result = screen.getByTestId("operation-result").textContent;

    expect(result).toContain("Response status");
    expect(result).toContain("Missing response field");
    expect(screen.getByTestId("overall-result").textContent).toContain(
      "Some tests failed.",
    );
  });

  it("reports an operation with no matching mock scenario as failed", () => {
    render(<App />);

    generate();
    runWith([]);

    expect(screen.getByTestId("operation-result").textContent).toContain(
      "No scenario was provided",
    );
    expect(screen.getByTestId("overall-result").textContent).toContain(
      "Some tests failed.",
    );
  });

  it("rejects malformed contract JSON", () => {
    render(<App />);

    setEditor("contract-editor", "{ invalid json");
    fireEvent.click(screen.getByTestId("generate-checks"));

    expect(screen.getByTestId("error-message")).toBeTruthy();
    expect(screen.queryByTestId("generated-checks")).toBeNull();
  });

  it("rejects a contract with duplicate operation IDs", () => {
    render(<App />);

    generate({
      operations: [validContract.operations[0], validContract.operations[0]],
    });

    expect(screen.getByTestId("error-message").textContent).toContain(
      "Duplicate operation id",
    );
  });

  it("rejects a contract without operations", () => {
    render(<App />);

    generate({ operations: [] });

    expect(screen.getByTestId("error-message").textContent).toContain(
      "non-empty operations array",
    );
  });

  it("rejects malformed mock scenario JSON without crashing", () => {
    render(<App />);

    generate();
    setEditor("scenarios-editor", "{ invalid json");
    fireEvent.click(screen.getByTestId("run-tests"));

    expect(screen.getByTestId("error-message")).toBeTruthy();
    expect(screen.queryByTestId("overall-result")).toBeNull();
  });

  it("requires generated checks before running mock tests", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("run-tests"));

    expect(screen.getByTestId("error-message").textContent).toContain(
      "Generate checks",
    );
  });

  it("clears generated checks and previous results when the contract changes", () => {
    render(<App />);

    generate();
    runWith();

    expect(screen.getByTestId("overall-result")).toBeTruthy();

    setEditor("contract-editor", {
      operations: [
        {
          ...validContract.operations[0],
          id: "get-account",
          path: "/accounts/{id}",
        },
      ],
    });

    expect(screen.queryByTestId("generated-checks")).toBeNull();
    expect(screen.queryByTestId("overall-result")).toBeNull();
  });

  it("clears previous results when mock scenarios change", () => {
    render(<App />);

    generate();
    runWith();

    expect(screen.getByTestId("overall-result")).toBeTruthy();

    setEditor("scenarios-editor", [
      {
        ...validScenarios[0],
        request: {
          ...validScenarios[0].request,
          path: "/users/43",
        },
      },
    ]);

    expect(screen.queryByTestId("overall-result")).toBeNull();
  });

  it("allows request and response checks to be disabled independently", () => {
    render(<App />);

    generate();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Enable request checks for get-user",
      }),
    );

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Enable response checks for get-user",
      }),
    );

    runWith([
      {
        operationId: "get-user",
        request: {},
        response: {},
      },
    ]);

    expect(screen.getByTestId("operation-result").textContent).toContain(
      "PASS",
    );
  });

  it("uses configured response status and required fields", () => {
    render(<App />);

    generate();

    fireEvent.change(
      screen.getByRole("spinbutton", {
        name: "Expected response status for get-user",
      }),
      {
        target: { value: "202" },
      },
    );

    fireEvent.change(
      screen.getByRole("textbox", {
        name: "Required response fields for get-user",
      }),
      {
        target: { value: "id, email" },
      },
    );

    runWith([
      {
        operationId: "get-user",
        request: {
          method: "GET",
          path: "/users/42",
          query: {
            includePosts: "true",
          },
        },
        response: {
          status: 202,
          body: {
            id: "42",
            email: "ada@example.com",
          },
        },
      },
    ]);

    expect(screen.getByTestId("overall-result").textContent).toContain(
      "All tests passed.",
    );
  });
});
