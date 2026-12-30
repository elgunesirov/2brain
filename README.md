# 2Brain

[Azərbaycanca](README.az.md)

2Brain gives AI coding agents a memory for one project folder. Decisions, fixed errors, corrections and the state of the work are kept as Markdown files in `.2brain/`. Claude Code and Codex get them back at the start of a session and when a prompt matches an old entry.

It is one JavaScript file with no dependencies. There is no server or account, and 2Brain sends nothing anywhere itself. The notes your agent reads do go to that agent's model provider, like any other file it opens.

## Install

You need Node.js 18 or newer. Open a terminal in your project folder and run:

```sh
npx --yes --package github:elgunesirov/2brain 2brain init .
```

Then open a new Claude Code or Codex session in that folder. Codex asks you to trust new hooks: type `/hooks` once and approve them.

In the first session the agent asks a few questions, one at a time, about you and how you like to work. You can skip them.

Run the same command again to update. Your notes are kept.

## It works only where you install it

`init` writes to these places, all inside the folder you chose:

| Path | Purpose |
|---|---|
| `.2brain/` | the notes and the engine, `brain.mjs` |
| `.claude/settings.local.json` | hooks for Claude Code; your other settings stay |
| `.codex/hooks.json` | hooks for Codex; your other hooks stay |
| `AGENTS.md` | a short section between two `2brain` markers |
| `GEMINI.md` | created only if you have none; loads the notes in Gemini CLI |
| `.git/info/exclude` | keeps the notes and hook files out of your commits |

Your home folder and global agent settings are not touched. Other projects do not see the notes unless you install 2Brain there too, and then each folder has its own memory. Git worktrees of the project share the memory of the main checkout.

To commit the notes together with the project, install with `--share`. Read them first: everyone who can see the repository will see them.

## What happens in a session

When a session starts, a hook loads the rules, `core/`, the project's `state.md` and the index of notes. On each prompt it looks for up to three matching entries and adds nothing when it is unsure.

The agent is told to save a decision when it is made and an error when it is fixed. If it changes files, or talks with you for a while, without saving anything, a reminder comes before it finishes. The reminder can come again later in a long session. The agent writes the notes, so read them now and then.

Other agents that read `AGENTS.md` can use the same notes, but they have no hooks: they have to follow the written instructions. If yours does not start by itself, write `/start 2brain`.

ChatGPT and Gemini on the web cannot see your folder. For those, paste `.2brain/AI_INSTRUCTIONS.md` into the instructions of a ChatGPT project or a Gemini Gem and upload `.2brain/AI_CONTEXT.md`, a snapshot of the active notes without `core/`, `life/` and `inbox/`. Upload it again when the notes change.

## Languages

You can write in any language. Notes are written in English so that they all stay searchable, and the agent answers in your language. When your words match nothing, the agent is told to search again with English keywords. After it finds the entry it can save your words as an alias, so the same question finds it directly next time.

`glossary.txt` is optional. It pairs words of your language with English ones; the file that comes with 2Brain has Azerbaijani examples.

## Doctor

Once a day, at the start of a session, 2Brain checks itself. It speaks only when something is wrong.

It repairs small things alone: broken note headers, writes that were cut off, an outdated index, and superseded entries in a note that grew over 20,000 characters (they move to `archive/`). Files are copied to `.2brain/.backups/` first, and `undo` takes the last repair back.

It reports what needs judgment: possible secrets, hook errors, outdated hooks, dead links, likely duplicates, notes nobody checked for 90 days, and notes that are too long.

## Commands

The agent runs these itself. You can too, from the project folder:

```text
node .2brain/brain.mjs search "words"       find notes
node .2brain/brain.mjs add decision ...     save a decision, error or lesson
node .2brain/brain.mjs alias <path:line> "words"
node .2brain/brain.mjs recent               latest changes
node .2brain/brain.mjs doctor [--dry-run]   check and repair
node .2brain/brain.mjs undo                 take back the last repair
node .2brain/brain.mjs eval                 measure recall on recall-cases.json
node .2brain/brain.mjs check                look for secrets
node .2brain/brain.mjs uninstall            remove the hooks, keep the notes
```

`eval` needs a `recall-cases.json` with your own questions and the entry each should find.

After `uninstall` you can delete `.2brain/` and the 2Brain section of `AGENTS.md` and `GEMINI.md` by hand.

## Good to know

- The hooks contain the full path of the folder. If you move or rename it, run `init` again.
- The secret check knows common key and token formats. It cannot catch everything, so keep credentials out of notes.
- `.2brain/.hooks/log.jsonl` records when each hook ran and any error, without the text of your prompts.
- The notes are plain Markdown with `[[links]]`. You can open `.2brain/` as an Obsidian vault.

## Updating from 0.1

Run `init` again. Notes are kept, the engine and hooks are added, and an old `AI_INSTRUCTIONS.md` is saved as `AI_INSTRUCTIONS.old`.

## Development

```sh
npm test
```

License: MIT
