---
id: tenant-config
title: tenant.yaml
sidebar_position: 2
description: Every key of a tenant file, with defaults and validation rules.
---

# `tenant.yaml` reference

One file per tenant, in `<tenants_dir>/<name>/tenant.yaml`. Paths inside it
resolve against the **tenant directory**.

```yaml
name: acme
description: Acme Industries
domains: [acme.pbx.example.com]
dids: {...}
caller_id: {...}
accounts: [...]
ring_groups: {...}
inbound_routes: [...]
outbound_routes: [...]
moh: {...}
timezone: Europe/Amsterdam
inter_tenant: [globex]
extensions_dir: extensions
queues: {...}
ivr_menus: {...}
mailboxes: {...}
feature_codes: {...}
data_dir: /srv/acme-data
recording: {...}
storage: {...}
voicemail: {...}
smtp: {...}
security: {...}
```

## Top level

| Key | Type | Default | Purpose |
| --- | --- | --- | --- |
| `name` | string | directory name | The tenant identifier. |
| `description` | string | — | Free text, shown in the editor. |
| `domains` | list | — | SIP domains this tenant's phones register with. Must be unique across tenants. |
| `dids` | object | — | Numbers this tenant owns on the shared trunks. |
| `caller_id` | object | — | Overrides the trunk's caller ID on outgoing calls. |
| `accounts` | list | — | SIP credentials. |
| `ring_groups` | map | — | Named groups of targets. |
| `inbound_routes` | list | — | DID → destination inside this tenant. |
| `outbound_routes` | list | — | Tried before the global routes. Same shape as the global ones. |
| `moh` | object | — | Music-on-hold classes, layered over the global ones. |
| `timezone` | string | global `timezone` | IANA timezone for this tenant's time conditions. |
| `inter_tenant` | list | — | Tenants this one may dial. Only effective with global `allow_inter_tenant`. |
| `extensions_dir` | string | `extensions` | Directory of dialplan files. |
| `queues` | map | — | [Call queues](../dialplans/queues.md), keyed by name. |
| `ivr_menus` | map | — | [IVR menus](../dialplans/ivr.md), keyed by name. |
| `mailboxes` | map | — | [Voicemail](../dialplans/voicemail.md) boxes, keyed by account extension. |
| `feature_codes` | object | — | **Validated and never dispatched on.** See below. |
| `data_dir` | path | `<global data_dir>/<name>` | This tenant's own writable root. Written back exactly as typed. |
| `recording` | object | global | Overrides the global block field by field. Only `enabled` and `mode` are honoured. |
| `storage` | object | global | **Merged and then ignored** — the global bucket is used. |
| `voicemail` | object | global | Overrides the global block field by field. |
| `smtp` | object | global | Overrides the global relay field by field. |
| `security` | object | global | `acl`, `limits` and `require_srtp`. **None are enforced.** |

Names in `queues`, `ivr_menus` and `ring_groups` mean nothing outside the tenant
that defined them, exactly like extension numbers.

## `dids`

```yaml
dids:
  numbers: ["+31201234567", "+31201234568"]
  patterns: ['^\+312012345\d{2}$']
```

| Key | Type | Notes |
| --- | --- | --- |
| `numbers` | list | Exact claims. Checked before patterns. |
| `patterns` | list | Go regular expressions. Not anchored implicitly. |

A number claimed by two tenants is a validation error.

## `caller_id`

```yaml
caller_id:
  number: "+31201234567"
  name: Acme
```

| Key | Type | Notes |
| --- | --- | --- |
| `number` | string | Presented on outgoing calls, ahead of the trunk's. |
| `name` | string | Display name. |

## `accounts[]`

