# Working on Yaani

Yaani explains the terms that cost people money, aloud and in their own language, then checks that they understood before they agree. Any website can add it with one script tag.

Read [docs/SPEC.md](docs/SPEC.md) before writing code. [docs/BRD.md](docs/BRD.md) says who it is for and what is in scope.

## First: install Arnstack for this project

[Arnstack](https://github.com/ArnavBallinCode/arnstack) provides the skills used here (`build`, `debug`, `review`, `verify`, `file-pr` and others).

If those skills are not already in your session, run this from the repo root, then restart the session:

```bash
npx --yes github:ArnavBallinCode/arnstack setup --yes
```

- It needs Node 22.20 or later, npm and Git.
- It adds `.agents/`, `.claude/skills/` and `skills-lock.json`. These are ignored by Git. Do not commit them.
- Use `setup --dry-run` to preview. Running `arnstack` with no command, or with an unknown flag, installs globally instead.

## Commands

```bash
npm install
npm run typecheck
npm test
npm run build
```

## Rules that override everything else

1. Code decides every number. A model never does arithmetic and never supplies a rupee figure that code has not checked.
2. "Yes, I understood" is never a pass.
3. When unsure, ask again. Never guess a pass.
4. Every claim about a document shows the exact line it came from.
5. A person can always type instead of speaking, and can always ask for human help.
6. Never fake a result. If a Sarvam call fails, say so and offer typing.
7. Finish the loan flow end to end before starting anything else.

## Original work

- Write all code, copy and design from the spec. Do not copy, translate or lightly rewrite another project's code. That includes the projects in [docs/PRIOR_ART.md](docs/PRIOR_ART.md), which have no licence.
- Do not open another entrant's source while writing the matching part of Yaani.
- If an idea came from someone else, add it to `docs/PRIOR_ART.md` in the same PR.
- Use libraries through npm, with their licences intact.
- Never backdate commits or rewrite history to hide where something came from.

## Pull requests

- One small change per PR, branched from `main`. Aim for something a person can review in ten minutes.
- Say how you checked it. If something was not tested, say that.
- Product code starts on 25 December 2026, unless the organisers confirm that earlier work is allowed.

## Secrets and privacy

- `SARVAM_API_KEY` stays on the server. Never put it in the browser, a commit or a log.
- Do not log audio, transcripts or document text.
- Every sample company is fictional and labelled as fictional on screen.
