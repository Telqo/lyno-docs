---
id: feature-codes
title: Feature codes and transfer
sidebar_position: 7
description: Do-not-disturb, call forwarding and blind transfer — and why a feature code is just an extension called *78.
---

# Feature codes and transfer

Do-not-disturb and call forwarding are ordinary **dialplan steps**. A feature
code is therefore an ordinary extension whose number happens to start with `*`.

That is not a shortcut. The `extension:` field inside a dialplan file is the
number, not the filename — every `*.yaml` in the directory is read and keyed by
what it declares — so a plan can answer on `*78`, and in doing so it gets time
conditions, the editor and validation for free.

```yaml title="configs/tenants/acme/extensions/dnd-on.yaml"
extension: "*78"
name: Do not disturb on
steps:
  - id: dnd
    type: dnd
    action: on
    confirm: ../../../sounds/dnd-on.wav
```

```yaml title="configs/tenants/acme/extensions/forward-set.yaml"
extension: "*72"
name: Set forwarding
steps:
  - id: set
    type: forward
    action: set
    mode: always
    collect: true
    prompt: ../../../sounds/enter-number.wav
    confirm: ../../../sounds/forward-set.wav
```

The filename is free — name the file after what it does rather than after the
code, since an asterisk in a filename fights both `filepath.Glob` and every
shell an operator will type into.

## `dnd`

| Field | Required | Values |
| --- | --- | --- |
| `action` | yes | `on`, `off`, `toggle` |
| `confirm` | no | A WAV played once the change has been made. |

Do-not-disturb makes an extension contribute **no ring targets** — exactly like a
phone that is not registered. The caller's plan therefore falls through to
whatever comes next, through one code path rather than a special case.

It applies to ring groups, follow-me stages and queue agents alike.

## `forward`

| Field | Required | Values |
| --- | --- | --- |
| `action` | yes | `set`, `clear` |
| `mode` | yes | `always`, `noanswer` |
| `collect` | for `set` | `true` — required, there is nowhere else the destination could come from. |
| `prompt` | no | Asks for the destination. |
| `confirm` | no | Played once the change has been made. |

**`mode: busy` is refused at startup**, with a reason:

```
forward: mode 'busy' is not supported: the PBX has no per-endpoint busy signal
```

That is a permanent refusal rather than a gap — nothing in the system knows an
endpoint is busy, so the mode could only ever be silently dead.

`forward always` is applied wherever an extension is rung. `forward noanswer` is
applied only to a `dial` of **exactly one** endpoint; ring groups and follow-me
stages are exempt by design, since "the group did not answer" is not the same
statement as "this person did not answer".

A chain of `forward always` is followed at most **five** hops deep, and a
destination that resolves to nothing rings nobody rather than failing the call.

### Collecting a destination

The caller enters up to 20 digits, terminated by `#`. A destination that matches
an extension of the tenant stays an extension; anything else goes out through the
[outbound routes](../routing/outbound.md) — so "forward to 101" and "forward to
my mobile" both mean what the person pressing the keys meant.

**Entering nothing changes nothing.** A caller who gave up did not ask for their
existing forward to be cleared.

## Only the caller's own state changes

Both steps refuse a call that is not from an authenticated endpoint, and they
only ever change the state of **the endpoint that placed the call** — never the
number that was dialled, and never the `From` header.

Without that, somebody who knew a customer's DID and their feature codes could
point that customer's phone at a premium-rate number, and the first sign of it
would be the bill.

A call that arrives over a trunk therefore cannot set a feature code. The step
returns without doing anything and the plan continues.

## State survives a restart

Do-not-disturb and forwarding are **runtime state, not configuration**. They live
in `features.json` at the root of the [data directory](../configuration/data-directory.md)
and are never written back into the files that hold SIP passwords.

Without a `data_dir` they still work — they just do not outlive the process, and
the PBX says so at startup:

```
feature codes are configured but data_dir is not:
do-not-disturb and call forwarding will not survive a restart
```

State belonging to an account that no longer exists is dropped at startup, so
deleting an account in the editor cannot leave calls forwarding somewhere
forever.

## The `feature_codes:` block is not a dispatcher

A tenant may also carry a `feature_codes:` block:

```yaml title="configs/tenants/acme/tenant.yaml"
feature_codes:
  voicemail: "*97"
  dnd_on: "*78"
  dnd_off: "*79"
```

:::danger[Nothing dispatches on it]
The block is validated — it rejects a code that collides with an account
extension or a dialplan extension — and the editor offers all eight fields. But
**no code in it routes a call**. Dialling `*78` reaches the feature only because
some dialplan file declares `extension: "*78"`.

The one value read at run time is `feature_codes.voicemail`, and only to fill
`{{.FeatureCode}}` in a
[voicemail notification email](./voicemail.md#templates). `queue_login`,
`queue_logout` and `record_toggle` are read by nothing at all.

Fill it in if you want the code to appear in notification mail. Do not expect it
to make a number work.
:::

## Recording toggle

The `record` step arms or disarms recording for one call:

```yaml
steps:
  - {id: rec, type: record, action: start, confirm: ../../../sounds/recording-on.wav}
  - {id: ring, type: dial, target: {kind: endpoint, endpoint: "100"}}
```

| Field | Required | Values |
| --- | --- | --- |
| `action` | yes | `start`, `stop`, `toggle` |
| `confirm` | no | A WAV played after the change. |

It **arms rather than opens**: the file is created when the call is bridged, so a
`record` step has to sit *in front of* the dial that creates the far leg. See
[Call recording](../operations/recording.md).

## Blind transfer

Blind transfer needs no configuration at all. A phone in a bridged call sends
`REFER`; the PBX points the other party at the new destination and rebuilds the
bridge from the two survivors.

It works in both directions — the original caller can transfer, and so can a
person who was dialled, which is the everyday "agent transfers the customer"
case.

**Attended transfer is not supported.** An incoming `Replaces` header is stripped
and the transfer degrades to blind, with a log line saying so.

A transfer cannot send a call anywhere the tenant could not have dialled itself.
The `Refer-To` target must be an account extension of the tenant, another
tenant's extension where [inter-tenant calling](../routing/inter-tenant.md)
allows it, or a number the tenant's own outbound routes accept. Anything else is
refused — otherwise a compromised phone would be a toll-fraud tool with no
credentials required.

Only one transfer runs at a time per call, and only the first resolved target is
used; a transfer never forks.

:::note[Why a refused transfer is not a 4xx]
The media library answers `202 Accepted` and builds its client dialog before
Lyno's handler runs, so a refusal cannot be a 4xx to the `REFER`. It surfaces as
a failure `NOTIFY` on the transferor's dialog instead. If a phone reports a
transfer as accepted and then as failed, that is this.
:::

## Reference

Step schemas: [Extension files → `dnd`, `forward`, `record`](../reference/extension-config.md#steps).
