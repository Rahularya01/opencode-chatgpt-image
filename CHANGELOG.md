# Changelog

## 0.1.0

- First non-beta release. Generate and edit images in OpenCode V2 using your ChatGPT sign-in.
- Existing beta.4 model IDs, variants and settings work unchanged.

## 0.1.0-beta.4

- Publish from GitHub Actions using npm trusted publishing and provenance.
- No runtime changes from beta.3.

## 0.1.0-beta.3

- Install from npm with `opencode plugin add opencode-chatgpt-image@0.1.0-beta.3`.
- Limit JSON response size and hide unexpected errors that could contain private information.
- Error messages include ChatGPT's error code when it supplies one.
- Timeouts and unusable images have their own error messages.
- Added the MIT License, a contributor guide and a troubleshooting table.

Model IDs, variants and settings are unchanged.

## 0.1.0-beta.2

- GPT Image models are listed by name under **ChatGPT**.
- **Breaking:** the `chatgpt-local` provider ID is gone. Replace saved `chatgpt-local/chatgpt-image#…` references with an ID from the README. For example, `#fast` is now `chatgpt/gpt-image-2.6-flare#fast`.

## 0.1.0-beta.1

- First preview.
