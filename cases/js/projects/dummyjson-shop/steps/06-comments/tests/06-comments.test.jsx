import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { fixtures, productById } from "./support/dummyjson.js";
import { commentsKey, readJson, renderApp, setupShopTest, waitForUser } from "./support/app.js";

const api = setupShopTest();
const text = (el) => el.textContent.trim();
const comments = () => screen.queryAllByTestId("comment");
const bodies = () => comments().map((c) => text(within(c).getByTestId("comment-body")));
const fullName = `${fixtures.me.firstName} ${fixtures.me.lastName}`;

const savedComment = (productId, id, body) => ({
  id,
  body,
  postId: productId,
  user: { id: 1, username: "emilys", fullName },
});

async function openProduct(id, { session = true } = {}) {
  const view = await renderApp({ path: `/products/${id}`, session });
  await screen.findByTestId("product-detail-title");
  if (session) await waitForUser();
  await waitFor(() => expect(comments().length).toBeGreaterThanOrEqual(productById(id).reviews.length));
  return view;
}

async function postComment(user, value) {
  await user.type(screen.getByTestId("comment-input"), value);
  await user.click(screen.getByTestId("comment-submit"));
}

describe("step 06: comments", () => {
  it("shows the product's reviews as comments", async () => {
    await openProduct(1, { session: false });
    const reviews = productById(1).reviews;
    expect(comments()).toHaveLength(reviews.length);
    comments().forEach((c, i) => {
      expect(within(c).getByTestId("comment-author")).toHaveTextContent(reviews[i].reviewerName);
      expect(within(c).getByTestId("comment-body")).toHaveTextContent(reviews[i].comment);
      expect(within(c).getByTestId("comment-rating")).toHaveTextContent(String(reviews[i].rating));
    });
  });

  it("asks logged-out shoppers to log in instead of showing the form", async () => {
    await openProduct(1, { session: false });
    expect(screen.getByTestId("comment-login")).toBeInTheDocument();
    expect(screen.queryByTestId("comment-input")).not.toBeInTheDocument();
  });

  it("posts a comment with POST /comments/add and appends the returned comment", async () => {
    const { user } = await openProduct(1);
    await postComment(user, "Love this mascara");

    await waitFor(() => expect(comments()).toHaveLength(4));
    const req = api.lastRequest("POST", "/comments/add");
    expect(req.body.body).toBe("Love this mascara");
    expect(Number(req.body.postId)).toBe(1);
    expect(Number(req.body.userId)).toBe(fixtures.me.id);
    expect(api.fetchCalls("/comments/add")).toHaveLength(0);

    const added = comments()[3];
    expect(within(added).getByTestId("comment-body")).toHaveTextContent("Love this mascara");
    expect(within(added).getByTestId("comment-author")).toHaveTextContent(fullName);
    expect(screen.getByTestId("comment-input")).toHaveValue("");
  });

  it("saves added comments per product in localStorage", async () => {
    const { user } = await openProduct(1);
    await postComment(user, "Love this mascara");
    await waitFor(() => expect(comments()).toHaveLength(4));

    const stored = readJson(commentsKey(1));
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: 341, body: "Love this mascara" });
    expect(readJson(commentsKey(6))).toBeNull();
  });

  it("shows stored comments after a reload, only on their product", async () => {
    localStorage.setItem(commentsKey(1), JSON.stringify([savedComment(1, 900, "Saved earlier")]));
    const { unmount } = await openProduct(1);
    await waitFor(() => expect(bodies()).toContain("Saved earlier"));
    expect(comments()).toHaveLength(4);
    unmount();

    await openProduct(6);
    expect(comments()).toHaveLength(productById(6).reviews.length);
    expect(bodies()).not.toContain("Saved earlier");
  });

  it("appends new comments after the stored ones", async () => {
    localStorage.setItem(commentsKey(1), JSON.stringify([savedComment(1, 900, "Saved earlier")]));
    const { user } = await openProduct(1);
    await waitFor(() => expect(comments()).toHaveLength(4));

    await postComment(user, "Second thoughts");
    await waitFor(() => expect(comments()).toHaveLength(5));
    expect(bodies().slice(-2)).toEqual(["Saved earlier", "Second thoughts"]);
    expect(readJson(commentsKey(1)).map((c) => c.body)).toEqual(["Saved earlier", "Second thoughts"]);
  });

  it("never sends an empty comment", async () => {
    const { user } = await openProduct(1);
    await user.type(screen.getByTestId("comment-input"), "   ");
    await user.click(screen.getByTestId("comment-submit"));
    await new Promise((r) => setTimeout(r, 50));
    expect(api.requestsTo("POST", "/comments/add")).toHaveLength(0);
    expect(comments()).toHaveLength(3);
  });

  it("disables the submit button while posting", async () => {
    const release = api.hold("POST", "/comments/add");
    const { user } = await openProduct(1);
    await postComment(user, "Pending comment");

    await waitFor(() => expect(screen.getByTestId("comment-submit")).toBeDisabled());
    release();
    await waitFor(() => expect(comments()).toHaveLength(4));
    await waitFor(() => expect(screen.getByTestId("comment-submit")).toBeEnabled());
  });

  it("shows the API message and keeps the draft when posting fails", async () => {
    api.fail("POST", "/comments/add", 500, { message: "Comments are disabled" });
    const { user } = await openProduct(1);
    await postComment(user, "Will this work?");

    await waitFor(() => expect(screen.getByTestId("comment-error")).toHaveTextContent("Comments are disabled"));
    expect(screen.getByTestId("comment-input")).toHaveValue("Will this work?");
    expect(comments()).toHaveLength(3);
    expect(readJson(commentsKey(1))).toBeNull();
  });
});
