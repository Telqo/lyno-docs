---
id: global-config
title: lyno.yaml
sidebar_position: 1
description: Every key of the main configuration file, with defaults and validation rules.
---

# `lyno.yaml` reference

The main configuration file holds what every tenant shares. Paths in it resolve
against the directory containing the file.

```yaml
sip: {...}
media: {...}
moh: {...}
trunks: [...]
inbound_overrides: [...]
outbound_routes: [...]
default_trunk: carrier
tenants_dir: tenants
timezone: Europe/Amsterdam
allow_inter_tenant: false
data_dir: /var/lib/lyno
cdr: {...}
recording: {...}
storage: {...}
voicemail: {...}
smtp: {...}
tts: {...}
api: {...}
security: {...}
```

## Top level

| Key | Type | Default | Purpose |
| --- | --- | --- | --- |
| `sip` | object | see below | SIP listeners and identity. |
| `media` | object | see below | Codecs and RTP. |
| `moh` | object | — | Global music-on-hold classes. |
| `trunks` | list | — | Carrier trunks. |
| `inbound_overrides` | list | — | DID redirects that beat every tenant claim. |
| `outbound_routes` | list | — | Fallback outbound routes, tried after a tenant's. |
| `default_trunk` | string | — | Trunk used when no route matches. The number is sent unchanged. |
| `tenants_dir` | string | `tenants` | Directory of tenant subdirectories. |
| `timezone` | string | `Local` | IANA timezone for time conditions, unless a tenant or condition overrides it. |
| `allow_inter_tenant` | bool | `false` | Ceiling for [inter-tenant calling](../routing/inter-tenant.md). |
| `data_dir` | path | — | The writable tree. See [The data directory](../configuration/data-directory.md). |
| `cdr` | object | off | [Call logs](../operations/call-logs.md). |
| `recording` | object | off | [Call recording](../operations/recording.md). |
| `storage` | object | — | Object storage for recordings. |
| `voicemail` | object | off | [Voicemail](../dialplans/voicemail.md). |
| `smtp` | object | — | The relay voicemail notifications go through. |
| `tts` | object | — | [Prompt generation](../operations/prompts.md). |
| `api` | object | off | [Management API](../operations/api.md). |
| `security` | object | off | [The security guard](../operations/security.md). |

## `sip`

```yaml
sip:
  bind_host: 0.0.0.0
  bind_port: 5060
  transports: [udp]
  external_host: 203.0.113.10
  user_agent: lyno-pbx
  contact_user: lyno-pbx
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `bind_host` | string | `0.0.0.0` | Address to listen on. |
| `bind_port` | int | `5060` | Port to listen on. |
| `transports` | list | `[udp]` | See below. |
| `external_host` | string | — | Address advertised in SIP when the PBX is behind NAT. |
| `user_agent` | string | `lyno-pbx` | Product token in `User-Agent` and `Server` headers. Setting it empty removes both. |
| `contact_user` | string | `user_agent` | User part of the `Contact` header the PBX advertises. Also the fallback `From` display name. |
| `tls` | object | — | Certificates for a `tls` or `wss` listener. **Not applied — see below.** |

`user_agent` and `contact_user` are separate settings because the SIP library
builds the `Contact` from its own name field. Feeding them separately is the
only way to keep a product name out of the `Contact` while still controlling the
headers.

### `transports[]`

A listener is either a bare protocol name or a mapping:

```yaml
sip:
  transports:
    - udp
    - {id: phones, transport: tcp, bind_port: 5060}
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `transport` | string | — | `udp`, `tcp`, `tls` or `wss`. Required. |
| `id` | string | the protocol name | Names the listener so a trunk can pin to it with `transport_id`. A second listener of the same protocol becomes `tcp-2`. |
| `bind_host` | string | `sip.bind_host` | |
| `bind_port` | int | `sip.bind_port`, or `5061` for `tls` and `443` for `wss` | |
| `srtp` | string | `off` | `off`, `sdes` or `dtls`. **Not applied — see below.** |

A listener written as a bare string is written back as a bare string, so the
editor round-trips a file nobody changed.

:::danger[`tls`, `wss` and `srtp` do not work]
Validation demands a certificate in `sip.tls` for a `tls` or `wss` listener, and
the certificate is then never handed to the SIP stack: the listener is built with
no TLS configuration and **fails to bind**. `srtp:` on a transport and
`media.savp_profile` are accepted, reported in the `-validate` summary, and never
applied — every call is plain RTP.

