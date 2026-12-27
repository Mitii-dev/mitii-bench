import { useState } from "react";
import { addAddress, makeDefault, readAddresses, removeAddress } from "../account/addresses.js";
import { ADDRESS_FIELDS, EMPTY_ADDRESS, validateAddress } from "../checkout/address.js";

export function AddressBook({ userId }) {
  const [addresses, setAddresses] = useState(() => readAddresses(userId));
  const [draft, setDraft] = useState(EMPTY_ADDRESS);
  const [errors, setErrors] = useState({});

  function onSave(event) {
    event.preventDefault();
    const found = validateAddress(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setAddresses(addAddress(userId, draft));
    setDraft(EMPTY_ADDRESS);
  }

  return (
    <section className="address-book" data-testid="address-book">
      <h2>Address book</h2>
      <ul>
        {addresses.map((a) => (
          <li key={a.id} data-testid="saved-address">
            <span>
              {a.name}, {a.line1}, {a.city}, {a.state} {a.zip}
            </span>{" "}
            {a.isDefault ? (
              <span className="badge" data-testid="saved-address-default">
                Default
              </span>
            ) : (
              <button type="button" data-testid="address-make-default" onClick={() => setAddresses(makeDefault(userId, a.id))}>
                Make default
              </button>
            )}{" "}
            <button type="button" data-testid="address-remove" onClick={() => setAddresses(removeAddress(userId, a.id))}>
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={onSave} noValidate>
        {ADDRESS_FIELDS.map(({ key, label, autoComplete }) => (
          <label key={key}>
            {label}
            <input
              data-testid={`book-${key}`}
              autoComplete={autoComplete}
              value={draft[key]}
              onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
            />
            {errors[key] && (
              <span className="error" data-testid={`book-error-${key}`}>
                {errors[key]}
              </span>
            )}
          </label>
        ))}
        <button type="submit" data-testid="book-save">
          Save address
        </button>
      </form>
    </section>
  );
}
