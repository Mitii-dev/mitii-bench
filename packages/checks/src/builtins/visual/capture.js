export async function captureScreenshot(page, { fullPage = true } = {}) {
  return page.screenshot({ fullPage, type: "png" });
}
