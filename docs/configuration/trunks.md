---
id: trunks
title: Trunks
sidebar_position: 5
description: Connecting to a carrier — registration, caller ID, and how inbound source addresses are discovered.
---

# Trunks

A trunk is a connection to a carrier. Trunks are defined globally in
`lyno.yaml`; by default they are shared by every tenant, and the DID decides who
an inbound call belongs to.

```yaml title="configs/lyno.yaml"
trunks:
  - name: carrier
    host: sip.provider.example
    port: 5060
    transport: udp
    auth:
      username: "12345678"
      password: "change-me"
    registration:
      enabled: true
      expiry: 5m
      contactUser: "12345678"
    inbound:
      matchIps: ["198.51.100.7"]
      autoIps: true
    callerId:
      number: "+31201234567"
      name: Acme
```

| Field | Default | Purpose |
| --- | --- | --- |
| `name` | — | Identifier used by routes and `defaultTrunk`. Required and unique. |
| `host` | — | Carrier hostname or IP. Required. |
| `port` | `5060` | Signalling port. |
| `transport` | `udp` | `udp` or `tcp`. |
| `tenant` | — | Pins every inbound call on this trunk to one tenant. |
| `auth` | — | Username and password for outbound authentication and registration. |
| `registration` | off | Register to the provider — see below. |
| `inbound` | — | Which source addresses count as this trunk. |
| `callerId` | — | Fallback caller ID when the tenant has none. |

## Registration

Some carriers identify you by a registration rather than by IP.

```yaml
registration:
  enabled: true
  expiry: 5m
  contactUser: "12345678"
```

- `enabled: true` **requires** `auth`; validation refuses the combination
  without it.
- `expiry` defaults to `5m` when registration is enabled. Lyno re-registers at
  roughly 75% of the expiry.
- `contactUser` sets the user part of the Contact URI. It defaults to the
  `auth` username. A provider that rings a registered line sends each call to
  this Contact, so its user part comes back as the request URI of every
  inbound call on the trunk. The address of record is always the `auth`
  username.

### Which number an inbound call is for

Providers put the dialled number in different places. One that routes by number
puts it in the request URI. One that rings a registered line sends the call to
the registered Contact — the account — and leaves the number in `To`.

Lyno looks at the request URI first and `To` second, and takes the first of the
two that the configuration names: an inbound override, a tenant's DID or DID
pattern, or an inbound route of the trunk's own tenant. If neither is named the
request URI is used, which is what a catch-all route then receives.

Numbers are compared without their leading `+`, so `+31201234567`,
`31201234567` and `0031 20 123 45 67` are the same number wherever they are
written or received. National notation (`0201234567`) is not expanded: write a
number the way your provider delivers it, or internationally. The call is
recorded under the spelling in your configuration.

:::caution[An expiry under 5 minutes is warned about, not refused]
What is too short is the provider's to say, so nothing rejects it. But the cost
is invisible from the setting itself — re-registration happens at 75% of the
expiry, so `expiry: 1m` means a REGISTER every 45 seconds — and a provider that
answers by throttling makes the trunk look **broken** rather than impolite.

Below `5m` the startup log spells the arithmetic out:

```
registration expiry is shorter than most providers allow;
the trunk may be throttled or blocked for hammering the registrar
```
:::

A trunk that fails to register is retried with a backoff and reported as down on
the dashboard's Trunks tab. One unreachable trunk never affects the others or
the process.

If a trunk needs no registration — the carrier authorises you by source IP —
omit the `registration` block entirely and keep `auth` only if outbound calls
are challenged.

## How inbound calls are recognised

An incoming INVITE is a trunk call when its **source address** belongs to a
trunk. Those addresses come from two places, and they add up:

**DNS discovery (`autoIps`, on by default).** The trunk `host` is resolved to
its A/AAAA records, plus the targets of its `_sip._udp` and `_sip._tcp` SRV
records, and refreshed **every five minutes**. A provider that changes gateways
therefore does not break inbound calls, and there is usually no allowlist to
maintain.

**Explicit addresses (`matchIps`).** Gateways DNS does not reveal, added to
whatever discovery found. Because they are additive, they keep working when
resolution fails — which is the reason to list your carrier's known signalling
IPs even when discovery works.

```yaml
inbound:
  matchIps: ["198.51.100.7", "198.51.100.8"]
  autoIps: false      # rely on matchIps alone
```

A trunk configured with a literal IP as its `host` needs no DNS at all.

The discovered addresses are logged on startup and whenever they change, and the
dashboard's Trunks tab shows them under **INBOUND FROM**. Check there first when
inbound calls are rejected while outbound works.

:::caution[A trunk matching 127.0.0.1 swallows local calls]
If a trunk's addresses include the loopback address, every INVITE from loopback
is classified as a trunk call and never gets the chance to authenticate. This
only bites on a development machine, but it is confusing when it does.
:::

## Caller ID

The number presented on an outgoing call resolves as: the **tenant's**
`callerId`, then the **trunk's** `callerId`, then nothing. One carrier account
can therefore serve many tenants while each presents its own number.

## Pinning a trunk to one tenant

```yaml
trunks:
  - name: acme-only
    tenant: acme
    host: sip.provider-b.example
```

Every inbound call on this trunk belongs to `acme`, whatever number it arrives
on — useful when a tenant brings their own carrier account. The tenant must
exist; validation refuses an unknown name.

## Outbound

Trunks are chosen by [outbound routes](../routing/outbound.md) and by
`defaultTrunk`. A route names a trunk; nothing else about a trunk affects
outbound routing.
