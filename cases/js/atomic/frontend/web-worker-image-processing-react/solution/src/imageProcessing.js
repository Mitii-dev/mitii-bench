export function processImage(image, operations = []) {
  let width = image.width;
  let height = image.height;
  let data = new Uint8ClampedArray(image.data);

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    data.length !== width * height * 4
  ) {
    throw new Error("Invalid image dimensions or pixel data.");
  }

  for (const operation of operations) {
    switch (operation.type) {
      case "resize":
        ({ data, width, height } = resizeImage(
          data,
          width,
          height,
          operation.width,
          operation.height,
        ));
        break;

      case "crop":
        ({ data, width, height } = cropImage(
          data,
          width,
          height,
          operation.x,
          operation.y,
          operation.width,
          operation.height,
        ));
        break;

      case "filter":
        data = applyFilter(data, operation.filter, operation.brightness);
        break;

      default:
        throw new Error(`Unsupported operation: ${operation.type}`);
    }
  }

  return { data, width, height };
}

function resizeImage(data, width, height, targetWidth, targetHeight) {
  if (
    !Number.isInteger(targetWidth) ||
    !Number.isInteger(targetHeight) ||
    targetWidth <= 0 ||
    targetHeight <= 0
  ) {
    throw new Error("Resize dimensions must be positive integers.");
  }

  const output = new Uint8ClampedArray(targetWidth * targetHeight * 4);

  for (let y = 0; y < targetHeight; y += 1) {
    for (let x = 0; x < targetWidth; x += 1) {
      const sourceX = Math.min(
        width - 1,
        Math.floor((x * width) / targetWidth),
      );
      const sourceY = Math.min(
        height - 1,
        Math.floor((y * height) / targetHeight),
      );

      const sourceIndex = (sourceY * width + sourceX) * 4;
      const targetIndex = (y * targetWidth + x) * 4;

      output.set(data.subarray(sourceIndex, sourceIndex + 4), targetIndex);
    }
  }

  return {
    data: output,
    width: targetWidth,
    height: targetHeight,
  };
}

function cropImage(data, width, height, x, y, cropWidth, cropHeight) {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    !Number.isInteger(cropWidth) ||
    !Number.isInteger(cropHeight) ||
    x < 0 ||
    y < 0 ||
    cropWidth <= 0 ||
    cropHeight <= 0 ||
    x + cropWidth > width ||
    y + cropHeight > height
  ) {
    throw new Error("Crop region is outside the image boundaries.");
  }

  const output = new Uint8ClampedArray(cropWidth * cropHeight * 4);

  for (let row = 0; row < cropHeight; row += 1) {
    const sourceStart = ((y + row) * width + x) * 4;
    const sourceEnd = sourceStart + cropWidth * 4;
    const targetStart = row * cropWidth * 4;

    output.set(data.subarray(sourceStart, sourceEnd), targetStart);
  }

  return {
    data: output,
    width: cropWidth,
    height: cropHeight,
  };
}

function applyFilter(data, filter, brightness = 0) {
  const output = new Uint8ClampedArray(data);

  if (!["grayscale", "sepia", "invert", "brightness"].includes(filter)) {
    throw new Error(`Unsupported filter: ${filter}`);
  }

  const adjustment = Number(brightness);

  if (!Number.isFinite(adjustment) || adjustment < -100 || adjustment > 100) {
    throw new Error("Brightness must be between -100 and 100.");
  }

  for (let index = 0; index < output.length; index += 4) {
    const red = output[index];
    const green = output[index + 1];
    const blue = output[index + 2];

    if (filter === "grayscale") {
      const gray = 0.299 * red + 0.587 * green + 0.114 * blue;
      output[index] = gray;
      output[index + 1] = gray;
      output[index + 2] = gray;
    } else if (filter === "sepia") {
      output[index] = 0.393 * red + 0.769 * green + 0.189 * blue;
      output[index + 1] = 0.349 * red + 0.686 * green + 0.168 * blue;
      output[index + 2] = 0.272 * red + 0.534 * green + 0.131 * blue;
    } else if (filter === "invert") {
      output[index] = 255 - red;
      output[index + 1] = 255 - green;
      output[index + 2] = 255 - blue;
    } else if (filter === "brightness") {
      const offset = (adjustment / 100) * 255;
      output[index] = red + offset;
      output[index + 1] = green + offset;
      output[index + 2] = blue + offset;
    }
  }

  return output;
}
