import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

export function comparePng(actualBuffer, baselineBuffer, threshold = 0.1) {
  const actual = PNG.sync.read(actualBuffer);
  const baseline = PNG.sync.read(baselineBuffer);
  if (actual.width !== baseline.width || actual.height !== baseline.height) {
    return {
      matched: false,
      diffPixels: actual.width * actual.height,
      diffRatio: 1,
      reason: `size ${actual.width}x${actual.height} != baseline ${baseline.width}x${baseline.height}`,
      diff: null,
    };
  }

  const diff = new PNG({ width: actual.width, height: actual.height });
  const diffPixels = pixelmatch(
    actual.data,
    baseline.data,
    diff.data,
    actual.width,
    actual.height,
    { threshold },
  );
  const total = actual.width * actual.height;
  return {
    matched: true,
    diffPixels,
    diffRatio: total === 0 ? 0 : diffPixels / total,
    diff: PNG.sync.write(diff),
  };
}
