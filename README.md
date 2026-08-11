# Discord Game Emulator

An experimental Windows desktop utility for choosing an entry from Discord's
detectable-game catalogue and publishing a cosmetic **Playing** presence through
Discord's local Rich Presence IPC.

> [!CAUTION]
> This project is unofficial and not affiliated with Discord. It deliberately
> connects with application IDs belonging to other games. That may conflict with
> Discord's terms, developer rules, or the represented game's expectations, and
> Discord can block the technique at any time. Use it only if you accept the
> possibility of breakage or account action.

<p>
  <a href="https://ko-fi.com/D4P124RWI9">
    <img src="https://storage.ko-fi.com/cdn/kofi2.png?v=3" height="36" alt="Support this project on Ko-fi">
  </a>
</p>

## What the first release does

- Downloads Discord's detectable-game catalogue and caches it locally.
- Searches official names and aliases, with favourites for quick access.
- Validates the selected application ID against that downloaded catalogue.
- Sends optional details, state, artwork, and an elapsed timer via local IPC.
- Clears the presence with one click or automatically when the process exits.
- Opens the project's Ko-fi page from a prominent in-app button.

## Explicit non-goals

This is a cosmetic presence experiment. It does **not**:

- automate Discord Quests, Orbs, rewards, or achievements;
- claim that a game is owned, licensed, installed, or launched;
- create fake Steam manifests or game processes;
- inject into, patch, scrape, or modify the Discord client;
- read account tokens, messages, friends, servers, or credentials;
- provide arbitrary custom application IDs.

## How it works

1. The Rust backend fetches Discord's unauthenticated detectable-application
   dataset and caches a filtered copy in the operating-system app cache.
2. The UI searches the local copy. The backend will only accept an ID found in
   the loaded snapshot; it ignores client-supplied names and artwork.
3. When **Emulate to Discord** is clicked, the app opens one of Discord's local
   IPC pipes and handshakes using the chosen game's application ID.
4. A `SET_ACTIVITY` payload publishes a Playing activity. **Stop Emulating**
   sends an empty activity and closes the IPC session.

No Discord login or bot token is used. The signed-in Discord desktop client is
the only account-facing component.

## Requirements

- Windows 10 or Windows 11 (64-bit)
- The standard Discord desktop client, open and signed in
- Internet access for the initial catalogue download
- Discord's **Activity Privacy** setting enabled if friends should see it

## Install

Download the latest `.exe` (NSIS) or `.msi` installer from the repository's
Releases page. Early builds may be unsigned, so Windows can show a SmartScreen
warning. Verify the release checksum before running an unsigned build.

## Develop locally

Prerequisites: Node.js 20+, Rust stable, and the platform dependencies listed in
the [Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/).

```powershell
npm install
npm run check
npm run tauri dev
```

Build Windows installers:

```powershell
npm run tauri build
```

The React/Vite interface can be previewed without Tauri using `npm run dev`.
That preview uses three demo catalogue records and cannot reach Discord IPC.

## Known limitations

- Discord's detectable-game endpoint is not a documented, stable public API.
- A catalogue ID can disappear or change without notice.
- Individual applications can have Rich Presence configurations that reject or
  ignore some custom fields or artwork.
- Discord or a real game can overwrite the activity while this app is running.
- The core behavior must be re-tested against real Discord Windows releases;
  automated tests cannot prove that Discord will render every identity.

See [technical notes](docs/TECHNICAL_NOTES.md) and the
[Windows test plan](docs/TEST_PLAN.md) for implementation and verification
details.

## Privacy and security

The project has no analytics and stores no account data. Read
[PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md). Please do not include
tokens, credentials, or private Discord data in bug reports.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), open an issue for significant design
changes, and keep all work within the cosmetic-presence scope above.

## License and trademarks

Code is available under the [MIT License](LICENSE). “Discord” and game names are
trademarks of their respective owners. Their presence in the catalogue does not
imply sponsorship, affiliation, or endorsement.
