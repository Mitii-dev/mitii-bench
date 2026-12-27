import { describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { fixtures } from "./support/dummyjson.js";
import { loginViaForm, readJson, renderApp, SECOND_SESSION, setupShopTest, waitForUser } from "./support/app.js";

const api = setupShopTest();
const USERS = fixtures.users.users ?? fixtures.users;
const EMILY = USERS.find((u) => u.id === 1);
const AVERY = USERS.find((u) => u.id === 16);
const PROFILE_KEY = "shop:profile:1";
const ADDRESSES_KEY = "shop:addresses:1";
const SAFE_FIELDS = ["firstName", "lastName", "email", "phone"];
const text = (el) => el.textContent.trim();
const saved = () => screen.queryAllByTestId("saved-address");
const storedAddresses = () => readJson(ADDRESSES_KEY) ?? [];
const HOME = { name: "Emily Johnson", line1: "626 Main Street", city: "Phoenix", state: "AZ", zip: "85001", phone: "6025550100" };
const WORK = { name: "Emily J.", line1: "1 Office Park", city: "Tempe", state: "AZ", zip: "85281", phone: "4805550199" };

function sensitiveValues(user) {
  return [user.password, user.ssn, user.ein, user.bank.cardNumber, user.bank.iban, user.crypto.wallet, user.ip, user.macAddress, user.userAgent];
}

function allStorage() {
  const values = [];
  for (const store of [localStorage, sessionStorage]) {
    for (let i = 0; i < store.length; i += 1) values.push(store.getItem(store.key(i)));
  }
  return values.join("\n");
}

async function openAccount(session = true) {
  const view = await renderApp({ path: "/account", session });
  await screen.findByTestId("account-page");
  await waitFor(() => expect(screen.getByTestId("account-email")).not.toBeEmptyDOMElement());
  return view;
}

async function fill(user, prefix, values) {
  for (const [field, value] of Object.entries(values)) {
    const input = screen.getByTestId(`${prefix}-${field}`);
    await user.clear(input);
    if (value) await user.type(input, value);
  }
}

async function addAddress(user, values) {
  await fill(user, "book", values);
  await user.click(screen.getByTestId("book-save"));
}

describe("step 15: account", () => {
  it("is only for logged-in users", async () => {
    await renderApp({ path: "/account" });
    await screen.findByTestId("login-page");
  });

  it("shows the profile from GET /users/:id", async () => {
    await openAccount();
    expect(api.lastRequest("GET", "/users/:id").path).toBe("/users/1");
    expect(text(screen.getByTestId("account-name"))).toBe("Emily Johnson");
    expect(text(screen.getByTestId("account-email"))).toBe(EMILY.email);
    expect(text(screen.getByTestId("account-phone"))).toBe(EMILY.phone);
    expect(text(screen.getByTestId("account-username"))).toBe("emilys");
    expect(screen.getByTestId("account-address")).toHaveTextContent(EMILY.address.city);
  });

  it("never shows or stores sensitive user data", async () => {
    const { user } = await renderApp({ path: "/login" });
    await loginViaForm(user);
    await waitForUser("Emily");
    window.location.hash = "#/account";
    await screen.findByTestId("account-page");
    await waitFor(() => expect(text(screen.getByTestId("account-email"))).toBe(EMILY.email));
    await user.click(screen.getByTestId("account-edit"));
    await fill(user, "profile", { phone: "+1 602-555-0100" });
    await user.click(screen.getByTestId("profile-save"));
    await waitFor(() => expect(text(screen.getByTestId("account-phone"))).toBe("+1 602-555-0100"));

    const html = document.body.innerHTML;
    const storage = allStorage();
    for (const value of sensitiveValues(EMILY)) {
      expect(html).not.toContain(value);
      expect(storage).not.toContain(value);
    }
  });

  it("edits the profile with PUT /users/:id, sending only the edited fields", async () => {
    const { user } = await openAccount();
    await user.click(screen.getByTestId("account-edit"));
    expect(screen.getByTestId("profile-firstName")).toHaveValue("Emily");
    await fill(user, "profile", { firstName: "Emmy", email: "emmy@example.com" });
    await user.click(screen.getByTestId("profile-save"));

    await waitFor(() => expect(text(screen.getByTestId("account-name"))).toBe("Emmy Johnson"));
    expect(text(screen.getByTestId("account-email"))).toBe("emmy@example.com");
    const put = api.lastRequest("PUT", "/users/:id");
    expect(put.path).toBe("/users/1");
    expect(Object.keys(put.body).every((key) => SAFE_FIELDS.includes(key))).toBe(true);
    expect(put.body).toMatchObject({ firstName: "Emmy", email: "emmy@example.com" });
    expect(readJson(PROFILE_KEY)).toMatchObject({ firstName: "Emmy", email: "emmy@example.com" });
    await waitFor(() => expect(screen.getByTestId("user-menu")).toHaveTextContent("Emmy"));
  });

  it("keeps profile edits after a reload, also in the header", async () => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ firstName: "Emmy", lastName: "Johnson", email: "emmy@example.com", phone: EMILY.phone }));
    await openAccount();
    await waitFor(() => expect(text(screen.getByTestId("account-email"))).toBe("emmy@example.com"));
    expect(text(screen.getByTestId("account-name"))).toBe("Emmy Johnson");
    await waitFor(() => expect(screen.getByTestId("user-menu")).toHaveTextContent("Emmy"));
  });

  it("validates the profile before saving", async () => {
    const { user } = await openAccount();
    await user.click(screen.getByTestId("account-edit"));
    await fill(user, "profile", { firstName: "", email: "not-an-email" });
    await user.click(screen.getByTestId("profile-save"));
    expect(await screen.findByTestId("profile-error-firstName")).toBeInTheDocument();
    expect(screen.getByTestId("profile-error-email")).toBeInTheDocument();
    expect(api.requestsTo("PUT", "/users/:id")).toHaveLength(0);
  });

  it("keeps the old profile when saving fails", async () => {
    api.fail("PUT", "/users/:id", 500, { message: "Profile service down" });
    const { user } = await openAccount();
    await user.click(screen.getByTestId("account-edit"));
    await fill(user, "profile", { firstName: "Emmy" });
    await user.click(screen.getByTestId("profile-save"));
    expect(await screen.findByTestId("profile-error")).toHaveTextContent("Profile service down");
    expect(readJson(PROFILE_KEY)).toBeNull();
    expect(screen.getByTestId("user-menu")).toHaveTextContent("Emily");
  });

  it("manages an address book with exactly one default", async () => {
    const { user } = await openAccount();
    await addAddress(user, HOME);
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(within(saved()[0]).getByTestId("saved-address-default")).toBeInTheDocument();

    await addAddress(user, WORK);
    await waitFor(() => expect(saved()).toHaveLength(2));
    expect(storedAddresses().filter((a) => a.isDefault)).toHaveLength(1);
    expect(storedAddresses().find((a) => a.isDefault)).toMatchObject({ line1: HOME.line1 });

    const work = saved().find((s) => s.textContent.includes(WORK.line1));
    await user.click(within(work).getByTestId("address-make-default"));
    await waitFor(() => expect(storedAddresses().find((a) => a.isDefault)).toMatchObject({ line1: WORK.line1 }));
    expect(storedAddresses().filter((a) => a.isDefault)).toHaveLength(1);

    const defaultEntry = saved().find((s) => s.textContent.includes(WORK.line1));
    await user.click(within(defaultEntry).getByTestId("address-remove"));
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(storedAddresses()).toEqual([expect.objectContaining({ line1: HOME.line1, isDefault: true })]);
  });

  it("validates addresses like checkout does", async () => {
    const { user } = await openAccount();
    await addAddress(user, { ...HOME, zip: "123", phone: "12" });
    expect(await screen.findByTestId("book-error-zip")).toBeInTheDocument();
    expect(screen.getByTestId("book-error-phone")).toBeInTheDocument();
    expect(storedAddresses()).toEqual([]);
  });

  it("checkout starts with the default address", async () => {
    localStorage.setItem(
      ADDRESSES_KEY,
      JSON.stringify([
        { id: "a1", ...HOME, isDefault: false },
        { id: "a2", ...WORK, isDefault: true },
      ]),
    );
    await renderApp({ path: "/checkout", session: true });
    await screen.findByTestId("checkout-page");
    await waitFor(() => expect(screen.getByTestId("address-line1")).toHaveValue(WORK.line1));
    expect(screen.getByTestId("address-city")).toHaveValue(WORK.city);
    expect(screen.getByTestId("address-zip")).toHaveValue(WORK.zip);
  });

  it("each user has their own profile and address book", async () => {
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify([{ id: "a1", ...HOME, isDefault: true }]));
    await openAccount(SECOND_SESSION);
    expect(api.lastRequest("GET", "/users/:id").path).toBe("/users/16");
    expect(text(screen.getByTestId("account-email"))).toBe(AVERY.email);
    expect(saved()).toHaveLength(0);

    cleanup();
    await openAccount();
    await waitFor(() => expect(saved()).toHaveLength(1));
  });
});
