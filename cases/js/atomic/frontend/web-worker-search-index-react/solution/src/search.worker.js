import { addDocument, createEmptyIndex, searchIndex } from "./searchIndex.js";

let currentIndex = createEmptyIndex();
const cancelledBuilds = new Set();

function yieldToWorker() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function buildSearchIndex(requestId, documents) {
  const temporaryIndex = createEmptyIndex();
  const total = documents.length;

  if (total === 0) {
    currentIndex = temporaryIndex;
    self.postMessage({
      type: "progress",
      requestId,
      progress: 100,
    });
    self.postMessage({
      type: "built",
      requestId,
      count: 0,
    });
    return;
  }

  for (let i = 0; i < total; i += 1) {
    if (cancelledBuilds.has(requestId)) {
      cancelledBuilds.delete(requestId);

      self.postMessage({
        type: "cancelled",
        requestId,
      });
      return;
    }

    addDocument(temporaryIndex, documents[i]);

    self.postMessage({
      type: "progress",
      requestId,
      progress: Math.round(((i + 1) / total) * 100),
    });

    // Yield so the worker can receive cancellation messages.
    await yieldToWorker();
  }

  if (cancelledBuilds.has(requestId)) {
    cancelledBuilds.delete(requestId);

    self.postMessage({
      type: "cancelled",
      requestId,
    });
    return;
  }

  currentIndex = temporaryIndex;

  self.postMessage({
    type: "built",
    requestId,
    count: currentIndex.documents.size,
  });
}

self.onmessage = async (event) => {
  const message = event.data;
  const { type, requestId } = message;

  try {
    switch (type) {
      case "build": {
        await buildSearchIndex(requestId, message.documents);
        break;
      }

      case "cancel": {
        cancelledBuilds.add(requestId);
        break;
      }

      case "search": {
        self.postMessage({
          type: "results",
          requestId,
          results: searchIndex(currentIndex, message.query),
        });
        break;
      }

      case "update": {
        addDocument(currentIndex, message.document);

        self.postMessage({
          type: "updated",
          requestId,
          documentId: message.document.id,
        });
        break;
      }

      default:
        throw new Error(`Unsupported worker message: ${type}`);
    }
  } catch (error) {
    self.postMessage({
      type: "error",
      requestId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
