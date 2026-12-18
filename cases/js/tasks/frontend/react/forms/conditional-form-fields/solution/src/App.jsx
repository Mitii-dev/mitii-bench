import { useState } from "react";

export function App() {
  const [employmentStatus, setEmploymentStatus] = useState("");

  return (
    <main>
      <h1>Employment Details</h1>

      <fieldset>
        <legend>Are you currently employed?</legend>

        <label>
          <input
            type="radio"
            name="employmentStatus"
            value="yes"
            checked={employmentStatus === "yes"}
            onChange={(event) => setEmploymentStatus(event.target.value)}
          />
          Yes
        </label>

        <label>
          <input
            type="radio"
            name="employmentStatus"
            value="no"
            checked={employmentStatus === "no"}
            onChange={(event) => setEmploymentStatus(event.target.value)}
          />
          No
        </label>
      </fieldset>

      {employmentStatus === "yes" && (
        <div>
          <label htmlFor="company-name">Company Name</label>
          <input id="company-name" name="companyName" type="text" />
        </div>
      )}
    </main>
  );
}
