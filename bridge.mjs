const limit = 48 * 1024 * 1024
let busy = false

export async function handle(req, res, backend) {
  const fail = (code, message) => {
    res.writeHead(code, {"content-type":"application/json"})
    res.end(JSON.stringify({error:{message}}))
  }
  if (req.method !== "POST" || !/^\/v1\/images\/(generations|edits)$/.test(req.url)) return fail(404,"Unknown image endpoint")
  // Failures use 400 because OpenCode retries 409, 429 and 5xx responses.
  if (busy) return fail(400, "A ChatGPT image request is already running")
  busy = true
  const abort = new AbortController()
  res.once("close", () => abort.abort())
  try {
    const chunks = []
    let total = 0
    for await (const chunk of req) {
      total += chunk.length
      if (total > limit) return fail(413,"Image request too large")
      chunks.push(chunk)
    }
    const body = Buffer.concat(chunks)
    const inputs = []
    let data
    if (req.url.endsWith("/edits")) {
      const form = await new Response(body, {headers: {"content-type":req.headers["content-type"]}}).formData()
      data = Object.fromEntries(form)
      if (form.has("mask")) return fail(400,"Masked edits are unsupported")
      for (const [key, file] of form) {
        if (!/^image(\[\d*\])?$/.test(key) || typeof file === "string") continue
        if (!["image/png","image/jpeg","image/webp"].includes(file.type) || inputs.length >= 16)
          return fail(400,"Use up to 16 PNG, JPEG or WebP references")
        inputs.push(`data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`)
      }
      if (!inputs.length) return fail(400,"No reference images received")
    } else data = JSON.parse(body.toString())
    if (typeof data.prompt !== "string" || !data.prompt.trim() || Number(data.n ?? 1) !== 1)
      return fail(400,"Provide a prompt for one image")
    const bytes = await backend(data.prompt, data.size, inputs, abort.signal, req.headers["x-local-image-preset"])
    res.writeHead(200, {"content-type":"application/json"})
    res.end(JSON.stringify({created:Math.floor(Date.now()/1000), data:[{b64_json:bytes.toString("base64")}]}))
  } catch (error) {
    // Only messages written by this plugin pass through; anything else could
    // carry request details, so it is replaced.
    const safe = /^(ChatGPT |OpenCode's |The active OpenAI |OpenAI account |Connect OpenAI )/.test(error.message)
    if (!res.destroyed) fail(400, safe ? error.message : "ChatGPT image request failed. Check the connection and response format.")
  } finally {
    busy = false
  }
}
