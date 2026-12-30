# 2Brain

2Brain is a local-first project memory that can be installed in any code folder. It stores Markdown notes in `.2brain/` and gives supported AI coding agents a `/start 2brain` workflow.

## Requirements

- Node.js 18 or newer
- An AI coding agent that reads `AGENTS.md` (or an equivalent project instruction file) for the slash trigger

## Install from a cloned checkout

From the project folder, run:

```sh
node path/to/2brain/cli.mjs init .
```

It creates only missing starter files and adds a short 2Brain section to `AGENTS.md`. Existing files and notes are kept. To rebuild the note index:

```sh
node path/to/2brain/cli.mjs index .
```

## Install from GitHub

After publishing this package as its own GitHub repository, users can install into the current project folder with one command:

```sh
npx --yes --package github:elgunesirov/2brain 2brain init .
```

Node.js 18 or newer is required.

## Start

In the supported coding agent, type (any capitalization works):

```text
/start 2brain
```

The project instruction tells the agent to read the local rules and index, then relevant notes. If identity is `not-onboarded`, the agent starts the onboarding interview first, one question at a time. In an AI that does not recognize the slash trigger, open the project folder and ask: “Read `.2brain/AI_INSTRUCTIONS.md` and `.2brain/INDEX.md`, then follow the 2Brain start workflow.” The CLI can install and index memory, but an AI agent must perform the task workflow. ChatGPT's slash commands are controlled by ChatGPT and cannot be registered by a repository; this exact trigger works where project instructions are loaded and interpreted.

## CLI

```text
2brain init [folder]
2brain start [folder]
2brain index [folder]
2brain search <words>
```

After meaningful work, the AI is instructed to save durable decisions, fixed errors, and project state in Markdown notes. It does not automatically capture full transcripts, so note saving depends on the AI following the project instructions. The tool does not automatically commit, push, or publish project notes.
