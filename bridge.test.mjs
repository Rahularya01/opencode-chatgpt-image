import test from "node:test"
import assert from "node:assert/strict"
import { createServer } from "node:http"
import { handle } from "./bridge.mjs"
import { ImageRequestError } from "./errors.mjs"

test("only plugin errors reach the client, even after a non-Error rejection", async t => {
  const failures = [Error("ChatGPT private detail"), null, new ImageRequestError("ChatGPT sign-in expired.")]
  const server = createServer((req,res) => handle(req,res,async () => { throw failures.shift() }))
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve))
  t.after(() => server.close())
  const post = async () => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/v1/images/generations`, {
      method:"POST", body:JSON.stringify({prompt:"test"}),
    })
    assert.equal(response.status,400)
    return (await response.json()).error.message
  }
  assert.match(await post(),/^ChatGPT image request failed\./)
  assert.match(await post(),/^ChatGPT image request failed\./)
  assert.equal(await post(),"ChatGPT sign-in expired.")
})

test("loopback adapter handles generation, references and invalid requests", async t => {
  const calls = []
  const server = createServer((req,res) => handle(req,res,async (...args) => {
    calls.push(args)
    return Buffer.from("fixture")
  }))
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve))
  t.after(() => server.close())
  const base = `http://127.0.0.1:${server.address().port}/v1/images/`
  const post = (path,body) => fetch(base+path,{
    method:"POST",body,headers:{"x-local-image-preset":"fast"},
  })
  const result = await post("generations",JSON.stringify({prompt:"test"}))
  assert.equal((await result.json()).data[0].b64_json,Buffer.from("fixture").toString("base64"))
  assert.equal(calls[0][4],"fast")
  const form = new FormData()
  form.set("prompt","edit")
  form.set("image[]",new Blob(["test"],{type:"image/png"}),"example.png")
  assert.equal((await post("edits",form)).status,200)
  assert.deepEqual(calls[1][2],["data:image/png;base64,dGVzdA=="])
  form.set("mask","unsupported")
  assert.equal((await post("edits",form)).status,400)
  assert.equal((await post("generations",'{"prompt":"test","n":2}')).status,400)
  assert.equal(calls.length,2)
})
