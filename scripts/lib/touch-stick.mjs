/** The point where a full push on the fixed walk stick lands, for a real touch event. */
export async function stickPoint(scene, direction) {
  const { x, y, width, height } = await scene.locator(`[data-stick] [data-direction="${direction}"]`).boundingBox();
  return { x: x + width / 2, y: y + height / 2 };
}