Use `udp` or `tcp`. Details on [the security page](../operations/security.md#tls-and-srtp-listeners-do-not-work).
:::

### `sip.tls`

Validated, and only actually used by [`api.tls`](#api). Listed for completeness:
`cert_file`, `key_file`, `certificates[]` (`cert_file` + `key_file` pairs
selected by SNI), `client_ca_file` (mutual TLS, all or nothing), `min_version`
(`1.2` or `1.3`, default `1.2`) and `reload_every` (default one minute).

## `media`

```yaml
media:
  codecs: [alaw, ulaw]
  rtp_port_min: 10000
  rtp_port_max: 20000
  external_ip: 203.0.113.10
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `codecs` | list | `[alaw, ulaw]` | Only `alaw` and `ulaw` are supported. Offered identically on both legs — there is no transcoding. RFC 2833 telephone-event is always added, since every keypad feature depends on it. |
| `rtp_port_min` | int | library default | Must be set together with `rtp_port_max`. |
| `rtp_port_max` | int | library default | Must be greater than `rtp_port_min`. |
| `external_ip` | string | — | Address advertised in SDP when the PBX is behind NAT. |
| `savp_profile` | string | — | `always` or `mirror`. **Validated and never applied.** |

## `moh`

```yaml
moh:
  default: ../sounds/moh/default.wav
  classes:
    jazz: ../sounds/moh/jazz.wav
```

| Key | Type | Notes |
| --- | --- | --- |
| `default` | path | The class named `default`. |
| `classes` | map | Class name → WAV path. Tenants may add to and override this map. |

All files must be [8 kHz mono 16-bit PCM WAV](../dialplans/audio.md).

## `trunks[]`

```yaml
trunks:
  - name: carrier
    tenant: acme
    host: sip.provider.example
    port: 5060
    transport: udp
    auth: {username: "...", password: "..."}
    registration: {enabled: true, expiry: 5m, contact_user: "..."}
    inbound: {match_ips: ["198.51.100.7"], auto_ips: true}
    caller_id: {number: "+31201234567", name: Acme}
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `name` | string | — | Required, unique. Referenced by routes and `default_trunk`. |
| `host` | string | — | Required. Hostname or IP. |
| `tenant` | string | — | Pins every inbound call on this trunk to one tenant. Must exist. |
| `port` | int | `5060` | |
| `transport` | string | `udp` | `udp` or `tcp`. |
| `transport_id` | string | — | Pins outgoing calls to one named listener from `sip.transports`. Must exist. |
| `auth.username` | string | — | |
| `auth.password` | string | — | |
| `registration.enabled` | bool | `false` | Requires `auth`. |
| `registration.expiry` | duration | `5m` | The re-registration period, not a retry delay. |
| `registration.contact_user` | string | — | User part of the Contact URI. |
| `inbound.match_ips` | list | — | Extra source addresses, added to what DNS discovers. |
| `inbound.auto_ips` | bool | `true` | Resolve `host` (A/AAAA + SIP SRV) to discover source addresses, refreshed every 5 minutes. |
| `caller_id.number` | string | — | Fallback when the tenant has none. |
| `caller_id.name` | string | — | |

See [Trunks](../configuration/trunks.md) for the behaviour behind these keys.

## `inbound_overrides[]`

```yaml
inbound_overrides:
  - did: "+31201234567"
    tenant: globex
    destination: {type: extension, target: "900"}
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `did` | string | yes | The number, or `*` as a global catch-all. |
| `tenant` | string | yes | The tenant that handles the call. |
| `destination.type` | string | no | Use `extension` or `ring_group`. See below. |
| `destination.target` | string | no | Extension number or ring group name. |

Without a `destination`, only the tenant is reassigned and that tenant's own
inbound routes decide the rest.

:::caution[Only two destination types are delivered]
Validation accepts all seven types — `extension`, `ring_group`, `queue`, `ivr`,
`voicemail`, `external` and `hangup` — and checks that the target exists. At run
time only `extension` and `ring_group` are delivered; the other five log
`invalid destination type` and answer the caller **404**.

Point the DID at an `extension` whose plan starts with the step you wanted. See
[Inbound routing](../routing/inbound.md#destination-types).
:::

## `outbound_routes[]`

```yaml
outbound_routes:
  - name: national
    pattern: '^0[1-9]\d{8}$'
    strip: 1
    prepend: "+31"
    trunk: carrier
```

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | yes | Label used in logs. |
| `pattern` | string | yes | Go regular expression. Must compile. Not anchored implicitly. |
| `strip` | int | no | Digits removed from the front, applied before `prepend`. |
| `prepend` | string | no | Text put in front of what remains. |
| `trunk` | string | yes | Must name an existing trunk. |

See [Outbound routing](../routing/outbound.md).

## `data_dir`

```yaml
data_dir: /var/lib/lyno
```

The writable tree. **No default**; required as soon as `cdr`, `recording` or
`voicemail` is enabled anywhere, or any tenant declares mailboxes. It is the one
path written back exactly as typed. See
[The data directory](../configuration/data-directory.md).

## `cdr`

```yaml
cdr:
  enabled: true
  retention: 8760h
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `enabled` | bool | `false` | Needs `data_dir`. No per-tenant override exists. |
| `retention` | duration | `0` | Zero keeps records forever. Applied by a 24-hour janitor. |

See [Call logs](../operations/call-logs.md).

## `recording`

```yaml
recording:
  enabled: true
  mode: all
  storage: local
  keep_local: true
  max_pending: 500
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `enabled` | bool | `false` | Needs `data_dir`. |
| `mode` | string | `none` | `none`, `inbound`, `outbound`, `internal` or `all`. |
| `storage` | string | `local` | `local` or `s3`. `s3` requires a `storage.s3` block. |
| `keep_local` | bool | `true` | Keep the local copy after a confirmed upload. |
| `max_pending` | int | `0` (no cap) | Stop recording past this many queued uploads. Only meaningful with `storage: s3`. |
| `retention` | duration | `0` | **Validated and never applied — no janitor exists.** |
| `beep` | bool | `false` | **Validated and never applied — no tone is played.** |

Overridable per tenant, but only `enabled` and `mode` are honoured there. See
[Call recording](../operations/recording.md).

## `storage`

```yaml
storage:
  s3:
    bucket: lyno-recordings
    region: eu-central-1
    path_style: false
    sse: AES256
    key_prefix: "{tenant}/recordings/{yyyy}/{mm}/{dd}/{callid}.wav"
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `s3.bucket` | string | — | Required when the block is present. |
| `s3.region` | string | — | Required unless `endpoint` is set. |
| `s3.endpoint` | string | — | For a store that is not AWS: MinIO, R2 (region `auto`), Wasabi. |
| `s3.path_style` | bool | `false` | `true` for MinIO and most self-hosted stores. |
| `s3.access_key_id` | string | — | Empty falls through to the environment, credentials file or instance role. |
| `s3.secret_access_key` | string | — | Must be set together with `access_key_id`, or neither. |
| `s3.session_token` | string | — | |
| `s3.key_prefix` | string | `{tenant}/recordings/{yyyy}/{mm}/{dd}/{callid}.wav` | Tokens `{tenant} {callid} {ext} {kind} {yyyy} {mm} {dd} {HH} {MM}`, case-sensitive. An unknown token is a validation error. |
| `s3.sse` | string | — | Empty, `AES256`, or `aws:kms` with `kms_key_id`. |
| `s3.kms_key_id` | string | — | Required for `sse: aws:kms`. |
| `s3.storage_class` | string | — | Omitted from the request when empty. |
| `s3.timeout` | duration | — | |
| `s3.max_retry_age` | duration | — | **Validated and never applied — the queue uses a fixed seven days.** |

## `voicemail`

```yaml
voicemail:
  enabled: true
  max_message: 3m
  min_message: 2s
  silence_timeout: 8s
  retention: 2160h
  prompts_dir: ../sounds/prompts/en
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `enabled` | bool | `false` | Needs `data_dir`. |
| `max_message` | duration | `3m` | Overridable per mailbox. |
| `min_message` | duration | `0` | Anything shorter is discarded, not stored. Must not exceed `max_message`. |
| `silence_timeout` | duration | `0` (off) | Stops the recording after continuous silence. |
| `retention` | duration | `0` | Zero keeps messages forever. Applied by a 24-hour janitor. |
| `prompts_dir` | path | — | The spoken fragments the retrieval menu assembles. |
| `mwi` | bool | `true` | **Validated and never applied — there is no NOTIFY sender.** |

See [Voicemail](../dialplans/voicemail.md).

## `smtp`

```yaml
smtp:
  host: smtp.example.com
  port: 587
  security: starttls
  username: pbx@example.com
  password: "change-me"
  from: Lyno PBX <pbx@example.com>
  max_attach: 5m
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `host` | string | — | Setting it makes `from` required. |
| `port` | int | 587 / 465 / 25 by `security` | |
| `security` | string | `starttls` | `none`, `starttls` or `tls`. `starttls` refuses to continue when the server does not offer it. |
| `username` | string | — | Authentication is attempted only when set: `PLAIN`, falling back to `LOGIN`. |
| `password` | string | — | |
| `from` | string | — | An RFC 5322 address, so `Lyno PBX <pbx@example.com>` is valid. |
| `timeout` | duration | `30s` | Bounds the whole conversation. |
| `max_attach` | duration | `0` (no limit) | A longer message is notified without the recording. |
| `subject` | string | built-in | `text/template`. |
| `body` | string | built-in | `text/template`. |
| `helo` | string | — | |
| `insecure_skip_verify` | bool | `false` | Accepts an unverifiable certificate. A footgun outside an internal relay. |

Overridable per tenant, field by field. Template variables are listed under
[Voicemail](../dialplans/voicemail.md#templates).

## `tts`

```yaml
tts:
  provider: elevenlabs
  api_key_file: /etc/lyno/elevenlabs.key
  voice: mwkFMsRX1kc5niMwNsbT
  model: eleven_multilingual_v2
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `provider` | string | — | Only `elevenlabs` is accepted, and nothing dispatches on it. |
| `api_key` | string | — | The worst of the three sources — `configs/` is usually in version control. |
| `api_key_file` | path | — | The file's contents. |
| `voice` | string | — | Default voice, overridden by the manifest and `-voice`. |
| `model` | string | `eleven_multilingual_v2` | |

`LYNO_ELEVENLABS_API_KEY` wins over `api_key_file`, which wins over `api_key`.
Only ever used by `-tts`; the running PBX never calls the API. See
[Prompt audio](../operations/prompts.md).

## `api`

```yaml
api:
  enabled: true
  bind_host: 127.0.0.1
  bind_port: 8080
  rate_limit: {requests_per_minute: 120, burst: 20}
  cors: {allowed_origins: []}
  recordings: {presign: false}
  tokens:
    - name: monitoring
      hash: "sha256:…"
      scopes: [status:read, cdr:read]
      tenants: [acme]
      expires: "2027-01-01"
```

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `enabled` | bool | `false` | A disabled block is not validated at all. |
| `bind_host` | string | `127.0.0.1` | Anything not loopback requires `api.tls`. |
| `bind_port` | int | **none** | Zero binds an ephemeral port the OS picks. Always set one. |
| `tls` | object | — | Same shape as [`sip.tls`](#siptls). This one is actually used. |
| `rate_limit.requests_per_minute` | float | `300` | |
| `rate_limit.burst` | float | `60` | **Ignored unless `requests_per_minute` is set too.** |
| `cors.allowed_origins` | list | — | Exact strings, no wildcard. Empty disables CORS entirely. |
| `recordings.presign` | bool | `false` | **Turning it on makes every recording download fail.** |
| `recordings.presign_ttl` | duration | `15m` | Inert, for the same reason. |
| `tokens` | list | — | At least one is required when enabled. |

### `api.tokens[]`

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | yes | Unique. This is what appears in the log. |
| `token` | string | one of | Plaintext. Refused below 32 characters. |
| `hash` | string | one of | `sha256:` plus 64 hex characters. Preferred. |
| `scopes` | list | yes | `status:read`, `cdr:read`, `recordings:read`, `voicemail:read`, `voicemail:delete`, `security:read`, `operate`. |
| `tenants` | list | no | Empty means every tenant. Each must exist. |
| `expires` | string | no | `YYYY-MM-DD` or RFC 3339. |

Exactly one of `token` and `hash`; two tokens may not share a secret. See
[Management API](../operations/api.md).

## `security`

```yaml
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

| Key | Type | Default | Enforced | Notes |
| --- | --- | --- | --- | --- |
| `enabled` | bool | `false` | yes | Everything below already has a default. |
| `packet_rate` | float | `50` | yes | Sustained packets per second, per source. |
| `packet_burst` | float | `200` | yes | Raised to `packet_rate` if lower. |
| `auth_failures` | int | `5` | yes | Within `auth_window`, then a ban. |
| `auth_window` | duration | `10m` | yes | |
| `ban_duration` | duration | `10m` | yes | Doubles per repeat offence. Must not exceed `ban_max`. |
| `ban_max` | duration | `24h` | yes | |
| `max_tracked` | int | `20000` | yes | The tracker fails open when full. |
| `max_datagram` | int | `0` (off) | yes | UDP only. Not validated. |
| `trust_loopback` | bool | `true` | yes | |
| `allow` | list | — | yes | Prefixes or bare addresses. Also exempts from banning and throttling. |
| `deny` | list | — | yes | Deny wins over allow. |
| `acl.register.{allow,deny}` | list | — | **no** | Validated, never read. |
| `acl.invite.{allow,deny}` | list | — | **no** | Validated, never read. |
| `require_srtp` | bool | `false` | **no** | Validated, never read. |
| `limits.max_concurrent_calls` | int | — | **no** | The whole `limits` block is inert. |
| `limits.max_concurrent_per_account` | int | — | **no** | |
| `limits.max_outbound_per_minute` | float | — | **no** | |
| `limits.blocked_prefixes` | list | — | **no** | Blocks nothing. |
| `limits.outbound_minutes_per_hour` | int | — | **no** | |
| `limits.outbound_minutes_per_month` | int | — | **no** | |

See [The security guard](../operations/security.md), which explains what the
enforced half actually does.

## Durations

Duration values are Go duration strings: `20s`, `1m30s`, `5m`, `1h`. A bare
number is invalid. There is **no day unit**, so ninety days is `2160h`.

## Validation summary

The whole tree is checked at load, and every problem is reported:

- `media`: unsupported codec; only one RTP bound set; `rtp_port_max` ≤
  `rtp_port_min`; `savp_profile` that is not `always` or `mirror`.
- `sip.transports`: unsupported transport; an `srtp` mode that is not `off`,
  `sdes` or `dtls`; a `tls`/`wss` listener or `srtp: dtls` with no certificate in
  `sip.tls`; two listeners binding the same address; a duplicate `id`.
- `sip.tls`: a certificate missing `cert_file` or `key_file`; a `min_version`
  that is not `1.2` or `1.3`.
- `trunks`: missing `name` or `host`; duplicate name; unknown `tenant`;
  `registration.enabled` without `auth`; unknown `transport_id`.
- `outbound_routes`: pattern that does not compile; unknown `trunk`.
- `data_dir`: absent while call logs, recordings or voicemail are enabled. The
  directory itself is never stat'ed — `-validate` has to pass in CI and against a
  read-only mount.
- `recording`: an invalid `mode` or `storage`; a negative `retention` or
  `max_pending`; `storage: s3` with no `storage.s3` block.
- `storage.s3`: missing `bucket`; neither `region` nor `endpoint`; an unknown
  `key_prefix` token, a leading `/` or a `..`; an invalid `sse`, or `aws:kms`
  without `kms_key_id`; one of `access_key_id`/`secret_access_key` without the
  other.
- `voicemail`: negative durations; `min_message` longer than `max_message`; a
  `prompts_dir` that is not a readable directory.
- `smtp`: an invalid `security`; a `from` that is not an address; a `host` with
  no `from`; a `subject` or `body` that is not a valid template.
- `tts`: an unknown `provider`.
- `api` (only when enabled): no tokens; a non-loopback `bind_host` without
  `api.tls`; `api.tls` with no certificate pair; a `bind_port` out of range; a
  token with no name, a duplicate name, both or neither of `token`/`hash`, a
  malformed `hash`, a plaintext token under 32 characters, a shared secret, no
  scopes, an unknown scope, an unknown tenant, or an unparsable `expires`.
- `security`: negative rates, `auth_failures` or `max_tracked`; `ban_duration`
  longer than `ban_max`; a malformed prefix in `allow`, `deny` or any `acl` list;
  negative limits; an empty `blocked_prefixes` entry.
- Across tenants: a domain claimed twice; a DID claimed twice.
- Per tenant: see the [tenant reference](./tenant-config.md).
