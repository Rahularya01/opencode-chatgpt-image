import { imageTool } from "./presets.mjs"
const base = "https://chatgpt.com/backend-api/codex"

async function auth(ctx) {
  const connections = ctx.integration.connection
  const active = await connections.active("openai")
  const credential = active && await connections.resolve(active)
  if (credential?.type !== "oauth" || !credential.access)
    throw Error("Connect OpenAI using Sign in with ChatGPT in OpenCode.")
  const {data:provider} = await ctx.provider.get({providerID:"openai"})
  if (provider?.settings?.baseURL?.replace(/\/$/, "") !== base)
    throw Error("The active OpenAI provider is not configured for ChatGPT.")
  if ((await connections.active("openai"))?.id !== active.id)
    throw Error("OpenAI account changed. Retry the image request.")
  const headers = new Headers({
    Authorization: `Bearer ${credential.access}`,
    "Content-Type":"application/json", Accept:"text/event-stream",
  })
  for (const name of ["originator","x-codex-beta-features","chatgpt-account-id"]) {
    const value = provider.headers?.[name]
    if (value) headers.set(name, value)
  }
  return headers
}

function image(item) {
  if (item?.type !== "image_generation_call" || !item.result) return
  const bytes = Buffer.from(item.result, "base64")
  if (bytes.length < 12 || bytes.length > 48 * 1024 * 1024)
    throw Error("Invalid ChatGPT image size.")
  if (bytes.readUInt32BE(0) === 0x89504e47 || bytes.readUInt16BE(0) === 0xffd8 ||
      bytes.toString("ascii",8,12) === "WEBP") return bytes
  throw Error("Unsupported image format from ChatGPT.")
}

function parse(event) {
  if (event.type === "error" || event.type === "response.failed" || event.type === "response.incomplete")
    throw Error("ChatGPT did not complete the image request. Check account limits and image access.")
  if (event.type === "response.output_item.done") return image(event.item)
  if (event.type === "response.completed" || event.object === "response") {
    const output = (event.response ?? event).output ?? []
    return image(output.find(item => item.type === "image_generation_call" && item.result))
  }
}

async function receive(response) {
  if (response.status === 401) throw Error("OpenCode's ChatGPT sign-in expired. Reconnect OpenAI.")
  if (response.status === 429) throw Error("ChatGPT usage limit reached. Try again later.")
  if (!response.ok) {
    await response.body?.cancel()
    throw Error(`ChatGPT rejected the image request (HTTP ${response.status}). The active account or model may not support image generation.`)
  }
  if (response.headers.get("content-type")?.includes("application/json"))
    return parse(await response.json())
  let pending = ""
  const decoder = new TextDecoder()
  for await (const chunk of response.body) {
    pending += decoder.decode(chunk,{stream:true})
    if (pending.length > 80 * 1024 * 1024) throw Error("ChatGPT event too large.")
    const lines = pending.split("\n")
    pending = lines.pop()
    for (const line of lines) {
      if (!line.startsWith("data:")) continue
      const data = line.slice(5).trim()
      if (!data || data === "[DONE]") continue
      const result = parse(JSON.parse(data))
      if (result) return result
    }
  }
}

export function chatGPT(ctx, request = fetch) {
  return async (prompt, size, inputs, signal, preset) => {
    const tool = imageTool(preset)
    const headers = await auth(ctx)
    const content = [{type:"input_text",text: size && size !== "auto" ? `${prompt}\nRequested dimensions: ${size}` : prompt}]
    for (const url of inputs) content.push({type:"input_image",image_url:url})
    const response = await request(`${base}/responses`, {
      method:"POST", headers, redirect:"error",
      signal:AbortSignal.any([signal, AbortSignal.timeout(480000)]),
      body: JSON.stringify({
        model:"gpt-6.3-astra", stream:true, store:false,
        instructions:"Use image_generation once to create or edit the requested image using all supplied references.",
        input:[{role:"user",content}], tools:[tool], tool_choice:"required",
      }),
    })
    const bytes = await receive(response)
    if (!bytes) throw Error("ChatGPT returned no image. Check image generation access on the active OpenAI account.")
    return bytes
  }
}
