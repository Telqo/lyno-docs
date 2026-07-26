---
id: files-and-paths
title: Files and paths
sidebar_position: 1
description: The layout on disk, and the one rule about relative paths that catches everybody.
---

# Files and paths

## Layout

```
configs/
  lyno.yaml              # shared: listeners, media, trunks, global routing
  prompts-en.yaml        # the prompt set -tts generates
  tenants/
    acme/
      tenant.yaml            # domains, numbers, accounts, queues, menus, mailboxes
      extensions/
        100.yaml             # this tenant's dialplans
        200.yaml
    globex/
      tenant.yaml
      extensions/
sounds/
  welcome.wav
  closed.wav
  moh/default.wav
  prompts/en/            # the generated prompt fragments
```

`lyno.yaml` holds what every tenant shares. Each tenant directory is
self-contained, so a tenant can be read, copied or moved on its own.

These files are **read only, and only at startup**. Everything the PBX writes —
call logs, recordings, voicemail, do-not-disturb state — goes to a separate
[data directory](./data-directory.md) and never back here.

Two keys control the discovery:

| Key | File | Default | Resolves against |
| --- | --- | --- | --- |
| `tenants_dir` | `lyno.yaml` | `tenants` | the directory holding `lyno.yaml` |
| `extensions_dir` | `tenant.yaml` | `extensions` | the tenant's own directory |

Every subdirectory of `tenants_dir` that holds a tenant file is loaded. A
tenant's `name` defaults to its directory name when omitted.

## The path rule

This is the one that bites:

- Paths in **`lyno.yaml`** resolve against the directory holding `lyno.yaml`.
- Paths in **`tenant.yaml` and extension files** resolve against the **tenant
  directory**.

So a shared `sounds/` folder at the repository root is `../sounds/…` from
`configs/lyno.yaml`, but `../../../sounds/…` from
`configs/tenants/acme/extensions/200.yaml` — because it resolves relative to
`configs/tenants/acme/`, not to the file itself.

```yaml title="configs/lyno.yaml"
moh:
  default: ../sounds/moh/default.wav        # configs/ → sounds/
```

```yaml title="configs/tenants/acme/extensions/200.yaml"
steps:
  - type: play
    file: ../../../sounds/welcome.wav       # configs/tenants/acme/ → sounds/
```

Absolute paths are left untouched and are the safest option when the layout is
not under your control.

:::note[Absolute in memory, relative on disk]
Loading makes every path absolute; saving converts it back to a path relative to
the configuration directory. This matters if you write configuration files with
your own tooling: keep them relative, exactly as `lyno -configure` writes them.
:::

### `data_dir` is the exception

`data_dir` — global and per tenant — is the one path **written back exactly as
you typed it**. Making `/var/lib/lyno` relative to the configuration file would
turn it into `../../../var/lib/lyno`, which breaks the moment that file moves.

A relative `data_dir` still *resolves* against the configuration directory when
it is read. It is simply not rewritten on save.

## Files are rewritten, not edited

`lyno -configure` regenerates the YAML from the parsed configuration. **Comments
are not preserved.** If you keep the configuration in version control and
maintain comments by hand, edit the files by hand too, and use the editor only
for exploration.

Files are written atomically with mode `0600`, because they contain SIP
passwords.

## Validation

```sh
./bin/lyno -config configs/lyno.yaml -validate
```

Validation is a whole-tree check that collects every problem instead of stopping
at the first. It covers, among others:

- unsupported codecs or transports;
- an RTP port range where only one bound is set, or where max ≤ min;
- trunks without a name or host, duplicate trunk names, a trunk naming an
  unknown tenant, and `registration.enabled` without `auth`;
- outbound routes with a pattern that is not a valid regular expression, or
  naming an unknown trunk;
- domains claimed by more than one tenant, and DIDs claimed by more than one
  tenant;
- dialplan steps referencing an unknown ring group, extension, queue, menu,
  mailbox or file, and `goto`/`ivr` jumps that form a loop;
- time conditions with an invalid day, hour range, date or timezone;
- `data_dir` missing while call logs, recordings or voicemail are enabled;
- API tokens that are guessable, duplicated, scopeless or expired-by-format, and
  a management interface bound off-host without TLS.

The full list is in the [global](../reference/global-config.md#validation-summary)
and [tenant](../reference/tenant-config.md#validation) references.

Saving from the editor runs the same validation first, so the editor cannot
write a file the PBX would refuse to load.

:::caution[Valid is not the same as effective]
Validation checks that a file is well-formed and internally consistent. It does
not tell you whether the PBX acts on a setting, and
[several settings it accepts are not read at run time](../operations/security.md#what-does-not-work).
:::
