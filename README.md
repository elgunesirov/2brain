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

The project instruction tells the agent to read the local rules and index, then the relevant notes. The CLI can install and index memory, but an AI agent must perform the task workflow. ChatGPT's slash commands are controlled by ChatGPT and cannot be registered by a repository; this exact trigger works where project instructions are loaded and interpreted.

## CLI

```text
2brain init [folder]
2brain start [folder]
2brain index [folder]
2brain search <words>
```

The tool does not automatically commit, push, or publish project notes.
