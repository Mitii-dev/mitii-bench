import client from "./client.js";

export const PAGE_SIZE = 12;

/** One page of products for the current mode: search, category or everything. */
export async function listProducts({ page = 0, query = "", category = "" } = {}) {
  const params = { limit: PAGE_SIZE, skip: page * PAGE_SIZE };
  let path = "/products";
  if (query) {
    path = "/products/search";
    params.q = query;
  } else if (category) {
    path = `/products/category/${encodeURIComponent(category)}`;
  }
  const { data } = await client.get(path, { params });
  return data;
}

export async function getProduct(id) {
  const { data } = await client.get(`/products/${encodeURIComponent(id)}`);
  return data;
}

export async function listCategories() {
  const { data } = await client.get("/products/categories");
  return data;
}
