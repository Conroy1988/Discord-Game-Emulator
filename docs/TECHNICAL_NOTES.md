# Technical notes

## Architecture

The app uses Tauri 2. The React/TypeScript webview handles selection, preview,
favourites, validation feedback, and status. Rust owns every trust boundary:
catalogue acquisition, cache I/O, official-ID validation, and Discord IPC.

```mermaid
flowchart TD
    A["Discord catalogue"] -->|HTTPS GET| B["Rust cache + validator"]
    C["React selector"] -->|selected ID| B
    B -->|canonical ID + fields| D["Discord local IPC"]
    D --> E["Visible Playing activity"]
```

The frontend cannot submit an arbitrary name or icon. Before opening IPC, Rust
looks up the ID in the currently loaded catalogue and uses that record's
canonical fields.

## Catalogue

The current primary source is:

```text
https://discord.com/api/v9/applications/detectable
```

This is an unauthenticated endpoint used by Discord clients, but it is not a
documented stable API contract. The parser deliberately keeps only the minimum
fields needed by this app. Valid records must have a numeric application ID and
a non-empty name. Duplicate IDs are collapsed.

Successful responses are cached for 24 hours. An older cache is used as an
offline fallback and marked stale after seven days. The user can force a refresh.

## Discord IPC

Discord documents local IPC pipes and the `SET_ACTIVITY` command at
<https://docs.discord.com/developers/topics/rpc>. The app uses the
`discord-rich-presence` Rust crate to:

1. locate `discord-ipc-0` through `discord-ipc-9`;
2. send an RPC v1 handshake with the selected application ID;
3. publish a Playing activity for this process ID; and
4. clear the same process activity and close the pipe.

Activity image URLs come from Discord's CDN. Discord's gateway activity schema
documents external media-proxy URLs, although rendering behavior can vary by
client and game configuration.

## Important policy caveat

Discord's RPC documentation describes the handshake ID as *your application's*
client ID. This project intentionally experiments with third-party game IDs from
Discord's detectable catalogue. That identity reuse is not an officially
supported integration path and may conflict with Discord policy. The app makes
this warning visible and does not attempt to evade future enforcement.

## Data and permissions

No authentication token is required. Tauri permissions expose only standard
core window functionality and scope the URL opener to the exact Ko-fi page. The
content security policy limits images to the application bundle, data URLs, and
Discord's CDN.

## Failure modes

- **No IPC pipe:** Discord desktop is closed or installed in an unsupported way.
- **Handshake closes:** Discord no longer permits the selected application ID.
- **Catalogue fails:** endpoint moved, schema changed, TLS/network failure, or
  Discord rate limiting; a valid cache is used when available.
- **Fields missing:** the application's Rich Presence configuration ignores
  details, state, or external images.
- **Activity replaced:** another local application publishes a newer activity.
