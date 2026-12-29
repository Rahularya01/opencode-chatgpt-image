# Contributing

## Set up

You need Node.js 22.18 or later.

```sh
npm ci
npm test
npm run typecheck
```

Tests never contact ChatGPT. To try your changes in OpenCode, add the absolute path of your clone to `plugins` in `opencode.jsonc`, and remove any other installation of this plugin first.

## How a request flows

1. `index.ts` starts an HTTP adapter on `127.0.0.1` and registers the **ChatGPT** provider with OpenCode.
2. OpenCode's OpenAI Images client sends each request to that adapter.
3. `bridge.mjs` validates the request and collects the prompt and reference images.
4. `responses.mjs` resolves the active ChatGPT sign-in, calls the Responses endpoint and reads the image from the stream.
5. `bridge.mjs` returns the image in the OpenAI Images format.

`presets.mjs` lists the models and variants, and the tool settings each one sends.

## Add or change a model

1. Add its model and quality to `presets` in `presets.mjs`.
2. Add it to `catalog`, or add it as a variant of an existing entry.
3. Update `expected` in `responses.test.mjs` and the model table in the README.

The model that calls the image tool is separate. It's pinned to `gpt-6.3-astra` in `responses.mjs`.

## Error messages

- Never include ChatGPT's free text in an error, because it can repeat the user's prompt. Error codes are fine.
- Use `ImageRequestError` only for messages safe to display. The adapter replaces all other errors with a general message.
- Return HTTP 400 and avoid the words "rate limit". OpenCode treats 409, 429, 5xx and rate-limit wording as retryable, and a retry could use more of the account's allowance.

## Release

1. Update the version in `package.json` with `npm version <version> --no-git-tag-version`.
2. Update `CHANGELOG.md` and the version in the README's install commands.
3. Merge to `main` once CI passes, then tag that commit `v<version>` and push the tag.
4. Publish a GitHub release from the tag. This triggers `.github/workflows/publish.yml`, including for prereleases. It checks the tag, runs the type check and tests, then publishes to npm under `latest` with provenance. The workflow uses GitHub OIDC; no npm token is needed.
5. Verify `npm view opencode-chatgpt-image@latest version` and test the README install command. Registry updates can take a few minutes.
