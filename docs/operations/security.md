---
id: security
title: The security guard
sidebar_position: 5
description: Packet rate limits and bans that work, and a fraud-ceiling block that does not.
---

# The security guard

Two things always happen to a phone system on the internet: password guessing
and toll fraud. Lyno has a guard for the first. The second is
[configurable but not enforced](#the-fraud-limits-do-nothing) — read that section
before you rely on it.

```yaml title="configs/lyno.yaml"
security:
  enabled: true
  packet_rate: 50
  packet_burst: 200
  auth_failures: 5
  auth_window: 10m
  ban_duration: 10m
  ban_max: 24h
  max_tracked: 20000
  max_datagram: 9000
  trust_loopback: true
  allow: ["203.0.113.0/24"]
  deny: ["198.51.100.9"]
```

Everything except `max_datagram`, `allow` and `deny` is shown at its default, so
**`enabled: true` on its own is a reasonable configuration**. A zero or missing
value falls back to the default rather than switching the check off — with the
exception of `max_datagram`, which is passed through as written and is `0`, that
is off, unless you set it.

## How it works

The guard sits in the transport read filter, so it **drops packets before they
are parsed**. A flood therefore costs almost nothing: no SIP message is built,
no handler runs, no response is sent.

A packet is examined in this order:

1. **Oversized?** A UDP datagram larger than `max_datagram` is dropped.
2. **Trusted?** Loopback (when `trust_loopback`), any address discovered for a
   trunk, and anything matching `allow` is admitted without accounting.
3. **Denied?** A source matching `deny` is refused. **Deny wins over allow.**
4. **Banned?** Refused, and counted.
5. **Too fast?** Over `packet_rate` / `packet_burst`, refused.

A phone legitimately bursts — REGISTER, INVITE, ACK, BYE inside a second — so
the burst is deliberately generous relative to the rate.

:::note[`allow` is a trust statement, not just a filter]
An address matching `allow` is exempt from banning and rate limiting as well as
from `deny`. Use it for a carrier or a monitoring host, not as a general
allowlist.
:::

### There is no SIP response

A refused packet gets **no answer at all** — not a 403, not a 503. On UDP the
datagram is discarded; on TCP, TLS or WebSocket the connection is closed. Nothing
reaches a handler, which is the point.

## Bans

`auth_failures` failed authentications within `auth_window` earn a ban of
`ban_duration`. A repeat offender's ban **doubles each time**, up to `ban_max`.
An address that behaves for ten ban durations has its strike count reset.

Digest authentication is always two round trips, so **the first unauthenticated
REGISTER of every phone is a challenge, not a failure** — it is not counted. What
is counted:

| Event | Counted |
| --- | --- |
| REGISTER for an unknown user (answered 404) | yes |
| REGISTER with a rejected digest response | yes |
| A 401 challenge | **no** |
| INVITE from an unknown SIP domain (403) | yes |
| INVITE from an unknown account (403) | yes |
| INVITE with a rejected `Authorization` header | yes |
| INVITE with no credentials at all | **no** — that is a challenge |
| A successful authentication | clears the window |

`max_tracked` caps the address table so the tracker cannot itself become the way
to exhaust memory. When it is full the guard **fails open** rather than dropping
traffic it cannot account for.

Bans lift on expiry, when an address becomes trusted, or when an operator lifts
one.

## A carrier is never banned

Every address discovered for a trunk is trusted automatically and needs no entry
in `allow`. A carrier legitimately bursts, and a banned carrier is a
self-inflicted outage. That includes trunks pinned by `match_ips` with
`auto_ips: false`.

## Watching it

The dashboard's **Security** tab lists what the guard is holding at arm's length:

```
SOURCE            STATE   REASON          STRIKES  FAILURES  EXPIRES  DROPPED  TENANT
198.51.100.9      banned  auth failures   2        7         18m      412      acme
```

Press `x` to lift a ban. It is the one destructive dashboard action aimed at
letting a real customer back in — banning is the feature most likely to shut
somebody out at three in the morning, and "restart the PBX" is a worse answer
than a keypress.

The tab shows `The security guard is not enabled` when `security.enabled` is off,
which is a different statement from `Nothing is being blocked`.

The same data is on the [management API](./api.md) at `/v1/security/bans` and
`/v1/security/counters`, and lifting a ban is
`DELETE /v1/security/bans/{ip}`.

In the log:

- `source banned` at warn, with the address, reason, strike count and expiry;
- `ban expired` / `ban lifted` at info;
- `dropped packets from banned sources` once a minute, with a total and the
  worst three offenders — a banned source is never logged per packet, because
  that is exactly the flood being defended against.

Nothing here goes over the event bus. The bus drops events when a subscriber
falls behind, which is right for a dashboard and wrong for the numbers that
describe a flood, so the dashboard polls instead.

## Unhandled SIP methods

`SUBSCRIBE`, `MESSAGE`, `PUBLISH`, `UPDATE` and `PRACK` are answered
`405 Method Not Allowed` with an `Allow` header. Scanners hammer them, and
answering explicitly is both more correct than silence and the only way they
show up in the packet counters. They do not count as authentication failures.

## What does not work

### The fraud limits do nothing

:::danger[`security.limits` is not enforced]
The whole block — on the global `security:` and on a tenant's — is parsed,
merged, validated and offered by the configuration editor, and **nothing ever
consults it**. The function that would apply the ceilings has no callers in the
running system.

```yaml
security:
  limits:
    max_concurrent_calls: 60          # not enforced
    max_concurrent_per_account: 3     # not enforced
    max_outbound_per_minute: 10       # not enforced
    blocked_prefixes: ["+882", "+1900"]   # not enforced
    outbound_minutes_per_hour: 240    # not enforced
    outbound_minutes_per_month: 20000 # not enforced
```

`blocked_prefixes` in particular does **not** block anything. Do not treat it as
a barrier against premium-rate fraud.

Until this is wired up, the controls that actually exist are the guard above,
your carrier's own spend limits, and not leaking SIP passwords.
:::

The minute caps have a second, now-moot problem: the code that would reload them
from the call log at startup is never called, so even once the ceilings are
enforced they will start from zero after every restart.

### `security.acl` is not enforced

```yaml
security:
  acl:
    register: {allow: ["203.0.113.0/24"]}   # not enforced
    invite:   {deny:  ["198.51.100.0/24"]}  # not enforced
```

The per-method allow and deny lists are validated and editable, and the guard
never reads them. Use the top-level `allow:` and `deny:`, which are enforced —
at the cost of not being able to distinguish REGISTER from INVITE.

### `security.require_srtp` is not enforced

Nothing inspects an SDP offer. A caller offering plain RTP is never refused,
whatever this is set to. The same applies to a tenant's own `require_srtp`.

### TLS and SRTP listeners do not work

```yaml
sip:
  transports:
    - udp
    - {transport: tls, bind_port: 5061, srtp: sdes}    # will not start
  tls:
    cert_file: /etc/lyno/tls/cert.pem
    key_file: /etc/lyno/tls/key.pem
```

:::danger[A `tls` or `wss` listener cannot bind]
Validation demands a certificate for a `tls` or `wss` listener, and then the
certificate is **never handed to the SIP stack**. The listener is created with no
TLS configuration and fails to bind. `wss` passes validation while plain `ws` is
rejected, and neither can work.

`srtp:` on a transport and `media.savp_profile` are likewise accepted and never
applied — they appear in the startup summary and in the `-validate` output and
change nothing else. Every call is plain RTP.

Run SIP over UDP or TCP, and put the transport security in front of the PBX.
:::

The certificate machinery does work for the [management API](./api.md), which is
what `api.tls` uses.

## Per-tenant security

A tenant may set `acl`, `limits` and `require_srtp` under `security:` in its own
`tenant.yaml`. All three are in the list above: none of them are enforced today.

Banning and rate limiting are deliberately **not** available per tenant, because
they act on a source address before anything has decided which tenant it belongs
to.

## Reference

Key-by-key schema: [`lyno.yaml` → `security`](../reference/global-config.md#security).
