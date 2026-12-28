# OpenCode ChatGPT Image

[![Tests](https://github.com/Rahularya01/opencode-chatgpt-image/actions/workflows/test.yml/badge.svg)](https://github.com/Rahularya01/opencode-chatgpt-image/actions/workflows/test.yml)

Use OpenCode's `generate_image` tool to create an image or edit a reference with the ChatGPT account you selected in OpenCode. Choose GPT Image (Auto) or a named image model under **ChatGPT**. Your chat model stays unchanged.

**Experimental preview.** Provider registration and OAuth resolution were checked on OpenCode V2.6.7. Tests use simulated image responses. Live generation through ChatGPT sign-in remains unverified. This unofficial plugin uses the ChatGPT Codex Responses endpoint, which can change or reject image tools. Account limits and service terms apply.

## Install in one project

1. Run this from the project root. Review the plugin source before loading it: server plugins can access credentials.

   ```sh
   git clone https://github.com/Rahularya01/opencode-chatgpt-image.git .opencode/plugins/chatgpt-image
   ```

2. In OpenCode, run `/connect`, select **OpenAI**, then **Sign in with ChatGPT**. Skip this step if that connection is already active. OpenCode loads local plugins automatically; `/reload` refreshes them.
3. Try an explicit model request:

   > Use `chatgpt/gpt-image-auto` to generate a watercolor illustration of a red bicycle outside a bakery. Save it as `assets/bicycle.png`.

   For an edit:

   > Use `chatgpt/gpt-image-2.6-sunburst` to change the bicycle in `assets/bicycle.png` to blue. Keep the rest of the scene unchanged. Save it as `assets/blue.png`.

No additional API key, Codex desktop app, or dependency installation is required. For a global install, clone into `~/.config/opencode/plugins/chatgpt-image` instead. Use only one installation per project.

## Set the project default (optional)

Merge this into `.opencode/opencode.jsonc` without removing existing settings:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": {
    "image_generate": { "model": "chatgpt/gpt-image-auto" }
  }
}
```

OpenCode can select another provider if the configured default is unavailable or cannot handle the request. Check the selected provider before approving a request involving sensitive references or paid services.

## Choose a model

All six entries request high quality by default. Use these IDs in prompts or in `experimental.image_generate.model`:

- `chatgpt/gpt-image-auto` follows OpenAI's default image model, which may lag new releases. Append `#chatgpt-default` to let OpenAI choose quality too.
- `chatgpt/gpt-image-2.6-sunburst` for fine detail. Append `#high-quality` for maximum quality.
- `chatgpt/gpt-image-2.6-flare` for quick iterations. Append `#fast` for medium quality.
- `chatgpt/gpt-image-2.5-sunburst`
- `chatgpt/gpt-image-2.5-flare`
- `chatgpt/gpt-image-2`

**Upgrading from beta.1:** Replace any saved `chatgpt-local/chatgpt-image#…` references with the corresponding IDs above. For example, `#fast` moves to `chatgpt/gpt-image-2.6-flare#fast`. The old provider ID is no longer registered.

These are requested settings. Your account may not support every combination. The separate Responses orchestration model is pinned to `gpt-6.3-astra` in `responses.mjs`.

## Privacy and limits

- A local HTTP adapter binds to `127.0.0.1` on a random port and checks a random token. Each request resolves the active OpenAI OAuth connection through OpenCode. The plugin does not save credentials or reference images to disk.
- Prompts and reference images go to `https://chatgpt.com/backend-api/codex/responses` with `store: false`. OpenCode handles the output file. Treat local plugins and processes that can access OpenCode's provider settings as trusted.
- One image per request, one request at a time. Up to 16 PNG, JPEG or WebP references, with a 48 MiB total request limit. Masked edits are unsupported. Dimensions are passed as prompt guidance.
- If sign-in expires, reconnect OpenAI. If a specific preset is rejected, try `#chatgpt-default`. A rejection can also indicate that the account lacks access to the image tool or orchestration model.

## Update, test, or remove

Update from your project root:

```sh
git -C .opencode/plugins/chatgpt-image pull --ff-only
```

Run tests from the plugin directory with Node.js 22 or later:

```sh
node --test
```

To uninstall, remove the `image_generate` override if you added it, move the plugin directory outside `plugins/`, and run `/reload`.

When filing an issue, include the OpenCode version, variant and sanitized error. Keep OAuth tokens, account IDs, private prompts, images and raw provider logs out of issues.

[OpenCode server plugins](https://opencode.ai/docs/build/plugins/server/) · [OpenCode tools](https://opencode.ai/docs/tools/) · [OpenAI Responses reference](https://developers.openai.com/api/reference/resources/responses/methods/create/)
