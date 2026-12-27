import client from "./client.js";

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "price-asc", label: "Price: low to high", sortBy: "price", order: "asc" },
  { value: "price-desc", label: "Price: high to low", sortBy: "price", order: "desc" },
  { value: "rating-desc", label: "Customer rating", sortBy: "rating", order: "desc" },
  { value: "discount-desc", label: "Biggest discount", sortBy: "discountPercentage", order: "desc" },
  { value: "title-asc", label: "Name: A to Z", sortBy: "title", order: "asc" },
];

/** One page of products for the current mode: search, category or everything. */
export async function listProducts({ page = 0, query = "", category = "", sort = "relevance" } = {}) {
  const params = { limit: PAGE_SIZE, skip: page * PAGE_SIZE };
  const sortOption = SORT_OPTIONS.find((o) => o.value === sort);
  if (sortOption?.sortBy) {
    params.sortBy = sortOption.sortBy;
    params.order = sortOption.order;
  }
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

/** Every product in one request (`limit=0`), for the admin table. */
export async function listAllProducts() {
  const { data } = await client.get("/products", { params: { limit: 0 } });
  return data.products;
}

/** DummyJSON answers writes as if they worked but never saves them. */
export async function createProduct(fields) {
  const { data } = await client.post("/products/add", fields);
  return data;
}

export async function updateProduct(id, fields) {
  const { data } = await client.put(`/products/${encodeURIComponent(id)}`, fields);
  return data;
}

export async function deleteProduct(id) {
  const { data } = await client.delete(`/products/${encodeURIComponent(id)}`);
  return data;
}

export async function listCategories() {
  const { data } = await client.get("/products/categories");
  return data;
}