```yaml
accounts:
  - username: alice
    password: "..."
    extension: "100"
    display_name: Alice
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `username` | string | yes | SIP username, unique within the tenant. |
| `password` | string | yes | Digest password, stored in plain text. |
| `extension` | string | yes | Extension this account belongs to. Several accounts may share one. |
| `display_name` | string | no | Caller name on internal calls. |
| `record` | bool | no | Overrides the [recording](../operations/recording.md) mode for calls this account answers or places. Unset follows the tenant. |

## `ring_groups`

```yaml
ring_groups:
  support:
    strategy: simultaneous
    targets: ["100", "101", "external:0612345678"]
    timeout: 30s
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `strategy` | string | yes | `simultaneous` or `sequential`. |
| `targets` | list | yes | At least one [target reference](#target-references). |
| `timeout` | duration | no | Total ring time for `simultaneous`; per-target time for `sequential`. Defaults to 30s. |

## `inbound_routes[]`

```yaml
inbound_routes:
  - did: "+31201234567"
    destination: {type: extension, target: "200"}
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `did` | string | yes | The number as it arrives, or `*` for a catch-all inside the tenant. |
| `destination.type` | string | yes | Use `extension` or `ring_group`. See below. |
| `destination.target` | string | yes | Extension number, or ring group name. Must exist. |
| `record` | bool | no | Overrides the [recording](../operations/recording.md) mode for calls on this number. |

Validation accepts all seven destination types, but only `extension` and
`ring_group` are delivered — see
[Inbound routing](../routing/inbound.md#destination-types).

## `outbound_routes[]`

Identical in shape to the [global outbound routes](./global-config.md#outbound_routes),
and tried before them.

## `queues`

```yaml
queues:
  support:
    strategy: fewestrecent
    agents: ["100", "101"]
    ring_timeout: 20s
    max_wait: 5m
    moh: default
    announce: ../../sounds/still-holding.wav
    announce_every: 45s
    join_empty: false
```

| Key | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `strategy` | string | yes | — | `ringall`, `linear`, `roundrobin` or `fewestrecent`. |
| `agents` | list | yes* | — | Account extensions of this tenant. |
| `ring_timeout` | duration | no | `20s` | One attempt at one turn's agents. |
| `max_wait` | duration | no | forever | Then the caller continues to the next step. |
| `moh` | string | no | ringback | Class name, resolved in the tenant then globally. |
| `announce` | path | no | — | Played periodically while waiting. |
| `announce_every` | duration | no | — | Requires `announce`. |
| `join_empty` | bool | no | `false` | Queue a caller even when no agent is staffed. |
| `dynamic` | bool | no | `false` | **Accepted, and an agent can never log in.** |

\* Either `agents` or `dynamic: true`. See [Call queues](../dialplans/queues.md).

## `ivr_menus`

```yaml
ivr_menus:
  main:
    prompt: ../../sounds/menu-main.wav
    timeout: 5s
    repeat: 3
    options:
      "1": {type: extension, target: "200"}
      "0": {type: hangup}
    invalid_file: ../../sounds/menu-invalid.wav
    timeout_file: ../../sounds/menu-timeout.wav
    on_timeout: {type: extension, target: "200"}
    direct_dial: true
```

| Key | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `prompt` | path | yes | — | Played first, interruptible by the first key. |
| `options` | map | yes* | — | Key → destination. Keys are `0`–`9`, `*`, `#`, `A`–`D`, and may be several characters. |
| `timeout` | duration | no | 5s first digit, 3s between | |
| `repeat` | int | no | `3` | Attempts before giving up. |
| `invalid_file` | path | no | — | Played after a wrong key. |
| `timeout_file` | path | no | — | Played after silence. |
| `on_invalid` | destination | no | fall through | |
| `on_timeout` | destination | no | fall through | |
| `direct_dial` | bool | no | `false` | Let a caller dial an extension not on the menu. |
| `name` | string | no | — | Label for the editor. |

\* Either `options` or `direct_dial: true`.

Menu destinations accept all seven types, but only `extension`, `ring_group`,
`external` and `hangup` run — see [IVR menus](../dialplans/ivr.md#destination-types).

## `mailboxes`

```yaml
mailboxes:
  "100":
    name: Alice
    pin: "4821"
    email: alice@example.com
    attach: true
    delete_after_email: false
    greeting: ../../sounds/alice-greeting.wav
```

Keyed by the **account extension** whose messages the box holds.

| Key | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `pin` | string | yes | — | 4 to 8 digits. Stored in the clear; compared in constant time. |
| `name` | string | no | — | Used in notification mail. |
| `email` | string | no | — | Needs an SMTP relay, globally or on this tenant. |
| `attach` | bool | no | `true` | Send the recording with the notification. |
| `delete_after_email` | bool | no | `false` | |
| `greeting` | path | no | shipped prompts | |
| `max_message` | duration | no | tenant `voicemail.max_message` | |
| `retention` | duration | no | tenant `voicemail.retention` | |

## `feature_codes`

```yaml
feature_codes:
  voicemail: "*97"
  dnd_on: "*78"
  dnd_off: "*79"
  forward_set: "*72"
  forward_clear: "*73"
  queue_login: "*11"
  queue_logout: "*12"
  record_toggle: "*1"
```

:::danger[Nothing dispatches on this block]
All eight fields are validated — a code that collides with an account extension
or a dialplan extension is refused — and none of them make a number work.
Dialling `*78` reaches a feature only because a dialplan file declares
`extension: "*78"`.

The one value read at run time is `voicemail`, and only to fill
`{{.FeatureCode}}` in a notification email. See
[Feature codes](../dialplans/feature-codes.md#the-feature_codes-block-is-not-a-dispatcher).
:::

## Overrides of the global blocks

`recording`, `storage`, `voicemail`, `smtp` and `security` take the same shape as
the [global blocks](./global-config.md) and override them **field by field** — a
key the tenant does not mention keeps the global value.

What actually takes effect per tenant:

| Block | Honoured |
| --- | --- |
| `recording` | `enabled` and `mode` only. |
| `storage` | nothing — the global bucket is used. |
| `voicemail` | yes. |
| `smtp` | yes. |
| `security` | nothing — `acl`, `limits` and `require_srtp` are not enforced anywhere. |

## `moh`

```yaml
moh:
  default: ../../sounds/moh/acme.wav
  classes:
    jazz: ../../sounds/moh/acme-jazz.wav
```

Layered over the global map key by key: a class defined in both resolves to the
tenant's file.

## Target references

Wherever a target is accepted — ring group targets, follow-me stage targets, a
`dial` step's `endpoint` — these three forms are valid:

| Form | Meaning |
| --- | --- |
| `"101"` | An **account** extension of this tenant. |
| `external:0612345678` | A number placed through the outbound routes. |
| `tenant:globex/900` | Another tenant's extension, when inter-tenant calling is allowed on both switches. |

## Validation

- `ring_groups`: invalid strategy; no targets; a target that is not a valid
  reference.
- `inbound_routes`: an invalid destination type; an unknown extension, ring
  group, queue, menu or mailbox; an `external` destination with no number.
- `outbound_routes`: a pattern that does not compile; an unknown trunk.
- `queues`: an invalid strategy; no agents and `dynamic` off; an agent that is
  not an account extension of the tenant; negative durations; a music class no
  level defines; an unreadable `announce`; `announce_every` with no `announce`.
- `ivr_menus`: no prompt; an unreadable prompt, `invalid_file` or
  `timeout_file`; no options and no `direct_dial`; an empty option key; a key
  containing something that is not a telephone key; an invalid destination; a
  negative `repeat` or `timeout`.
- `mailboxes`: a key that is not an account extension of the tenant; a missing
  PIN, or one that is not 4 to 8 digits; a non-numeric PIN; an unreadable
  greeting; negative durations; an invalid email address; an email address with
  no SMTP host configured globally or on the tenant.
- `feature_codes`: a code colliding with an account extension or a dialplan
  extension; a `voicemail` code on a tenant with no mailboxes.
- The overriding blocks are validated with the same rules as the global ones.
- Target references: an extension that is not an account extension of the
  tenant; an empty `external:` target; a `tenant:` reference without
  `allow_inter_tenant`, without the tenant in `inter_tenant`, naming an unknown
  tenant, or naming an extension that tenant has no account for.
- Across tenants: duplicate domains and duplicate DIDs.
