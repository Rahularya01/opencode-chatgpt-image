import test from "node:test"
import assert from "node:assert/strict"
import { chatGPT } from "./responses.mjs"
import { imageTool, catalog } from "./presets.mjs"

const baseURL = "https://chatgpt.com/backend-api/codex"
const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
const args = ["sample", "1024x1024", [`data:image/png;base64,${png}`], new AbortController().signal]
function fixture() {
  const state = {id:"first",type:"oauth",baseURL}
  const ctx = {
    integration:{connection:{
      active:async () => ({id:state.id}),
      resolve:async ({id}) => ({type:state.type,access:id,refresh:"unused"}),
    }},
    provider:{get:async () => ({data:{settings:{baseURL:state.baseURL},headers:{"chatgpt-account-id":state.id}}})},
  }
  return {state,ctx}
}

test("active account is resolved per request and reference images reach Responses",async () => {
  const {state,ctx} = fixture()
  const backend = chatGPT(ctx,async (url,opts) => {
    assert.equal(url,`${baseURL}/responses`)
    assert.equal(opts.redirect,"error")
    assert.equal(opts.headers.get("authorization"),`Bearer ${state.id}`)
    assert.equal(opts.headers.get("chatgpt-account-id"),state.id)
    assert.equal(JSON.parse(opts.body).input[0].content[1].image_url,args[2][0])
    const event = {type:"response.output_item.done",item:{type:"image_generation_call",result:png}}
    return new Response(`data: ${JSON.stringify(event)}\r\n\r\n`)
  })
  for (state.id of ["first","second"]) assert.equal((await backend(...args)).toString("base64"),png)
})

test("rejects API keys, redirected providers and account races before sending",async () => {
  const {state,ctx} = fixture()
  const backend = chatGPT(ctx,async () => assert.fail("unexpected request"))
  state.type = "key"
  await assert.rejects(backend(...args),/Sign in/)
  state.type = "oauth"
  state.baseURL += ".invalid"
  await assert.rejects(backend(...args),/provider/)
  state.baseURL = baseURL
  ctx.integration.connection.active = async () => ({id:state.id += "x"})
  await assert.rejects(backend(...args),/account changed/)
})

test("reports expired credentials and missing image results",async () => {
  const {ctx} = fixture()
  await assert.rejects(chatGPT(ctx,async () => new Response("",{status:401}))(...args),/expired/)
  await assert.rejects(chatGPT(ctx,async () => new Response("data: [DONE]\n"))(...args),/no image/)
})

test("auto leaves model selection to OpenAI with high quality for generation and edits", async () => {
  const {ctx} = fixture()
  const backend = chatGPT(ctx,async (_,opts) => {
    assert.deepEqual(JSON.parse(opts.body).tools,[{type:"image_generation",quality:"high"}])
    return Response.json({object:"response",output:[{type:"image_generation_call",result:png}]})
  })
  await backend("sample",undefined,[],args[3])
  await backend(...args,"auto")
  assert.deepEqual(imageTool("chatgpt-default"),{type:"image_generation"})
  assert.throws(() => imageTool("unknown"),/unknown/)
})

test("each named model and quality variant sends its requested tool settings", async () => {
  const {ctx} = fixture()
  const expected = {
    auto:[undefined,"high"],
    fast:["gpt-image-2.6-flare","medium"],
    "high-quality":["gpt-image-2.6-sunburst","max"],
    "gpt-image-2.6-sunburst":["gpt-image-2.6-sunburst","high"],
    "gpt-image-2.6-flare":["gpt-image-2.6-flare","high"],
    "gpt-image-2.5-sunburst":["gpt-image-2.5-sunburst","high"],
    "gpt-image-2.5-flare":["gpt-image-2.5-flare","high"],
    "gpt-image-2":["gpt-image-2","high"],
    "chatgpt-default":[undefined,undefined],
  }
  const variants = catalog.flatMap(entry => [
    {id:entry.id === "gpt-image-auto" ? "auto" : entry.id, headers:entry.headers},
    ...entry.variants,
  ])
  assert.deepEqual(variants.map(v => v.id).sort(),Object.keys(expected).sort())
  for (const {id,headers} of variants) {
    const backend = chatGPT(ctx,async (_,opts) => {
      const [tool] = JSON.parse(opts.body).tools
      assert.deepEqual([tool.model,tool.quality],expected[id])
      assert.equal(opts.headers.has("x-local-image-preset"),false)
      return Response.json({object:"response",output:[{type:"image_generation_call",result:png}]})
    })
    await backend(...args,headers["x-local-image-preset"])
  }
})

