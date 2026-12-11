import { useState } from "react";

const createAddress = (id) => ({
  id,
  street: "",
  city: "",
});

export function App() {
  const [addresses, setAddresses] = useState([createAddress(0)]);
  const [nextId, setNextId] = useState(1);
  const [errors, setErrors] = useState({});

  const addAddress = () => {
    setAddresses((current) => [...current, createAddress(nextId)]);
    setNextId((current) => current + 1);
    setErrors({});
  };

  const removeAddress = (id) => {
    if (addresses.length <= 1) return;

    setAddresses((current) => current.filter((address) => address.id !== id));
    setErrors({});
  };

  const updateAddress = (id, field, value) => {
    setAddresses((current) =>
      current.map((address) =>
        address.id === id ? { ...address, [field]: value } : address,
      ),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const nextErrors = {};

    addresses.forEach((address) => {
      const addressErrors = {};

      if (!address.street.trim()) {
        addressErrors.street = "Street is required";
      }

      if (!address.city.trim()) {
        addressErrors.city = "City is required";
      }

      if (Object.keys(addressErrors).length > 0) {
        nextErrors[address.id] = addressErrors;
      }
    });

    setErrors(nextErrors);
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Addresses</h2>

      {addresses.map((address, index) => (
        <div key={address.id} data-testid={`address-group-${index}`}>
          <h3>Address {index + 1}</h3>

          <label htmlFor={`street-${address.id}`}>Street</label>
          <input
            id={`street-${address.id}`}
            data-testid={`address-street-${index}`}
            value={address.street}
            onChange={(event) =>
              updateAddress(address.id, "street", event.target.value)
            }
          />

          {errors[address.id]?.street && (
            <p role="alert">{errors[address.id].street}</p>
          )}

          <label htmlFor={`city-${address.id}`}>City</label>
          <input
            id={`city-${address.id}`}
            data-testid={`address-city-${index}`}
            value={address.city}
            onChange={(event) =>
              updateAddress(address.id, "city", event.target.value)
            }
          />

          {errors[address.id]?.city && (
            <p role="alert">{errors[address.id].city}</p>
          )}

          {addresses.length > 1 && (
            <button
              type="button"
              data-testid={`remove-address-${index}`}
              onClick={() => removeAddress(address.id)}
            >
              Remove
            </button>
          )}
        </div>
      ))}

      <button type="button" data-testid="add-address" onClick={addAddress}>
        Add Another Address
      </button>

      <button type="submit" data-testid="submit-addresses">
        Submit
      </button>
    </form>
  );
}
