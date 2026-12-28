// Auto follows the Responses API image tool default, independently of the
// chat model. Only explicit presets pin an image model version.
const flare = "gpt-image-2.6-flare"
const sunburst = "gpt-image-2.6-sunburst"
const presets = new Map([
  ["auto", [null, "high"]],
  ["fast", [flare, "medium"]],
  ["high-quality", [sunburst, "max"]],
  [flare, [flare, "high"]],
  [sunburst, [sunburst, "high"]],
  ["gpt-image-2.5-flare", ["gpt-image-2.5-flare", "high"]],
  ["gpt-image-2.5-sunburst", ["gpt-image-2.5-sunburst", "high"]],
  ["gpt-image-2", ["gpt-image-2", "high"]],
  ["chatgpt-default", [null, null]],
])

export const variants = Array.from(presets.keys(), id => ({
  id, headers: { "x-local-image-preset": id },
}))

export function imageTool(id = "auto") {
  if (!presets.has(id)) throw Error("ChatGPT image preset is unknown.")
  const [model, quality] = presets.get(id)
  const type = "image_generation"
  if (!model) return quality ? {type, quality} : {type}
  return {type, model, quality}
}
