#!/usr/bin/env node
// Re-record the trimmed DummyJSON fixtures used by the hidden tests:
//   node cases/js/projects/dummyjson-shop/scripts/record-fixtures.mjs
// Hidden tests never touch the network; they read these files through MSW.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://dummyjson.com";
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "steps", "01-login-fetch", "tests", "fixtures");
const PRODUCT_COUNT = 30;
const PRODUCT_FIELDS = [
  "id",
  "title",
  "description",
  "category",
  "price",
  "discountPercentage",
  "rating",
  "stock",
  "brand",
  "thumbnail",
  "reviews",
  "tags",
  "sku",
  "weight",
  "dimensions",
  "warrantyInformation",
  "shippingInformation",
  "availabilityStatus",
  "returnPolicy",
  "minimumOrderQuantity",
  "meta",
  "images",
];
const SECOND_USER = { username: "averyp", password: "averyppass", token: "test-access-token-16" };
const PROFILE_IDS = [1, 16];

async function getJson(path, init) {
  const res = await fetch(`${API}${path}`, init);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

function pick(obj, keys) {
  return Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));
}

function write(name, data) {
  writeFileSync(join(out, name), `${JSON.stringify(data, null, 2)}\n`);
  console.log(`wrote ${name}`);
}

mkdirSync(out, { recursive: true });

const login = await getJson("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: "emilys", password: "emilyspass" }),
});
write("auth-login.json", {
  ...pick(login, ["id", "username", "email", "firstName", "lastName", "gender", "image"]),
  accessToken: "test-access-token",
  refreshToken: "test-refresh-token",
});

const me = await getJson("/auth/me", { headers: { Authorization: `Bearer ${login.accessToken}` } });
write("auth-me.json", pick(me, ["id", "username", "email", "firstName", "lastName", "gender", "image", "role"]));

const { products } = await getJson(`/products?limit=${PRODUCT_COUNT}&skip=0`);
write(
  "products.json",
  products.map((p) => {
    const product = pick(p, PRODUCT_FIELDS);
    product.reviews = (product.reviews ?? []).slice(0, 3).map((r) => pick(r, ["rating", "comment", "date", "reviewerName"]));
    product.meta = pick(product.meta ?? {}, ["createdAt", "updatedAt"]);
    product.images = (product.images ?? []).slice(0, 2);
    return product;
  }),
);

const login2 = await getJson("/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: SECOND_USER.username, password: SECOND_USER.password }),
});
write("auth-login-averyp.json", {
  ...pick(login2, ["id", "username", "email", "firstName", "lastName", "gender", "image"]),
  accessToken: SECOND_USER.token,
  refreshToken: `${SECOND_USER.token}-refresh`,
});
const me2 = await getJson("/auth/me", { headers: { Authorization: `Bearer ${login2.accessToken}` } });
write("auth-me-averyp.json", pick(me2, ["id", "username", "email", "firstName", "lastName", "gender", "image", "role"]));

// Full user records, sensitive fields included: the app must never show or store them.
write("users.json", await Promise.all(PROFILE_IDS.map((id) => getJson(`/users/${id}`))));

write("categories.json", await getJson("/products/categories"));
write("category-list.json", await getJson("/products/category-list"));
