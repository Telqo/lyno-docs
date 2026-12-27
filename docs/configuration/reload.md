---
id: reload
title: Applying a change
sidebar_position: 3
description: What picks up a changed configuration — a restart, SIGHUP for API tokens, and configPoll for a node configured over HTTP.
---

# Applying a change

The configuration is read **once, at startup**, and everything is built from it.
There is no hot reload: a change takes effect when the process is replaced. What
replaces it depends on where the configuration comes from.

| Configuration | A change is applied by |
| --- | --- |
| Read from disk | You, by restarting the PBX. |
| [Fetched over HTTP](./remote.md), with `configPoll` | The node, which restarts itself once the calls have ended. |
| Fetched over HTTP, without `configPoll` | You, by restarting the PBX. |

There is one exception, for [API tokens](#sighup-reloads-api-tokens).

## A configuration on disk

Validate, then restart:

```sh
lyno -config /etc/lyno/configs/lyno.yaml -validate && systemctl restart lyno
```

A restart gives active calls **ten seconds** to end and then drops them, so pick
the moment. Phones and trunks register again by themselves.

`configPoll` does nothing here. The PBX logs a warning at startup when it is set
on a configuration that was read from disk.

## `SIGHUP` reloads API tokens

With the [management API](../operations/api.md) enabled, `SIGHUP` re-reads the
configuration and swaps in its API tokens, **and nothing else**. Rotating a
credential must not cost an outage, because a rotation that does is one nobody
performs.

```sh
kill -HUP $(pidof lyno)
```

A configuration that no longer loads, or a token set that is refused, leaves the
running tokens alone and logs an error. On a node that polls, `SIGHUP` checks for
a new configuration immediately instead, and a token change arrives with the
restart that carries the rest.

:::caution[It does not work for a fetched configuration that is not polled]
The token reload does not pass `-assets` on, so on a node that fetches its
configuration without `configPoll`, or with `-no-restart`, it fails with an
error naming `-assets` and keeps the running tokens. Restart that node instead.
:::

## A node that polls

```yaml
configVersion: lyno/v1
kind: System
spec:
  configPoll: 60s
```

The floor is **10 seconds**. On every tick the node:

1. fetches the documents, conditionally on the `ETag` of the set it runs;
2. loads and validates the new set in full;
3. waits for the calls in progress to end, up to **five minutes**, after which
   the change wins;
4. replaces its own process, with the same arguments and environment.

The listeners are closed for about a second. A fetch that fails, or a set that
does not load or validate, **changes nothing**: it is logged and the next tick
tries again.

:::caution[The server has to send an `ETag`]
The `ETag` is how a node recognises the set it is already running. Without one
every answer counts as a change, and the node restarts on every tick.
:::

Start with `-no-restart` to keep a node from replacing itself. Changes are then
not applied until you restart it.
