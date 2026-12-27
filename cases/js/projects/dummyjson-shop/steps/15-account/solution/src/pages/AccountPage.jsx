import { useEffect, useState } from "react";
import { EDITABLE_FIELDS, validateProfile, withProfile, writeProfile } from "../account/profile.js";
import { errorMessage } from "../api/client.js";
import { getUser, updateUser } from "../api/users.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { AddressBook } from "../components/AddressBook.jsx";

const LABELS = { firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone" };

export function AccountPage() {
  const { user, updateUser: updateSessionUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getUser(user.id)
      .then((data) => active && setProfile(withProfile(data)))
      .catch((error) => active && setLoadError(errorMessage(error, "Could not load your profile")));
    return () => {
      active = false;
    };
  }, [user.id]);

  function startEdit() {
    setDraft(Object.fromEntries(EDITABLE_FIELDS.map((key) => [key, profile[key] ?? ""])));
    setErrors({});
    setSaveError(null);
  }

  async function onSave(event) {
    event.preventDefault();
    const found = validateProfile(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const fields = Object.fromEntries(EDITABLE_FIELDS.map((key) => [key, draft[key].trim()]));
    setSaving(true);
    setSaveError(null);
    try {
      await updateUser(user.id, fields);
      writeProfile(user.id, fields);
      setProfile((prev) => ({ ...prev, ...fields }));
      updateSessionUser(fields);
      setDraft(null);
    } catch (error) {
      setSaveError(errorMessage(error, "Could not save your profile"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section data-testid="account-page">
      <h1>Your account</h1>
      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}
      {!profile && !loadError && <p className="muted">Loading your profile…</p>}
      {profile && !draft && (
        <dl className="profile">
          <dt>Name</dt>
          <dd data-testid="account-name">
            {profile.firstName} {profile.lastName}
          </dd>
          <dt>Username</dt>
          <dd data-testid="account-username">{profile.username}</dd>
          <dt>Email</dt>
          <dd data-testid="account-email">{profile.email}</dd>
          <dt>Phone</dt>
          <dd data-testid="account-phone">{profile.phone}</dd>
          <dt>Address</dt>
          <dd data-testid="account-address">
            {profile.address ? `${profile.address.address}, ${profile.address.city}, ${profile.address.state}` : "—"}
          </dd>
          <button type="button" data-testid="account-edit" onClick={startEdit}>
            Edit profile
          </button>
        </dl>
      )}
      {profile && draft && (
        <form className="profile-form" onSubmit={onSave} noValidate>
          {EDITABLE_FIELDS.map((key) => (
            <label key={key}>
              {LABELS[key]}
              <input
                data-testid={`profile-${key}`}
                value={draft[key]}
                onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
              />
              {errors[key] && (
                <span className="error" data-testid={`profile-error-${key}`}>
                  {errors[key]}
                </span>
              )}
            </label>
          ))}
          {saveError && (
            <p className="error" data-testid="profile-error" role="alert">
              {saveError}
            </p>
          )}
          <button type="submit" data-testid="profile-save" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </form>
      )}
      <AddressBook userId={user.id} />
    </section>
  );
}
