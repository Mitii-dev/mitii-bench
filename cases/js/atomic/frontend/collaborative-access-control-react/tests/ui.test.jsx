import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Per-Document Collaboration Roles", () => {
  function selectCollaborator(id) {
    fireEvent.change(screen.getByTestId("active-collaborator"), {
      target: { value: id },
    });
  }

  function selectDocument(id) {
    fireEvent.change(screen.getByTestId("document-selector"), {
      target: { value: id },
    });
  }

  function assignRole(collaboratorId, role) {
    fireEvent.change(screen.getByTestId(`role-select-${collaboratorId}`), {
      target: { value: role },
    });
  }

  it("renders documents, collaborators, and their initial roles", () => {
    render(<App />);

    expect(screen.getByTestId("active-document-title").textContent).toBe(
      "Product Specification",
    );
    expect(screen.getByTestId("collaborator-role-alex").textContent).toContain(
      "owner",
    );
    expect(screen.getByTestId("collaborator-role-maya").textContent).toContain(
      "editor",
    );
    expect(screen.getByTestId("collaborator-role-liam").textContent).toContain(
      "commenter",
    );
    expect(
      screen.getByTestId("collaborator-role-sophia").textContent,
    ).toContain("viewer");
  });

  it("prevents changing or demoting the document owner", () => {
    render(<App />);

    expect(screen.getByTestId("role-select-alex").disabled).toBe(true);

    selectCollaborator("alex");

    expect(screen.getByTestId("permission-summary").textContent).toContain(
      "Full access",
    );
  });

  it("allows the owner to change a collaborator role immediately", () => {
    render(<App />);

    assignRole("maya", "viewer");

    expect(screen.getByTestId("collaborator-role-maya").textContent).toContain(
      "viewer",
    );

    selectCollaborator("maya");

    expect(screen.getByTestId("permission-summary").textContent).toContain(
      "read the document only",
    );
    expect(screen.getByTestId("document-content").readOnly).toBe(true);
    expect(screen.getByTestId("comment-input").disabled).toBe(true);
  });

  it("gives editors document editing and commenting permissions", () => {
    render(<App />);
    selectCollaborator("maya");

    expect(screen.getByTestId("document-content").readOnly).toBe(false);
    expect(screen.getByTestId("comment-input").disabled).toBe(false);

    fireEvent.change(screen.getByTestId("document-content"), {
      target: { value: "Updated specification content" },
    });

    expect(screen.getByTestId("document-content").value).toBe(
      "Updated specification content",
    );
  });

  it("allows commenters to comment but prevents document editing", () => {
    render(<App />);
    selectCollaborator("liam");

    expect(screen.getByTestId("document-content").readOnly).toBe(true);
    expect(screen.getByTestId("comment-input").disabled).toBe(false);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Please clarify this requirement." },
    });
    fireEvent.click(screen.getByTestId("add-comment"));

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "Please clarify this requirement.",
    );
    expect(screen.getByTestId("comment-list").textContent).toContain(
      "Liam Patel",
    );
  });

  it("prevents viewers from editing or commenting", () => {
    render(<App />);
    selectCollaborator("sophia");

    expect(screen.getByTestId("document-content").readOnly).toBe(true);
    expect(screen.getByTestId("comment-input").disabled).toBe(true);
    expect(screen.getByTestId("add-comment").disabled).toBe(true);
  });

  it("keeps role assignments isolated between documents", () => {
    render(<App />);

    assignRole("maya", "viewer");

    selectDocument("design-guidelines");

    expect(screen.getByTestId("active-document-title").textContent).toBe(
      "Design Guidelines",
    );
    expect(screen.getByTestId("collaborator-role-maya").textContent).toContain(
      "commenter",
    );

    selectDocument("product-spec");

    expect(screen.getByTestId("collaborator-role-maya").textContent).toContain(
      "viewer",
    );
  });

  it("keeps comments isolated between documents", () => {
    render(<App />);
    selectCollaborator("liam");

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Product-specific comment" },
    });
    fireEvent.click(screen.getByTestId("add-comment"));

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "Product-specific comment",
    );

    selectDocument("design-guidelines");

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "No comments yet",
    );
    expect(screen.getByTestId("comment-list").textContent).not.toContain(
      "Product-specific comment",
    );
  });

  it("allows only the owner to clear comments", () => {
    render(<App />);

    expect(screen.getByTestId("clear-comments").disabled).toBe(true);

    selectCollaborator("alex");

    expect(screen.getByTestId("clear-comments").disabled).toBe(false);

    fireEvent.click(screen.getByTestId("clear-comments"));

    expect(screen.getByTestId("comment-list").textContent).toContain(
      "No comments yet",
    );
  });

  it("prevents non-owners from changing collaborator roles", () => {
    render(<App />);
    selectCollaborator("maya");

    expect(screen.getByTestId("role-select-liam").disabled).toBe(true);
  });
});
