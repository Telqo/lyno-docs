---
id: mobile
title: Mobile apps
sidebar_position: 7
description: Native apps as one more phone on an extension — LiveKit for the media, webhooks for the wake-up push, and a device API with revocable tokens.
---

# Mobile apps

A native app becomes **one more phone on an extension**. When a call forks to
that extension the PBX offers one extra leg toward a LiveKit SIP bridge, and
the app joins the room it is told about.

This needs three things: a LiveKit deployment, a
[webhook endpoint](./webhooks.md) the tenant's own backend listens on, and a
backend that turns the wake-up event into an APNs or FCM push. Lyno does not
talk to Apple or Google itself.

## How a call reaches the app

1. A call reaches an extension and forks to its phones. If the extension has a
   registered device, the coordinator adds one leg toward the LiveKit SIP
   bridge and mints a room-scoped join token.
2. A `mobile.ringing` [webhook](./webhooks.md) carries the room, the token, the
   LiveKit URL and the caller to the tenant's backend — **before any SIP
   message could reach the phone**.
3. The backend pushes it to the device. The app shows its incoming-call screen
   and joins the room.
4. `livekit/sip` holds the `200` until a participant publishes, so the SIP leg
   answers only once the app is actually in the room.

That last point is why this needs no special case in the fork logic: the
existing "first answer wins, cancel the rest" race stays correct, because the
mobile leg does not answer until somebody really picked up.

If the offer fails or is cancelled, the room is deleted after five seconds —
long enough for a late `200` to settle. A `mobile.ended` webhook follows with
the outcome, so the backend can dismiss the call screen.

| Lifetime | Value | Why |
| --- | --- | --- |
| Join token minted with the offer | 2 minutes | Has to outlive the longest sane ring, not the call. Staying in a room needs no token. |
| `mobile.ringing` webhook job | 60 seconds | An event that arrives after the caller gave up is worse than nothing. |
| Room reachable through the token endpoint | 4 hours | Covers an app that reconnects mid-call. |
| One-time call grant | 60 seconds | Call setup either happens in seconds or has already failed. |

## Configuring LiveKit

The block sits on `System`, and a tenant may override it. It is a **pointer on
both**: an override replaces the whole block rather than merging field by
field, so "said nothing" stays distinguishable from "switched off". No block at
all means the PBX talks to no LiveKit deployment.

```yaml
configVersion: lyno/v1
kind: System
spec:
  livekit:
    url: https://lyno.livekit.cloud
    apiKey: APIxxxxxxxx
    apiSecretFile: /etc/lyno/secrets/livekit
    sipHost: sip.lyno.example.com
    sipPort: 5060
    sipTransport: udp
    roomPrefix: lyno-
    outboundTrunkId: ST_xxxxxxxx
    matchIps: ["198.51.100.20"]
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `url` | string | yes | The LiveKit deployment. |
| `apiKey` | string | yes | |
| `apiSecret` | string | no | Inline. The least good option. |
| `apiSecretFile` | path | no | Read at startup. Setting **both** is refused. |
| `sipHost` | string | yes | Where the bridge reaches this PBX. |
| `sipPort` | int | no | Must be in range. |
| `sipTransport` | string | no | `udp` or `tcp`. **`tls` is refused by name.** |
| `transportId` | string | no | Pins the SIP leg to one named listener, like a trunk. |
| `auth` | object | no | Credentials the bridge authenticates with. |
| `matchIps` | list | no | Extra source addresses for the bridge. |
| `roomPrefix` | string | no | Prefix for generated room names. |
| `outboundTrunkId` | string | no | The LiveKit outbound trunk used to call back into the PBX. |

`LYNO_LIVEKIT_API_SECRET` wins over `apiSecretFile`, which wins over
`apiSecret` — the same order the [TTS key](./prompts.md) and
[webhook secrets](./webhooks.md) use. Leaving all three empty is valid,
because the environment may supply it at runtime.

:::caution[`sipTransport: tls` is refused, not ignored]
SIP-TLS listeners are not wired through to the SIP stack, so a `tls` value is
rejected at startup rather than accepted and quietly downgraded. A transport
that validates and then goes out in the clear is the worse failure — the same
reasoning that keeps the `srtp` and `wss` settings honest. See
[what does not work](./security.md#what-does-not-work).
:::

## Devices and their tokens

An installation logs in once with the SIP domain, an account username and
password, and a device id:

```http
POST /v1/mobile/login
{"domain": "acme.pbx.example.com", "username": "alice", "password": "...",
 "device": {"id": "...", "platform": "ios", "push": {"apns": "..."}}}
