import { Model, Plugin, Provider } from "@opencode/plugin"
import { createServer } from "node:http"
import { randomBytes } from "node:crypto"
import { handle } from "./bridge.mjs"
import { chatGPT } from "./responses.mjs"
import { variants } from "./presets.mjs"

export default Plugin.define({
  id: "chatgpt-image",
  async setup(ctx) {
    const token = randomBytes(32).toString("hex")
    const server = createServer((req, res) => {
      if (req.headers["x-local-image-token"] !== token) {
        res.writeHead(403).end()
        return
      }
      void handle(req, res, chatGPT(ctx))
    })
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject)
      server.listen(0, "127.0.0.1", resolve)
    })
    server.unref()
    const address = server.address()
    if (!address || typeof address === "string") throw Error("Loopback unavailable")
    const id = Provider.ID.make("chatgpt-local")
    const model = Model.Info.default(id, Model.ID.make("chatgpt-image"))
    const pkg = "@opencode/ai/providers/openai/images"
    try {
      await ctx.provider.transform(editor => editor.add({
        info: {
          ...Provider.Info.empty(id), name: "ChatGPT via OpenCode", activation: "enabled",
          package: pkg, settings: { baseURL: `http://127.0.0.1:${address.port}/v1` },
          headers: { "x-local-image-token": token },
        },
        models: [{
          ...model, type: "image", name: "ChatGPT Image (OpenAI sign-in)", package: pkg, variants,
          capabilities: { ...model.capabilities, tools: false, input: ["text", "image"], output: ["image"] },
        }],
      }))
    } catch (error) {
      server.close()
      throw error
    }
    return () => { server.close() }
  },
})
