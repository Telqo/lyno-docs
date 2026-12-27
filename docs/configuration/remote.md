---
id: remote
title: Configuration over HTTP
sidebar_position: 2
description: A node that fetches its documents instead of reading them — the asset root it needs, the cache that keeps it running, and the audio it expects.
---

# Configuration over HTTP

`-config` takes a URL as readily as a path:

```sh
lyno -config https://config.example.com/nodes/pbx1/config \
     -assets /var/lib/lyno/assets
```

The node fetches its documents, keeps the set that validated, and runs it. It is
the same configuration in the same schema — [the same documents](./files-and-paths.md)
in the same kinds — served by something else rather than read from a directory.

What a fetched configuration does **not** have is a directory to write back to.
Most of what follows comes from that one fact.

## What it needs

| | |
| --- | --- |
| `-assets DIR` | Required. The root relative paths resolve against, and where audio is kept. Also read from `$LYNO_ASSET_ROOT`. |
| `$LYNO_CONFIG_TOKEN` | Sent as `Authorization: Bearer`. |
| `https://` | Plain HTTP is refused. |

### The asset root replaces the configuration directory

A configuration on disk resolves every relative path against
[one root](./files-and-paths.md#the-path-rule): the directory `-config` names. A
fetched configuration has no such directory, so `-assets` names one instead —
and it is the same rule, not a second one. `sounds/welcome.wav` in a document
means `<assets>/sounds/welcome.wav`, wherever that document came from.

Starting without it fails immediately, saying exactly that.

### The token is an environment variable, not a setting

The credential authenticates the fetch that would otherwise have carried it, so
a configuration cannot be the place it lives. `$LYNO_CONFIG_TOKEN` is read at
startup and on every poll.

A `401` or `403` names the variable in the error, because the two things that go
wrong are that it is unset and that it belongs to a different node.

### HTTPS is not optional

The documents carry SIP passwords and mailbox PINs, so a plain-HTTP URL is
refused. `LYNO_CONFIG_INSECURE=1` lifts that, and exists for an endpoint on
loopback during development.

## The fetch

A `GET` with `Accept: application/yaml`, and the bearer token when there is one.
Once the node holds an `ETag` the request is conditional on `If-None-Match`; a
`304`, or a `200` carrying the `ETag` it already runs, means nothing changed.
**Send an `ETag`**: without one, a node that polls takes every answer for a
change. See [Applying a change](./reload.md#a-node-that-polls).

One attempt gets **15 seconds**. The body may be **8 MiB** — past that the fetch
fails naming the limit, rather than assembling a truncated document set that
fails somewhere in the middle with a YAML syntax error.

## The cache

The documents that last loaded **and validated** are kept under the asset root:

```
<assets>/.lyno/config.yaml
<assets>/.lyno/config.etag
```

Written with mode `0700`, and only once validation has passed. A node that fell
back to a set it never managed to validate would refuse to start for a reason
that is no longer visible anywhere.

This is what a node restarts on when the endpoint is unreachable: it comes up on
the configuration it was already running, which is the difference between one
service being unreachable and the phones being off. A **first** start has no
cache and nothing to fall back to, so it fails.

:::note[A failed poll is not a fallback]
Falling back to the cache happens on a start, not on a poll. A running node is
already running what the cache holds, so treating a failed poll as a successful
load would report a change that had not happened.
:::

## The audio it expects

A fetched configuration names the files the node should hold, and where to get
them:

```yaml
configVersion: lyno/v1
kind: System
spec:
  assets:
    baseUrl: https://config.example.com/nodes/pbx1/assets/
    items:
      - path: sounds/welcome.wav
        url: welcome.wav
        sha256: 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
```

| Key | Meaning |
| --- | --- |
| `baseUrl` | What a relative item `url` resolves against. |
| `items[].path` | The same relative path the rest of the configuration uses for the file. Resolves against the asset root. |
| `items[].url` | Where to fetch it. Relative to `baseUrl`, or absolute. |
| `items[].sha256` | 64 hex characters. This is what decides whether the file has to be fetched at all. |

A file whose hash on disk already matches is skipped, so a first start downloads
every prompt and a later one usually downloads nothing. One file may be **32
MiB**; the whole manifest gets **five minutes**.

Downloads happen **before** validation, which stats every sound file a document
names: one that had not arrived yet would otherwise be reported as a broken
configuration rather than as the missing download it is.

Writes are confined to the asset root, so an item whose `path` climbs out of it
cannot overwrite anything — the same reason a Call-ID never becomes a filename.
A `path` listed twice is refused, as is a `sha256` that is not 64 hex characters.

## Picking up a change

Set `configPoll` and the node checks for a new configuration on that interval, and
at once on `SIGHUP`. When there is one it waits for the calls to end and restarts
itself. Without `configPoll` nothing is watching, and a change waits for you to
restart. The details are on [Applying a change](./reload.md).

A fetch that fails, or a set that no longer loads or validates, **leaves the
node running exactly what it was running**. The failure is logged and the next
tick tries again. Neither the endpoint being down nor a typo shipped into the
documents can take a phone system off the air.

## What works differently

- **`-configure` cannot save.** The editor refuses a fetched configuration: a
  node holds no copy to write back to, and a local file that looks authoritative
  but is replaced by the next poll would be the worst of both. Edit it where it
  is served from.
- **`-tts` does not fetch.** [Prompt generation](../operations/prompts.md) reads
  the cached copy for its API key and voice. Rendering audio locally is not a
  reason to go and fetch a phone system.
