import test from "node:test"
import assert from "node:assert/strict"
import plugin from "./index.ts"
import { catalog } from "./presets.mjs"

async function load(t) {
  let added
  const cleanup = await plugin.setup({
    provider:{transform:async callback => callback({add:entry => { added = entry }})},
  })
  t.after(cleanup)
  return {added, cleanup}
}

test("setup registers every catalog entry as a ChatGPT image model",async t => {
  const {added} = await load(t)
  assert.equal(plugin.id,"chatgpt-image")
  assert.equal(added.info.id,"chatgpt")
  assert.equal(added.info.activation,"enabled")
  assert.deepEqual(added.models.map(model => model.id),catalog.map(entry => entry.id))
  for (const [index,model] of added.models.entries()) {
    assert.equal(model.type,"image")
    assert.deepEqual(model.capabilities.input,["text","image"])
    assert.deepEqual(model.capabilities.output,["image"])
    assert.deepEqual(model.headers,catalog[index].headers)
    assert.deepEqual(model.variants,catalog[index].variants)
  }
})

test("the adapter listens on loopback, requires its token and stops on cleanup",async t => {
  const {added,cleanup} = await load(t)
  const {baseURL} = added.info.settings
  assert.equal(new URL(baseURL).hostname,"127.0.0.1")
  assert.equal((await fetch(`${baseURL}/images/generations`,{method:"POST"})).status,403)
  // An authorized request passes the token check and reaches the route check.
  const headers = {...added.info.headers,connection:"close"}
  assert.equal((await fetch(`${baseURL}/unknown`,{method:"POST",headers})).status,404)
  await cleanup()
  await assert.rejects(fetch(`${baseURL}/unknown`))
})

test("setup closes the adapter when registration fails",async () => {
  await assert.rejects(plugin.setup({
    provider:{transform:async () => { throw Error("registration failed") }},
  }),/registration failed/)
})
