"use client";

import { useState } from "react";

const initialRows = [
  { name: "Charlie", department: "Engineering" },
  { name: "Alice", department: "Design" },
  { name: "Bob", department: "Marketing" },
];

export default function Page() {
  const [sortDirection, setSortDirection] = useState("none");

  const sortedRows = [...initialRows].sort((a, b) => {
    if (sortDirection === "none") return 0;

    const result = a.name.localeCompare(b.name);

    return sortDirection === "ascending" ? result : -result;
  });

  function toggleSort() {
    setSortDirection((current) =>
      current === "ascending" ? "descending" : "ascending",
    );
  }

  return (
    <main>
      <h1>Team Members</h1>

      <table>
        <thead>
          <tr>
            <th scope="col" aria-sort={sortDirection}>
              <button type="button" onClick={toggleSort}>
                Name
              </button>
            </th>
            <th scope="col">Department</th>
          </tr>
        </thead>

        <tbody>
          {sortedRows.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.department}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