const sse = event => new Response(`data: ${JSON.stringify(event)}\n\n`)
async function message(response) {
  const {ctx} = fixture()
  try { await chatGPT(ctx,async () => response)(...args) } catch (error) { return error.message }
  assert.fail("expected a rejection")
}

test("failures report the upstream code without its free text",async () => {
  const secret = "private prompt text"
  for (const response of [
    sse({type:"response.failed",response:{error:{code:"content_policy_violation",message:secret}}}),
    sse({type:"response.incomplete",response:{incomplete_details:{reason:"content_policy_violation"}}}),
    sse({type:"error",code:"content_policy_violation",message:secret}),
    sse({type:"error",error:{code:"content_policy_violation",message:secret}}),
    Response.json({error:{code:"content_policy_violation",message:secret}},{status:400}),
  ]) {
    const text = await message(response)
    assert.match(text,/^ChatGPT .* Reason: content_policy_violation\.$/)
    assert.doesNotMatch(text,/private/)
  }
})

test("unusable upstream codes and bodies fall back to the general message",async () => {
  for (const response of [
    sse({type:"error",code:"private prompt text"}),
    Response.json({error:{code:{nested:true}}},{status:400}),
    new Response("<html>",{status:502}),
    new Response("x".repeat(100_000),{status:400}),
    new Response(null,{status:400}),
  ]) assert.doesNotMatch(await message(response),/Reason:|private/)
})

test("oversized JSON is rejected during streaming and the reader is cancelled",async () => {
  const chunk = new Uint8Array(1024 * 1024)
  let cancelled = false
  const body = new ReadableStream({
    pull(controller) { controller.enqueue(chunk) },
    cancel() { cancelled = true },
  })
  const response = new Response(body,{headers:{"content-type":"application/json"}})
  assert.equal(await message(response),"ChatGPT response too large.")
  assert.equal(cancelled,true)
})

test("usage limits never use wording that OpenCode would retry",async () => {
  for (const response of [
    new Response("",{status:429}),
    sse({type:"response.failed",response:{error:{code:"rate_limit_exceeded"}}}),
    Response.json({error:{type:"usage_limit_reached"}},{status:403}),
  ]) assert.equal(await message(response),"ChatGPT usage limit reached. Try again later.")
})

test("timeouts and unusable images have their own messages",async () => {
  const {ctx} = fixture()
  const hang = (_,{signal}) => new Promise((_,reject) => {
    if (signal.aborted) return reject(signal.reason)
    const keepAlive = setTimeout(() => {},5000)
    signal.addEventListener("abort",() => { clearTimeout(keepAlive); reject(signal.reason) })
  })
  await assert.rejects(chatGPT(ctx,hang,5)(...args),/^Error: ChatGPT image request timed out/)
  const cancel = new AbortController()
  const cancelled = chatGPT(ctx,hang)(args[0],args[1],args[2],cancel.signal)
  cancel.abort()
  await assert.rejects(cancelled,{name:"AbortError"})
  const result = bytes => sse({type:"response.output_item.done",item:{type:"image_generation_call",result:Buffer.alloc(bytes).toString("base64")}})
  assert.match(await message(result(20)),/^ChatGPT returned an unsupported image format/)
  assert.match(await message(result(4)),/^ChatGPT returned an empty or oversized image/)
})