```

`platform` must be `ios` or `android`. What goes in `push` is between the app
and the tenant's backend — Lyno stores it and hands it back, it never contacts
a push service.

**The bearer token is deliberately not a JWT.** A JWT is valid until it expires
no matter what happens in between, and *"this phone was stolen, log it out
now"* is a requirement here rather than a nice-to-have. A random token checked
against a stored SHA-256 digest is revoked by deleting one record; a signed
claim cannot be. The digest is plain SHA-256 for the same reason
[API tokens](./api.md) use it: the token is high-entropy random already, so a
slow key derivation buys nothing and turns every request into a way to burn
CPU.

A failed login charges a **per-account** rate-limit bucket as well as the
per-source one, so a botnet rotating addresses against a single account still
runs out of budget.

## The device API

Everything under `/v1/mobile` runs on a device token, not an operator token.
Login is public — the credentials are the body.

| Route | What it does |
| --- | --- |
| `POST /v1/mobile/login` | Exchange credentials for a device session. |
| `POST /v1/mobile/token/refresh` | Roll the token. |
| `POST /v1/mobile/logout` | Revoke this device. |
| `GET /v1/mobile/me` | Who this token belongs to. |
| `PUT /v1/mobile/device` | Update the push registration. |
| `GET /v1/mobile/voicemail` | This extension's messages. |
| `GET /v1/mobile/voicemail/{id}` · `/audio` | One message, and its audio. |
| `POST /v1/mobile/voicemail/{id}/read` | Mark a message read. |
| `DELETE /v1/mobile/voicemail/{id}` | Delete a message. |
| `GET /v1/mobile/cdr` | This extension's [own call list](#the-apps-call-list), cursor-paged. |
| `GET /v1/mobile/recordings/{id}/audio` | The [recording](#recordings) of one of its own calls. |
| `POST /v1/mobile/calls` | Place a call: `{"to": "..."}`. |
| `POST /v1/mobile/calls/{call_id}/hangup` | End a call this extension is on. |
| `POST /v1/mobile/calls/{call_id}/transfer` | [Hand the call on](#transferring-a-call): `{"to": "..."}`. |
| `POST /v1/mobile/livekit/token` | A fresh join token for a room: `{"room": "..."}`. |

A room the extension was never offered answers **404, never 403**. A room name
is a record id, and confirming that one exists for somebody else would turn
the endpoint into an enumerator. The hangup and transfer routes follow the same rule
for a call id.

**Fetching the audio does not mark a message read.** An app may download a
recording only to cache it, so the app says when somebody has actually listened.
`/read` answers `{"status": "read"}`. A message that was already read, or that
the owner has filed in another folder from a handset, stays where it is, and
that is not an error.

### The app's call list

`GET /v1/mobile/cdr` lists the calls this extension **placed, answered or
missed**. A ring group call that a colleague picked up is on the colleague's
list and not on this one.

Each row carries `missed`: this extension was rung and nobody picked up. Use it
rather than `answered`, which only says that the PBX took the call. A caller who
rang out into voicemail was answered by the mailbox, and is still a missed call.

The route takes `from`, `to`, `number`, `cursor` and `limit`, with the same
meaning as on [`/v1/cdr`](./api.md#filtering-and-pagination).

#### Recordings

Each row also carries `recorded`. When it is true,
`GET /v1/mobile/recordings/{id}/audio` serves the audio, with the `id` of the row.

Only the extension that **placed** the call and the one that **picked it up** may
listen. A phone that only rang, a colleague, and whoever the call was transferred
to get the same 404 as for an id that does not exist. `recorded` can be false for
a moment after a call, until the file is finished.

Calls recorded before the call log named its recording answer 404 too, and
`-reindex` does not change that. The audio is still there for an operator on
[`/v1/recordings`](./api.md#recordings--recordingsread).

:::caution[Access follows the extension number, not the person]
Give an extension to somebody else and their app can play the recordings of the
calls the previous user placed or answered on it. Use a new number when that
matters.
:::

A local file supports `Range`; one from a bucket is sent whole. The route never
redirects, whatever [`recordings.presign`](./api.md#what-does-not-work) says,
because the app's token would travel along.

Days indexed by an older version only know who placed a call, or who answered
one from a trunk. [Rebuild their indexes](./call-logs.md#rebuilding-the-index)
once after upgrading to fill in the rest.

Two operator routes sit alongside them, on an ordinary API token:

| Route | Scope |
| --- | --- |
| `GET /v1/mobile/devices` | `mobile:read` |
| `DELETE /v1/mobile/devices/{tenant}/{deviceId}` | `mobile:manage` |

## How an app-originated call comes back

`POST /v1/mobile/calls` does not place the call directly. The PBX mints a room
and a **single-use grant**, then asks LiveKit to create a SIP participant that
dials back into the PBX with the grant in an `X-Lyno-Token` header —
`livekit/sip` forwards `X-*` headers onto the INVITE verbatim.

When that INVITE arrives, **the grant is the authorisation, not the source
address.** Operator-configured trunks are trusted by IP, but the bridge is
shared infrastructure whose egress may not even be pinnable on LiveKit Cloud.
What proves the call is that a live, authenticated app session asked for
exactly this destination less than a minute ago. The address only selected the
code path.

Grants live in memory only, by design. A grant that does not survive a restart
is a call setup that fails loudly within 60 seconds — the app sees the call not
connect and retries. A persisted grant would be a stored credential needing its
own sweeping, revocation and `0600` story, for no benefit.

## Ending a call from the app

**Leaving the room does not hang up.** `livekit/sip` keeps its own participant
in the room when the app disconnects, and with it the SIP leg toward the PBX —
the far end would be left listening to silence until they gave up. An app that
ends a call therefore says so:

```http
POST /v1/mobile/calls/{call_id}/hangup
```

`call_id` is the one the app already holds: from the `mobile.ringing` payload
for a call it answered, or from the `POST /v1/mobile/calls` response for one it
placed. The PBX deletes that call's room, the bridge sends `BYE`, and the call
ends through the ordinary path — CDR, `call.ended` webhook and all.

It answers `{"status": "ended"}`, and does so again if the call was already
over: the app and the far end racing to hang up is not an error. A call the PBX
never set up for this extension answers 404.

Called while an offer is **still ringing**, it withdraws the app leg for every
device on the extension — the desk phones ring on. An app that merely declines
on one device should not call it; it has nothing to tell the PBX.

After a [transfer](#transferring-a-call) the same route still works for the app
that transferred: it ends the call for both parties left on it. While the target
is still being rung, it ends the original call and stops the ringing.

The route needs a LiveKit deployment and answers 503 without one. It does not
need a [webhook](./webhooks.md): a tenant that sends no wake-ups can still place
calls from the app, and has to be able to end them.

## Transferring a call

An app has no SIP dialog to send a `REFER` on, because its leg ends at the
LiveKit bridge. It asks over HTTP instead:

```http
POST /v1/mobile/calls/{call_id}/transfer
{"to": "200"}
```

This is a [blind transfer](../dialplans/feature-codes.md#blind-transfer), and it
works for a call the app answered as well as one it placed. **The original call
is left alone until the target picks up**, so a target that is busy costs
nothing: the app is still on the call and can try somebody else.

The request blocks while the target rings, for up to **30 seconds**. Give the
HTTP client a longer timeout than that. A client that disconnects stops waiting
for the answer; it does not stop the transfer.

| Status | `code` | Meaning |
| --- | --- | --- |
| `200` | — | `{"status": "transferred"}`. The target has taken the app's place. |
| `400` | `invalid_request` | `to` is missing or empty. |
| `404` | `not_found` | No such call for this extension. |
| `409` | `conflict` | The call is not connected, is already being transferred, or ended before the transfer was complete. |
| `422` | `refused` | This extension may not send a call there, or a ceiling was reached. |
| `504` | `no_answer` | The target is busy, declined, did not answer or is not reachable. |
| `503` | `internal` | There is no LiveKit deployment for this tenant. |

The `message` on a 409, 422 or 504 is written to be shown to the person holding
the app. A refusal never says which prefix or ceiling was hit, since that would
tell an attacker how close they are. The log does.

- **`to` is a plain extension or number.** Anything containing `@`, `:` or `/`
  is refused. The destination then passes the same check as a phone's `REFER`:
  only what the tenant could have dialled itself.
- **Every phone of the target rings, its app included.** The wake-up push goes
  out as for any other call, so an extension that only has an app can be a
  target.
- **An outside target counts as a new outbound call** against the
  [fraud limits](./security.md#the-fraud-limits) of the extension that
  transfers, including when an extension forwards to an outside number.
- **A call that belongs to another tenant cannot be transferred.** Its
  destinations would resolve through that tenant's routes, on that tenant's
  bill.

Once the target has answered, the PBX deletes the app's room. **Do not call the
hangup route to clean up after a successful transfer**: it would end the call for
the two people left on it. A [recording](./recording.md) of the call stops at the
transfer.

## Validation

- `livekit`: a missing `url`, `apiKey` or `sipHost`; `apiSecret` and
  `apiSecretFile` both set; a `sipPort` out of range; `sipTransport: tls`; a
  `transportId` naming no listener — checked for a tenant's override too, since
  it replaces the global block rather than inheriting from it.
