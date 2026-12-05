import { useMemo, useState } from "react";

const INITIAL_DOCUMENTS = [
  {
    id: "product-spec",
    title: "Product Specification",
    content:
      "The product will provide a shared workspace where teams can create, review, and maintain project documents.",
    members: [
      { id: "alex", name: "Alex Morgan", role: "owner" },
      { id: "maya", name: "Maya Chen", role: "editor" },
      { id: "liam", name: "Liam Patel", role: "commenter" },
      { id: "sophia", name: "Sophia Lee", role: "viewer" },
    ],
    comments: [
      {
        id: "comment-1",
        author: "Liam Patel",
        text: "We should include an approval workflow.",
      },
    ],
  },
  {
    id: "design-guidelines",
    title: "Design Guidelines",
    content:
      "Use consistent spacing, accessible color contrast, and clear typography across the application.",
    members: [
      { id: "alex", name: "Alex Morgan", role: "owner" },
      { id: "maya", name: "Maya Chen", role: "commenter" },
      { id: "liam", name: "Liam Patel", role: "viewer" },
      { id: "sophia", name: "Sophia Lee", role: "editor" },
    ],
    comments: [],
  },
];

const ROLE_DESCRIPTIONS = {
  owner: "Full access, including collaborator management",
  editor: "Can edit document content and add comments",
  commenter: "Can read the document and add comments",
  viewer: "Can read the document only",
};

const ROLE_OPTIONS = ["editor", "commenter", "viewer"];

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fa",
    color: "#172033",
    padding: "32px 20px",
    fontFamily: "Inter, system-ui, sans-serif",
  },
  container: {
    maxWidth: 1050,
    margin: "0 auto",
  },
  heading: {
    fontSize: 28,
    margin: "0 0 8px",
  },
  muted: {
    color: "#667085",
    fontSize: 14,
  },
  panel: {
    background: "#fff",
    border: "1px solid #e1e6ef",
    borderRadius: 12,
    padding: 20,
    marginTop: 18,
  },
  title: {
    fontSize: 17,
    margin: "0 0 15px",
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 7,
    color: "#475467",
  },
  select: {
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    background: "#fff",
    padding: "9px 11px",
    color: "#344054",
    font: "inherit",
    maxWidth: "100%",
  },
  input: {
    boxSizing: "border-box",
    width: "100%",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: 10,
    font: "inherit",
    marginBottom: 10,
  },
  textarea: {
    boxSizing: "border-box",
    width: "100%",
    minHeight: 125,
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: 12,
    font: "inherit",
    resize: "vertical",
  },
  button: {
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#fff",
    color: "#344054",
    fontWeight: 600,
    cursor: "pointer",
  },
  primary: {
    border: "1px solid #3448c5",
    borderRadius: 8,
    padding: "9px 13px",
    background: "#3448c5",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  disabled: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  memberRow: {
    display: "grid",
    gridTemplateColumns: "minmax(120px, 1fr) minmax(120px, 170px)",
    alignItems: "center",
    gap: 12,
    padding: "12px 0",
    borderBottom: "1px solid #eaecf0",
  },
  comment: {
    padding: 12,
    background: "#f8f9fc",
    borderRadius: 8,
    marginTop: 9,
  },
  badge: {
    display: "inline-block",
    borderRadius: 20,
    background: "#eef0ff",
    color: "#3448c5",
    padding: "4px 9px",
    fontSize: 12,
    fontWeight: 700,
    textTransform: "capitalize",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: 18,
  },
};

function cloneDocuments(documents) {
  return documents.map((document) => ({
    ...document,
    members: document.members.map((member) => ({ ...member })),
    comments: document.comments.map((comment) => ({ ...comment })),
  }));
}

