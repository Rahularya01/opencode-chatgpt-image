# OpenCode ChatGPT Image

[![Tests](https://github.com/Rahularya01/opencode-chatgpt-image/actions/workflows/test.yml/badge.svg)](https://github.com/Rahularya01/opencode-chatgpt-image/actions/workflows/test.yml)

Create and edit images in OpenCode with your ChatGPT sign-in. The plugin adds GPT Image models under **ChatGPT** for OpenCode's `generate_image` tool. Your chat model stays unchanged, and you don't need an API key.

> [!WARNING]
> **Experimental and unofficial.** The plugin uses the ChatGPT Codex Responses endpoint, which can change or reject image requests at any time. Your account's limits and OpenAI's terms apply. Installation and model registration were checked on OpenCode 2.6.7. Automated tests use simulated image responses, and live generation through ChatGPT sign-in remains unverified.

## Install

You need OpenCode V2, Git and a ChatGPT account. Server plugins can access your credentials, so review the source before you install.

1. Install a tagged release for all your projects:

   ```sh
   opencode plugin add 'github:Rahularya01/opencode-chatgpt-image#v0.1.0-beta.3'
   ```

2. In OpenCode, run `/connect`, select **OpenAI**, then **Sign in with ChatGPT**. Skip this if you're already signed in that way.
3. Ask for an image:

   > Use `chatgpt/gpt-image-auto` to generate a watercolor illustration of a red bicycle outside a bakery. Save it as `assets/bicycle.png`.

   Or edit one:

   > Use `chatgpt/gpt-image-2.6-sunburst` to change the bicycle in `assets/bicycle.png` to blue. Keep the rest of the scene unchanged. Save it as `assets/blue.png`.

The first install downloads OpenCode's plugin SDK, about 150 MB. If the models don't appear straight away, wait a few seconds and run `/reload`.

### Install for one project

Instead of step 1, add the plugin to `.opencode/opencode.jsonc`. Anyone who opens the project in OpenCode then gets the plugin and uses their own ChatGPT sign-in.

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["github:Rahularya01/opencode-chatgpt-image#v0.1.0-beta.3"]
}
```

## Choose a model

| Model ID | Quality | Use it for |
| --- | --- | --- |
| `chatgpt/gpt-image-auto` | High | OpenAI's default image model, which may lag new releases |
| `chatgpt/gpt-image-auto#chatgpt-default` | Chosen by OpenAI | Leaving both model and quality to OpenAI |
| `chatgpt/gpt-image-2.6-sunburst` | High | Fine detail |
| `chatgpt/gpt-image-2.6-sunburst#high-quality` | Maximum | The most detail |
| `chatgpt/gpt-image-2.6-flare` | High | Quick iterations |
| `chatgpt/gpt-image-2.6-flare#fast` | Medium | The quickest drafts |
| `chatgpt/gpt-image-2.5-sunburst` | High | An earlier version |
| `chatgpt/gpt-image-2.5-flare` | High | An earlier version |
| `chatgpt/gpt-image-2` | High | An earlier version |

The part after `#` is a variant, and it only works with the model shown. The plugin requests these settings, but your account may not support all of them.

### Set a default

Merge this into your OpenCode config:

```jsonc
{
  "experimental": {
    "image_generate": { "model": "chatgpt/gpt-image-auto" }
  }
}
```

OpenCode picks another image model if this one is unavailable or can't handle a request. Check the selected model before you approve a request that involves private images or a paid service.

## Limits

- One image per request, and one request at a time.
- Up to 16 PNG, JPEG or WebP reference images, with a 48 MiB limit for the whole request.
- Requests time out after 8 minutes.
- Image dimensions are passed as guidance in the prompt, so results may differ.
- Masked edits aren't supported.

## Troubleshooting

| Message | What to do |
| --- | --- |
| Connect OpenAI using Sign in with ChatGPT | Run `/connect` and choose **Sign in with ChatGPT**. An API key won't work. |
| The active OpenAI provider is not configured for ChatGPT | Remove any custom `baseURL` for the `openai` provider, then reconnect. |
| OpenAI account changed | Send the request again. |
| ChatGPT sign-in expired | Reconnect OpenAI with `/connect`. |
| ChatGPT usage limit reached | Wait for your account's limit to reset. |
| A ChatGPT image request is already running | Wait for it to finish, then try again. |
| ChatGPT rejected the image request | Try `chatgpt/gpt-image-auto#chatgpt-default`. If that fails too, your account may lack image access. |
| ChatGPT did not complete the image request | Check the reason at the end of the message. For a content policy reason, change the prompt or references. |
| ChatGPT image request timed out | Try again, or use `chatgpt/gpt-image-2.6-flare#fast`. |

When ChatGPT supplies an error code, the message ends with `Reason:` and that code.

If you [open an issue](https://github.com/Rahularya01/opencode-chatgpt-image/issues), include your OpenCode version, the model ID and the error message. Leave out tokens, account IDs, private prompts, images and raw logs.

## Privacy

- Prompts and reference images go to `https://chatgpt.com/backend-api/codex/responses` with `store: false`.
- The plugin uses your active OpenAI sign-in through OpenCode for each request. It doesn't save credentials or reference images to disk. OpenCode saves the finished image.
- A local adapter listens on `127.0.0.1` on a random port and requires a random token. Other plugins and processes that can read OpenCode's provider settings could use it, so only run ones you trust.

## Update or remove

A tagged install stays on that version. To update, remove the old version, then add the new tag from the [releases page](https://github.com/Rahularya01/opencode-chatgpt-image/releases):

```sh
opencode plugin remove 'github:Rahularya01/opencode-chatgpt-image#v0.1.0-beta.3'
```

To uninstall, run the same command and delete the `image_generate` default if you set one. For a project install, edit the `plugins` entry instead.

If you installed an earlier beta by cloning it into a `plugins/` folder, delete that folder before you install this way. Use only one installation at a time.

## More

[Changelog](https://github.com/Rahularya01/opencode-chatgpt-image/blob/main/CHANGELOG.md) · [Contributing](https://github.com/Rahularya01/opencode-chatgpt-image/blob/main/CONTRIBUTING.md) · [OpenCode plugins](https://opencode.ai/docs/plugins/) · [OpenCode image tool](https://opencode.ai/docs/tools/#image-generate) · [MIT License](https://github.com/Rahularya01/opencode-chatgpt-image/blob/main/LICENSE)
