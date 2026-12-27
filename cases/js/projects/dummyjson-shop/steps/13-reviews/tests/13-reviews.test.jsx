import { describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { productById } from "./support/dummyjson.js";
import { readJson, renderApp, setupShopTest } from "./support/app.js";

const api = setupShopTest();
const reviewsKey = (productId) => `shop:reviews:${productId}`;
const text = (el) => el.textContent.trim();
const localReviews = () => screen.queryAllByTestId("local-review");
const stored = (productId = 1) => readJson(reviewsKey(productId)) ?? [];

function otherReview(id, userId, rating, author = `Shopper ${userId}`) {
  return {
    id,
    productId: 1,
    userId,
    author,
    rating,
    body: `Review number ${id} with enough text.`,
    verified: false,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

function seedOrder(status, productIds = [1]) {
  const items = productIds.map((id) => ({ id, title: productById(id).title, price: productById(id).price, quantity: 1, discountedTotal: 1 }));
  localStorage.setItem(
    "shop:orders:1",
    JSON.stringify([{ id: "ORD-R", userId: 1, createdAt: "2026-01-01T00:00:00.000Z", status, items, address: {}, pricing: { total: 100 } }]),
  );
}

async function openProduct(id = 1, session = true) {
  const view = await renderApp({ path: `/products/${id}`, session });
  await screen.findByTestId("product-detail");
  await screen.findByTestId("reviews");
  return view;
}

async function writeReview(user, rating, body) {
  if (rating) await user.selectOptions(screen.getByTestId("review-rating"), String(rating));
  const input = screen.getByTestId("review-body");
  await user.clear(input);
  if (body) await user.type(input, body);
  await user.click(screen.getByTestId("review-submit"));
}

describe("step 13: product reviews", () => {
  it("guests see a login link instead of the form", async () => {
    await openProduct(1, false);
    expect(screen.getByTestId("review-login")).toHaveAttribute("href", "#/login");
    expect(screen.queryByTestId("review-form")).toBeNull();
  });

  it("shows the average rating and count from the API reviews", async () => {
    await openProduct(1);
    expect(text(screen.getByTestId("review-average"))).toBe("4.0");
    expect(text(screen.getByTestId("review-count"))).toBe("3");
  });

  it("a logged-in user can write a review", async () => {
    const { user } = await openProduct(1);
    await writeReview(user, 2, "Not great, it smudges a lot.");

    await waitFor(() => expect(localReviews()).toHaveLength(1));
    const review = localReviews()[0];
    expect(text(within(review).getByTestId("local-review-author"))).toBe("Emily Johnson");
    expect(text(within(review).getByTestId("local-review-rating"))).toBe("2/5");
    expect(text(within(review).getByTestId("local-review-body"))).toBe("Not great, it smudges a lot.");
    expect(text(screen.getByTestId("review-average"))).toBe("3.5");
    expect(text(screen.getByTestId("review-count"))).toBe("4");

    expect(stored()).toEqual([
      expect.objectContaining({ productId: 1, userId: 1, rating: 2, body: "Not great, it smudges a lot.", verified: false }),
    ]);
    expect(screen.queryByTestId("review-form")).toBeNull();
    expect(within(review).getByTestId("review-edit")).toBeInTheDocument();
  });

  it("needs a rating and at least 10 characters", async () => {
    const { user } = await openProduct(1);
    await writeReview(user, null, "Long enough review text");
    expect(await screen.findByTestId("review-error")).toBeInTheDocument();
    await writeReview(user, 4, "  short  ");
    expect(await screen.findByTestId("review-error")).toBeInTheDocument();
    expect(stored()).toEqual([]);
    expect(localReviews()).toHaveLength(0);
  });

  it("allows one review per user, also after a reload", async () => {
    const { user } = await openProduct(1);
    await writeReview(user, 4, "Pretty good mascara overall.");
    await waitFor(() => expect(localReviews()).toHaveLength(1));

    cleanup();
    await openProduct(1);
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    expect(screen.queryByTestId("review-form")).toBeNull();
  });

  it("edits the user's own review in place", async () => {
    localStorage.setItem(reviewsKey(1), JSON.stringify([{ ...otherReview(7, 1, 2, "Emily Johnson"), body: "First thoughts here." }]));
    const { user } = await openProduct(1);
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    await user.click(within(localReviews()[0]).getByTestId("review-edit"));
    expect(screen.getByTestId("review-body")).toHaveValue("First thoughts here.");
    expect(screen.getByTestId("review-rating")).toHaveValue("2");

    await writeReview(user, 5, "Changed my mind, love it.");
    await waitFor(() => expect(text(within(localReviews()[0]).getByTestId("local-review-rating"))).toBe("5/5"));
    expect(localReviews()).toHaveLength(1);
    expect(stored()).toHaveLength(1);
    expect(stored()[0]).toMatchObject({ id: 7, rating: 5, body: "Changed my mind, love it." });
    expect(stored()[0].updatedAt).toEqual(expect.any(String));
  });

  it("deletes the user's own review", async () => {
    localStorage.setItem(reviewsKey(1), JSON.stringify([otherReview(7, 1, 3, "Emily Johnson")]));
    const { user } = await openProduct(1);
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    await user.click(within(localReviews()[0]).getByTestId("review-delete"));
    await waitFor(() => expect(localReviews()).toHaveLength(0));
    expect(stored()).toEqual([]);
    expect(screen.getByTestId("review-form")).toBeInTheDocument();
  });

  it("other users' reviews can't be edited or deleted", async () => {
    localStorage.setItem(reviewsKey(1), JSON.stringify([otherReview(7, 16, 5, "Avery Perez")]));
    await openProduct(1);
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    expect(within(localReviews()[0]).queryByTestId("review-edit")).toBeNull();
    expect(within(localReviews()[0]).queryByTestId("review-delete")).toBeNull();
    expect(screen.getByTestId("review-form")).toBeInTheDocument();
  });

  it("marks a review verified only after a delivered order with the product", async () => {
    seedOrder("delivered", [1]);
    const { user } = await openProduct(1);
    await writeReview(user, 5, "Bought it and it works well.");
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    expect(within(localReviews()[0]).getByTestId("local-review-verified")).toBeInTheDocument();
    expect(stored()[0].verified).toBe(true);

    cleanup();
    localStorage.removeItem(reviewsKey(1));
    seedOrder("shipped", [1]);
    const second = await openProduct(1);
    await writeReview(second.user, 5, "Not here yet but looks good.");
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    expect(within(localReviews()[0]).queryByTestId("local-review-verified")).toBeNull();
    expect(stored()[0].verified).toBe(false);
  });

  it("filters reviews by star rating", async () => {
    localStorage.setItem(
      reviewsKey(1),
      JSON.stringify([otherReview(1, 16, 5), otherReview(2, 20, 4), otherReview(3, 21, 4)]),
    );
    const { user } = await openProduct(1);
    await waitFor(() => expect(localReviews()).toHaveLength(3));

    await user.selectOptions(screen.getByTestId("review-filter"), "4");
    await waitFor(() => expect(localReviews()).toHaveLength(2));
    await user.selectOptions(screen.getByTestId("review-filter"), "5");
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    await user.selectOptions(screen.getByTestId("review-filter"), "1");
    await waitFor(() => expect(localReviews()).toHaveLength(0));
    expect(screen.getByTestId("review-filter-empty")).toBeInTheDocument();
    await user.selectOptions(screen.getByTestId("review-filter"), "all");
    await waitFor(() => expect(localReviews()).toHaveLength(3));
  });

  it("reviews belong to one product and never call the API", async () => {
    const { user } = await openProduct(1);
    const before = api.requests.filter((r) => r.method !== "GET").length;
    await writeReview(user, 4, "Nice product, would buy again.");
    await waitFor(() => expect(localReviews()).toHaveLength(1));
    expect(api.requests.filter((r) => r.method !== "GET").length).toBe(before);

    cleanup();
    await openProduct(2);
    expect(localReviews()).toHaveLength(0);
    expect(screen.getByTestId("review-form")).toBeInTheDocument();
  });
});
