import { ImageRequestError } from "./errors.mjs"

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

function entry(id, name, preset = id, options = []) {
  const headers = value => ({ "x-local-image-preset": value })
  return {
    id, name, headers: headers(preset),
    variants: options.map(option => ({id:option, headers:headers(option)})),
  }
}

export const catalog = [
  entry("gpt-image-auto", "GPT Image (Auto)", "auto", ["chatgpt-default"]),
  entry(sunburst, "GPT Image 2.6 Sunburst", sunburst, ["high-quality"]),
  entry(flare, "GPT Image 2.6 Flare", flare, ["fast"]),
  entry("gpt-image-2.5-sunburst", "GPT Image 2.5 Sunburst"),
  entry("gpt-image-2.5-flare", "GPT Image 2.5 Flare"),
  entry("gpt-image-2", "GPT Image 2"),
]

export function imageTool(id = "auto") {
  if (!presets.has(id)) throw new ImageRequestError("ChatGPT image preset is unknown.")
  const [model, quality] = presets.get(id)
  const type = "image_generation"
  if (!model) return quality ? {type, quality} : {type}
  return {type, model, quality}
}
