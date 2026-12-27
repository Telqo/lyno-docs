---
description: Sync the Lyno documentation with the current state of the PBX source
argument-hint: "[area or path, e.g. 'trunks' or internal/routing]"
allowed-tools: Read, Write, Edit, Grep, Glob, Bash(git *), Bash(npm run build), Bash(npm run typecheck), Bash(ls *), Bash(rg *)
---

# Update the Lyno documentation

Bring the docs in `lyno-docs/` back in line with the PBX source in
`backbone/`. The source is the truth; the docs are a description of it.

Scope for this run: **$1** — if that is empty, review everything that changed
since the docs were last touched.

## The two trees

| Tree | Path | Role |
| --- | --- | --- |
| Source | `../backbone` (or wherever the `lyno` checkout lives) | The truth. Never edit it in this command. |
| Docs | this repository | What gets updated. |

If `../backbone` does not exist, ask where the source checkout is before doing
anything else.

## 1. Find what changed

Work out what moved since the docs were written:

```sh
git -C ../backbone log --oneline -30
git -C ../backbone diff --stat HEAD~10..HEAD -- internal cmd README.md CLAUDE.md
```

Narrow to the scope argument if one was given. Read `README.md` and `CLAUDE.md`
in the source tree — they carry intent that the code does not.

## 2. Re-derive the facts, do not trust the prose

For every claim the docs make about behaviour, check it against the code. The
high-value files, and what each one settles:

| Question | Where the answer lives |
| --- | --- |
| Schema keys, types, YAML tags | `internal/config/config.go`, `tenant.go`, `extension.go` |
| Defaults | `internal/config/load.go` → `applyDefaults` |
| Validation rules and their messages | `internal/config/validate.go` |
| Path resolution | `internal/config/load.go`, `save.go` |
| Which door a call enters | `internal/call/inbound.go` |
| Outbound matching, strip/prepend order | `internal/routing/outbound.go` |
| DID → tenant order | `internal/routing/assign.go` |
| Step types and their fields | `internal/dialplan/steps.go` |
| Fall-through and step failure handling | `internal/dialplan/engine.go` |
| Time condition semantics | `internal/dialplan/timecond.go` |
| Ring group and follow-me timing | `internal/call/dial.go`, `fork.go` |
| Registration expiry clamps, NAT handling | `internal/registrar/registrar.go` |
| Audio format checks | `internal/audio/wav.go` |
| Dashboard tabs, keys, filters | `internal/tui/model.go`, `views.go` |
| CLI flags and `-validate` output | `cmd/lyno/main.go` |

Tests are the cheapest specification in the repo — a test name states the
property it protects. When behaviour is ambiguous, read the test before
guessing.

## 3. Update the docs

Page map, so a change lands in the right place:

| Topic | Page |
| --- | --- |
| Positioning, what it is and is not | `docs/intro.md` |
| First-run walkthrough | `docs/quick-start.md` |
| Tenancy model, isolation | `docs/concepts/multi-tenancy.md` |
| The two doors, routing decisions | `docs/concepts/call-flow.md` |
| Packages, layering, upstream quirks | `docs/concepts/architecture.md` |
| Layout, path rule, validation overview | `docs/configuration/files-and-paths.md` |
| Fetching over HTTP, asset root, cache, manifest | `docs/configuration/remote.md` |
| Applying a change: restart, `SIGHUP` for tokens, `configPoll`, `-no-restart` | `docs/configuration/reload.md` |
| `tenant.yaml` prose | `docs/configuration/tenants.md` |
| Accounts, registration, NAT for phones | `docs/configuration/accounts.md` |
| Trunks, registration, IP discovery | `docs/configuration/trunks.md` |
| Inbound / outbound / inter-tenant | `docs/routing/*.md` |
| Dialplans, steps, groups, time, audio | `docs/dialplans/*.md` |
| CLI, dashboard, editor, Docker, NAT, troubleshooting | `docs/operations/*.md` |
| Key-by-key schema tables | `docs/reference/*.md` |

Rules for the edits:

- **A behaviour change touches at least two pages**: the prose page that
  explains it and the reference table that lists it. Check both.
- **Match the existing voice**: direct, second person where it helps, no
  marketing. Explain *why* a rule exists when a reader would otherwise think it
  is a mistake — that is what the source's own comments do.
- **Every YAML example must be valid** against the current schema. If you change
  an example, re-read the schema for that key.
- **Never copy real credentials.** `configs/` in the source tree contains real
  SIP passwords and a real carrier. Use `example.com`, `+3120…` placeholder
  numbers and obvious dummy passwords.
- **Keep defaults in exactly one place per fact.** If a default appears in a
  prose page and a reference table, they must agree; prefer linking the prose to
  the table.
- New pages need an entry in `sidebars.ts` — the sidebar is hand-written, not
  generated.
- New cross-links use relative `.md` paths so `onBrokenLinks: 'throw'` can check
  them.

## 4. Verify

```sh
npm run typecheck
npm run build
```

The build fails on a broken link, a broken anchor or a broken Markdown link, so
a green build is the check that the cross-references still hold.

## 5. Report

Summarise as:

- **Changed in the source** — what actually moved, with file references.
- **Updated in the docs** — page by page, one line each.
- **Now stale or unverifiable** — anything you could not confirm from the code,
  called out rather than left silently wrong.

Do not commit unless asked.
