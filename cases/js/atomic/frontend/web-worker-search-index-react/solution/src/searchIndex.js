export function tokenize(value) {
  return (
    String(value ?? "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

export function createEmptyIndex() {
  return {
    documents: new Map(),
    invertedIndex: new Map(),
  };
}

export function addDocument(index, document) {
  if (!document?.id || !document?.title || !document?.content) {
    throw new Error("Document ID, title, and content are required.");
  }

  const normalized = {
    id: String(document.id),
    title: String(document.title),
    content: String(document.content),
  };

  const previous = index.documents.get(normalized.id);

  if (previous) {
    const oldTerms = new Set([
      ...tokenize(previous.title),
      ...tokenize(previous.content),
    ]);

    for (const term of oldTerms) {
      const posting = index.invertedIndex.get(term);
      posting?.delete(normalized.id);

      if (posting?.size === 0) {
        index.invertedIndex.delete(term);
      }
    }
  }

  index.documents.set(normalized.id, normalized);

  const termCounts = new Map();

  for (const term of [
    ...tokenize(normalized.title),
    ...tokenize(normalized.content),
  ]) {
    termCounts.set(term, (termCounts.get(term) ?? 0) + 1);
  }

  for (const [term, count] of termCounts) {
    if (!index.invertedIndex.has(term)) {
      index.invertedIndex.set(term, new Map());
    }

    index.invertedIndex.get(term).set(normalized.id, count);
  }
}

export function buildIndex(documents) {
  const index = createEmptyIndex();

  for (const document of documents) {
    addDocument(index, document);
  }

  return index;
}

export function searchIndex(index, query) {
  const terms = [...new Set(tokenize(query))];

  if (terms.length === 0) {
    return [];
  }

  const postings = terms.map((term) => index.invertedIndex.get(term));

  if (postings.some((posting) => !posting)) {
    return [];
  }

  const candidates = [...postings[0].keys()].filter((id) =>
    postings.every((posting) => posting.has(id)),
  );

  return candidates
    .map((id) => {
      const score = postings.reduce(
        (total, posting) => total + posting.get(id),
        0,
      );

      return {
        ...index.documents.get(id),
        score,
      };
    })
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
