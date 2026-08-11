# Contributing

Thanks for helping improve Discord Game Emulator.

## Before opening a pull request

1. Keep changes within cosmetic Rich Presence. Quest/reward automation, client
   injection, credential access, fake ownership metadata, and arbitrary IDs are
   not accepted.
2. Open an issue first for major UX, architecture, or dependency changes.
3. Run `npm run check` and `cargo test --manifest-path src-tauri/Cargo.toml`.
4. Format Rust with `cargo fmt --manifest-path src-tauri/Cargo.toml`.
5. Explain what was tested on a real Windows Discord desktop client.

## Pull request checklist

- [ ] No secrets, tokens, personal data, or generated build outputs are committed.
- [ ] New behavior has automated tests where practical.
- [ ] Windows manual-test results are documented.
- [ ] Privacy, permissions, and network behavior remain accurate in the docs.
- [ ] User-facing limitations are described honestly.
