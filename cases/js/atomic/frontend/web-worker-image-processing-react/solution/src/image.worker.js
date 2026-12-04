import { processImage } from "./imageProcessing.js";

self.onmessage = (event) => {
  const { requestId, image, operations } = event.data ?? {};

  try {
    if (
      !requestId ||
      !image ||
      !Array.isArray(operations) ||
      !(image.data instanceof ArrayBuffer)
    ) {
      throw new Error("Invalid image processing request.");
    }

    const result = processImage(
      {
        data: new Uint8ClampedArray(image.data),
        width: image.width,
        height: image.height,
      },
      operations,
    );

    self.postMessage(
      {
        requestId,
        success: true,
        result: {
          data: result.data.buffer,
          width: result.width,
          height: result.height,
        },
      },
      [result.data.buffer],
    );
  } catch (error) {
    self.postMessage({
      requestId,
      success: false,
      error:
        error instanceof Error ? error.message : "Image processing failed.",
    });
  }
};