export function App() {
  const [documents, setDocuments] = useState(() =>
    cloneDocuments(INITIAL_DOCUMENTS),
  );
  const [activeDocumentId, setActiveDocumentId] = useState("product-spec");
  const [activeCollaboratorId, setActiveCollaboratorId] = useState("maya");
  const [commentDraft, setCommentDraft] = useState("");

  const activeDocument = documents.find(
    (document) => document.id === activeDocumentId,
  );

  const activeCollaborator = activeDocument.members.find(
    (member) => member.id === activeCollaboratorId,
  );

  const activeRole = activeCollaborator?.role ?? "viewer";
  const canEdit = activeRole === "owner" || activeRole === "editor";
  const canComment = canEdit || activeRole === "commenter";
  const canManageAccess = activeRole === "owner";

  const permissionSummary = useMemo(
    () => ROLE_DESCRIPTIONS[activeRole],
    [activeRole],
  );

  function updateDocument(documentId, updater) {
    setDocuments((current) =>
      current.map((document) =>
        document.id === documentId ? updater(document) : document,
      ),
    );
  }

  function changeRole(collaboratorId, nextRole) {
    if (!ROLE_OPTIONS.includes(nextRole)) return;

    updateDocument(activeDocumentId, (document) => ({
      ...document,
      members: document.members.map((member) =>
        member.id === collaboratorId && member.role !== "owner"
          ? { ...member, role: nextRole }
          : member,
      ),
    }));
  }

  function updateContent(nextContent) {
    if (!canEdit) return;

    updateDocument(activeDocumentId, (document) => ({
      ...document,
      content: nextContent,
    }));
  }

  function addComment() {
    const text = commentDraft.trim();

    if (!canComment || !text) return;

    const newComment = {
      id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      author: activeCollaborator.name,
      text,
    };

    updateDocument(activeDocumentId, (document) => ({
      ...document,
      comments: [...document.comments, newComment],
    }));

    setCommentDraft("");
  }

  function clearComments() {
    if (!canManageAccess) return;

    updateDocument(activeDocumentId, (document) => ({
      ...document,
      comments: [],
    }));
  }

  function changeDocument(event) {
    setActiveDocumentId(event.target.value);
    setCommentDraft("");
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header>
          <h1 style={styles.heading}>Document access control</h1>
          <p style={styles.muted}>
            Manage collaboration roles and preview document permissions.
          </p>
        </header>

        <section style={styles.panel}>
          <div style={styles.grid}>
            <div>
              <label htmlFor="document-selector" style={styles.label}>
                Select document
              </label>
              <select
                id="document-selector"
                data-testid="document-selector"
                style={styles.select}
                value={activeDocumentId}
                onChange={changeDocument}
              >
                {documents.map((document) => (
                  <option key={document.id} value={document.id}>
                    {document.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="active-collaborator" style={styles.label}>
                Preview permissions as
              </label>
              <select
                id="active-collaborator"
                data-testid="active-collaborator"
                style={styles.select}
                value={activeCollaboratorId}
                onChange={(event) =>
                  setActiveCollaboratorId(event.target.value)
                }
              >
                {activeDocument.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p
            data-testid="active-document-title"
            style={{ fontSize: 20, fontWeight: 700, marginBottom: 0 }}
          >
            {activeDocument.title}
          </p>
        </section>

        <div style={styles.grid}>
          <section style={styles.panel}>
            <h2 style={styles.title}>Collaborators and roles</h2>
            <p style={styles.muted}>
              Role assignments are specific to this document. Changes take
              effect immediately.
            </p>

            <div data-testid="collaborator-list">
              {activeDocument.members.map((member) => {
                const isOwner = member.role === "owner";

                return (
                  <div
                    key={member.id}
                    data-testid={`collaborator-row-${member.id}`}
                    style={styles.memberRow}
                  >
                    <div>
                      <strong>{member.name}</strong>
                      <div
                        data-testid={`collaborator-role-${member.id}`}
                        style={{ marginTop: 5 }}
                      >
                        <span style={styles.badge}>{member.role}</span>
                      </div>
                    </div>

                    <select
                      aria-label={`Role for ${member.name}`}
                      data-testid={`role-select-${member.id}`}
                      style={{
                        ...styles.select,
                        ...(isOwner || !canManageAccess ? styles.disabled : {}),
                      }}
                      value={member.role}
                      disabled={isOwner || !canManageAccess}
                      onChange={(event) =>
                        changeRole(member.id, event.target.value)
                      }
                    >
                      {isOwner ? (
                        <option value="owner">Owner</option>
                      ) : (
                        ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                );
              })}
            </div>

            <p style={styles.muted}>
              {canManageAccess
                ? "You can manage access because you are viewing as the owner."
                : "Only the document owner can manage collaborator roles."}
            </p>
          </section>

          <section style={styles.panel}>
            <h2 style={styles.title}>Permission preview</h2>
            <p style={{ margin: "0 0 8px" }}>
              Viewing as <strong>{activeCollaborator.name}</strong>
            </p>
            <span style={styles.badge}>{activeRole}</span>

            <p
              data-testid="permission-summary"
              style={{ ...styles.muted, marginTop: 12 }}
            >
              {permissionSummary}
            </p>

            <ul style={{ paddingLeft: 20, lineHeight: 1.9, fontSize: 14 }}>
              <li>Read document: Allowed</li>
              <li>Edit document: {canEdit ? "Allowed" : "Denied"}</li>
              <li>Add comments: {canComment ? "Allowed" : "Denied"}</li>
              <li>Manage access: {canManageAccess ? "Allowed" : "Denied"}</li>
            </ul>
          </section>
        </div>

        <section style={styles.panel}>
          <h2 style={styles.title}>Document content</h2>
          <textarea
            aria-label="Document content"
            data-testid="document-content"
            style={{
              ...styles.textarea,
              ...(canEdit ? {} : { background: "#f8f9fc" }),
            }}
            value={activeDocument.content}
            readOnly={!canEdit}
            onChange={(event) => updateContent(event.target.value)}
          />
          <p style={styles.muted}>
            {canEdit
              ? "You can edit this document."
              : "You have read-only access to this document."}
          </p>
          <button
            type="button"
            id="document-content"
            data-testid="edit-document"
            style={{
              ...styles.primary,
              ...(!canEdit ? styles.disabled : {}),
            }}
            disabled={!canEdit}
            onClick={() => document.getElementById("document-content")?.focus()}
          >
            {canEdit ? "Editing enabled" : "Editing unavailable"}
          </button>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.title}>Comments</h2>

          <div data-testid="comment-list">
            {activeDocument.comments.length === 0 ? (
              <p style={styles.muted}>No comments yet.</p>
            ) : (
              activeDocument.comments.map((comment) => (
                <div key={comment.id} style={styles.comment}>
                  <strong>{comment.author}</strong>
                  <p style={{ margin: "6px 0 0" }}>{comment.text}</p>
                </div>
              ))
            )}
          </div>

          <hr
            style={{
              border: 0,
              borderTop: "1px solid #eaecf0",
              margin: "18px 0",
            }}
          />

          <label htmlFor="comment-input" style={styles.label}>
            Add a comment
          </label>
          <textarea
            id="comment-input"
            data-testid="comment-input"
            style={{
              ...styles.textarea,
              minHeight: 85,
              ...(canComment ? {} : { background: "#f8f9fc" }),
            }}
            placeholder={
              canComment
                ? "Write a comment..."
                : "Your role does not allow comments."
            }
            value={commentDraft}
            disabled={!canComment}
            onChange={(event) => setCommentDraft(event.target.value)}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>
            <button
              type="button"
              data-testid="add-comment"
              style={{
                ...styles.primary,
                ...(!canComment || !commentDraft.trim() ? styles.disabled : {}),
              }}
              disabled={!canComment || !commentDraft.trim()}
              onClick={addComment}
            >
              Add comment
            </button>

            <button
              type="button"
              data-testid="clear-comments"
              style={{
                ...styles.button,
                ...(!canManageAccess ? styles.disabled : {}),
              }}
              disabled={
                !canManageAccess || activeDocument.comments.length === 0
              }
              onClick={clearComments}
            >
              Clear comments
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

