---
id: tenants
title: Tenants
sidebar_position: 2
description: Writing a tenant.yaml — domains, DIDs, caller ID, timezone and music on hold.
---

# Tenants

A tenant file describes one customer. The minimum is a domain; everything else
has a global fallback or a default.

```yaml title="configs/tenants/acme/tenant.yaml"
name: acme
description: Acme Industries
domains:
  - acme.pbx.example.com
  - voice.acme.example

dids:
  numbers: ["+31201234567", "+31201234568"]
  patterns: ['^\+312012345\d{2}$']

caller_id:
  number: "+31201234567"
  name: Acme

timezone: Europe/Amsterdam

moh:
  classes:
    jazz: ../../sounds/moh/jazz.wav

inter_tenant: [globex]
extensions_dir: extensions
```

## Domains

```yaml
domains: [acme.pbx.example.com]
```

The SIP domains this tenant's phones register with. They select the tenant for
any endpoint request and become the **digest realm** for that tenant's
authentication.

- Domains must be unique across tenants; validation refuses a duplicate.
- A tenant may have several domains, which is useful during a migration.
- Phones must use the domain as their SIP domain and the PBX address as their
  outbound proxy.

## DIDs

```yaml
dids:
  numbers: ["+31201234567"]
  patterns: ['^\+312012345\d{2}$']
```

The numbers this tenant owns on the shared trunks. `numbers` are exact claims,
`patterns` are Go regular expressions matched against the called number.

Exact claims are checked before patterns, and a number claimed by two tenants is
a validation error. A global `inbound_overrides` entry beats both — see
[Inbound routing](../routing/inbound.md).

:::tip[Anchor your patterns]
`^` and `$` are not implied. `'^\+312012345\d{2}$'` claims a block of one
hundred numbers; `'\+312012345'` would match any number containing that string.
:::

## Caller ID

```yaml
caller_id:
  number: "+31201234567"
  name: Acme
```

Presented on outgoing calls, overriding the trunk's own caller ID. That is what
lets several tenants share one carrier account and still each present their own
number.

The resolution order is: the tenant's `caller_id`, then the trunk's
`caller_id`, then nothing.

## Timezone

```yaml
timezone: Europe/Amsterdam
```

Used by this tenant's [time conditions](../dialplans/time-conditions.md),
overriding the global `timezone`. An individual condition can override it again
with its own `timezone:` key. Names come from the IANA database.

## Music on hold

```yaml
moh:
  default: ../../sounds/moh/acme.wav
  classes:
    jazz: ../../sounds/moh/jazz.wav
```

The tenant's classes are layered on top of the global ones, key by key: a class
name defined in both resolves to the tenant's file. A `dial` or `moh` step then
refers to a class by name.

Paths resolve against the **tenant directory**.

## Things a dialplan refers to by name

Queues, IVR menus and mailboxes live on the tenant rather than inside a step, for
the same reason ring groups do: several dialplans can share one, and a name means
nothing outside the tenant that defined it.

```yaml
queues:
  support:
    strategy: fewestrecent
    agents: ["100", "101"]

ivr_menus:
  main:
    prompt: ../../sounds/menu-main.wav
    options:
      "1": {type: extension, target: "200"}

mailboxes:
  "100":
    name: Alice
    pin: "4821"
    email: alice@example.com
```

| Key | Keyed by | Page |
| --- | --- | --- |
| `ring_groups` | a name you choose | [Ring groups](../dialplans/ring-groups.md) |
| `queues` | a name you choose | [Call queues](../dialplans/queues.md) |
| `ivr_menus` | a name you choose | [IVR menus](../dialplans/ivr.md) |
| `mailboxes` | the **account extension** whose messages it holds | [Voicemail](../dialplans/voicemail.md) |

## Overriding the global blocks

A tenant may override `recording`, `storage`, `voicemail`, `smtp` and `security`
field by field — a key it does not mention keeps the global value:

```yaml
voicemail:
  max_message: 5m         # this tenant only

smtp:
  from: Acme Phones <phones@acme.example>
```

Not all of them take effect. `storage` and `security` are merged and then
ignored, and only `enabled` and `mode` are honoured from `recording`. The
[reference](../reference/tenant-config.md#overrides-of-the-global-blocks) has the
table.

A tenant can also take a `data_dir` of its own instead of a subdirectory of the
global one — see [The data directory](./data-directory.md).

## Other keys

| Key | Purpose |
| --- | --- |
| `name` | The tenant's identifier. Defaults to the directory name. |
| `description` | Free text, shown in the editor. |
| `accounts` | SIP accounts — see [Accounts and extensions](./accounts.md). |
| `inbound_routes` | DID → destination inside this tenant. |
| `outbound_routes` | Tried before the global routes. |
| `inter_tenant` | Tenants this one may dial directly. |
| `extensions_dir` | Where the dialplan files live. Defaults to `extensions`. |
| `feature_codes` | Validated, and **not dispatched on** — see [Feature codes](../dialplans/feature-codes.md#the-feature_codes-block-is-not-a-dispatcher). |

The full key-by-key listing is in the
[tenant configuration reference](../reference/tenant-config.md).
