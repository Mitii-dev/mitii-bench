import { useState } from "react";

const statesByCountry = {
  India: ["Karnataka", "Maharashtra"],
  USA: ["California", "Texas"],
};

export function App() {
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");

  const handleCountryChange = (event) => {
    setCountry(event.target.value);
    setState("");
  };

  return (
    <main>
      <h1>Location Details</h1>

      <div>
        <label htmlFor="country">Country</label>
        <select id="country" value={country} onChange={handleCountryChange}>
          <option value="">Select Country</option>
          <option value="India">India</option>
          <option value="USA">USA</option>
        </select>
      </div>

      <div>
        <label htmlFor="state">State</label>
        <select
          id="state"
          value={state}
          disabled={!country}
          onChange={(event) => setState(event.target.value)}
        >
          <option value="">Select State</option>
          {(statesByCountry[country] || []).map((stateName) => (
            <option key={stateName} value={stateName}>
              {stateName}
            </option>
          ))}
        </select>
      </div>
    </main>
  );
}
