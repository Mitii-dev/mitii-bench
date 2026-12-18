"use client";

import { useState } from "react";

const teamMembers = [
  "Ada Lovelace",
  "Alan Turing",
  "Grace Hopper",
  "Katherine Johnson",
  "Margaret Hamilton",
  "Tim Berners-Lee",
  "Dennis Ritchie",
];

const PAGE_SIZE = 3;

export default function Page() {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(teamMembers.length / PAGE_SIZE);

  const visibleMembers = teamMembers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <main>
      <h1>Team Members</h1>

      <ul>
        {visibleMembers.map((member) => (
          <li key={member}>{member}</li>
        ))}
      </ul>

      <nav aria-label="Pagination">
        <button
          type="button"
          onClick={() => setCurrentPage((page) => page - 1)}
          disabled={currentPage === 1}
        >
          Previous page
        </button>

        {Array.from({ length: totalPages }, (_, index) => {
          const page = index + 1;

          return (
            <button
              key={page}
              type="button"
              onClick={() => setCurrentPage(page)}
              aria-current={currentPage === page ? "page" : undefined}
            >
              Page {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCurrentPage((page) => page + 1)}
          disabled={currentPage === totalPages}
        >
          Next page
        </button>
      </nav>
    </main>
  );
}
