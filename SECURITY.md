# Security policy

## Supported versions

Until a stable release exists, only the newest tagged version receives security
fixes.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting feature rather than a public
issue. Include the affected version, reproduction steps, impact, and any
suggested mitigation. Do not include real Discord tokens or other credentials.

## Security boundaries

The application intentionally has a narrow capability set:

- outbound HTTPS to obtain public catalogue data and artwork;
- local Discord IPC for `SET_ACTIVITY`; and
- opening only the fixed Ko-fi URL in the default browser (enforced by the
  Tauri capability scope).

Changes that add credential access, Discord client injection, Quest/reward
automation, arbitrary process simulation, or silent external navigation are out
of scope and should not be merged.

Release installers should be built by GitHub Actions from a tagged commit. Until
code signing is configured, users should verify release checksums and treat
SmartScreen warnings cautiously.
