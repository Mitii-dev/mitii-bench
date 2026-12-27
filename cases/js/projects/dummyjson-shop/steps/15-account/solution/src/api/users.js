import client from "./client.js";

export async function getUser(id) {
  const { data } = await client.get(`/users/${encodeURIComponent(id)}`);
  return data;
}

/** DummyJSON returns the merged user but doesn't save the change. */
export async function updateUser(id, fields) {
  const { data } = await client.put(`/users/${encodeURIComponent(id)}`, fields);
  return data;
}
