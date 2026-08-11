<p align="center">
  <img src="docs/assets/readme-hero.webp" width="100%" alt="An original cinematic panorama of pirate, fantasy, racing and science-fiction game worlds converging around a luminous presence signal">
</p>

<h1 align="center">Discord Game Emulator</h1>

<p align="center">
  <strong>Choose the identity. Shape the activity. Go live.</strong><br>
  A polished Windows utility for publishing cosmetic game presence through Discord's local Rich Presence connection.
</p>

<p align="center">
  <a href="https://github.com/Conroy1988/Discord-Game-Emulator/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/Download-v0.1.0_for_Windows-765FFF?style=for-the-badge&logo=windows11&logoColor=white" alt="Download Discord Game Emulator v0.1.0"></a>
  <a href="https://ko-fi.com/D4P124RWI9"><img src="https://img.shields.io/badge/Support_on_Ko--fi-72A4F2?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Support the project on Ko-fi"></a>
</p>

<p align="center">
  <a href="https://github.com/Conroy1988/Discord-Game-Emulator/actions/workflows/ci.yml"><img src="https://github.com/Conroy1988/Discord-Game-Emulator/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/Conroy1988/Discord-Game-Emulator/releases"><img src="https://img.shields.io/github/v/release/Conroy1988/Discord-Game-Emulator?include_prereleases&sort=semver&style=flat-square&color=765FFF" alt="Latest release"></a>
  <a href="https://github.com/Conroy1988/Discord-Game-Emulator/releases"><img src="https://img.shields.io/github/downloads/Conroy1988/Discord-Game-Emulator/total?style=flat-square&color=4DA7D7" alt="Total downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Conroy1988/Discord-Game-Emulator?style=flat-square&color=52E0A2" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/platform-Windows_10%2F11-1F6FEB?style=flat-square&logo=windows11" alt="Windows 10 and 11">
</p>

> [!CAUTION]
> **Experimental and unofficial.** This project is not affiliated with Discord
> or any represented game publisher. It connects using third-party game
> application IDs from Discord's detectable catalogue. Discord may restrict the
> technique at any time, and using it may conflict with platform or publisher
> rules. It creates cosmetic presence only and does not complete Quests, earn
> Orbs, verify ownership, or prove that a game is running.

## Your game presence, your choice

Discord Game Emulator turns a normally technical Rich Presence experiment into
a focused desktop experience: search the catalogue, choose a recognised game,
add optional activity text, and publish it with one click.

| Discover | Configure | Emulate |
|:--|:--|:--|
| Search official names and aliases from Discord's detectable-game catalogue. | Add optional details, state and an elapsed-session timer with a live preview. | Send the canonical application identity through local Discord IPC, then stop it instantly. |

<table>
  <tr>
    <td width="47%" align="center">
      <img src="docs/assets/app-preview.png" width="420" alt="Discord Game Emulator presence editor showing an official game identity, optional details, state and elapsed timer">
      <br>
      <sub>Live presence editor — catalogue artwork and game names remain the property of their respective owners.</sub>
    </td>
    <td width="53%" valign="top">
      <h3>Built for clarity</h3>
      <p><strong>Official-ID indicator</strong><br>Always see the exact application identity being used.</p>
      <p><strong>Discord-style preview</strong><br>Review the game, artwork, details, state and timer before publishing.</p>
      <p><strong>Backend trust boundary</strong><br>The Rust backend ignores supplied names and artwork, then resolves the canonical catalogue record itself.</p>
      <p><strong>One-click cleanup</strong><br>Stop Emulating clears the activity and closes the local IPC session.</p>
      <p><strong>Private by design</strong><br>No account system, analytics, advertising identifiers or Discord tokens.</p>
    </td>
  </tr>
</table>

## What makes it different

| Capability | Implementation |
|:--|:--|
| **Recognised game identities** | Downloads and locally caches Discord's detectable-application catalogue. |
| **Canonical validation** | Only IDs contained in the active catalogue snapshot are accepted. There is no arbitrary-ID field. |
| **Local presence transport** | Uses Discord's operating-system IPC pipe and the `SET_ACTIVITY` command. |
| **Activity customisation** | Optional details, state, artwork and elapsed time with Discord-compatible limits. |
| **Fast repeat selection** | Search ranking, aliases and locally stored favourites. |
| **Resilient catalogue** | Refreshes after 24 hours and can fall back to a previously cached snapshot. |
| **Narrow permissions** | External navigation is restricted to the project's exact Ko-fi page. |
| **No account access** | No Discord login, token, messages, friends, servers or credentials are read. |

## How it works

```mermaid
flowchart LR
    A["Detectable-game catalogue"] --> B["Rust cache + validator"]
    B --> C["React game selector"]
    C -->|"selected ID + activity text"| B
    B --> D["Discord local IPC"]
    D --> E["Visible Playing activity"]
```

1. The Rust backend requests Discord's unauthenticated detectable-application
   dataset and stores a minimal filtered cache.
2. The React interface searches that cache and sends only the selected ID plus
   optional activity fields back to Rust.
3. Rust resolves the game again, opens a Discord IPC pipe and handshakes with
   the selected application ID.
4. A Rich Presence payload publishes the activity for this process. Stopping
   or closing the utility clears it and closes the pipe.

The signed-in Discord desktop client remains the only account-facing component.

## Download for Windows

### Recommended installer

**[Download `Discord.Game.Emulator_0.1.0_x64-setup.exe`](https://github.com/Conroy1988/Discord-Game-Emulator/releases/download/v0.1.0/Discord.Game.Emulator_0.1.0_x64-setup.exe)**

An MSI and SHA-256 checksum file are available on the
**[v0.1.0 release page](https://github.com/Conroy1988/Discord-Game-Emulator/releases/tag/v0.1.0)**.

> [!NOTE]
> The experimental installers are currently unsigned. Windows SmartScreen may
> show an **Unknown publisher** warning. Verify the published SHA-256 checksum
> before running an unsigned build.

### Requirements

- Windows 10 or Windows 11, 64-bit.
- The standard Discord desktop application, open and signed in.
- Internet access for the first catalogue download.
- Discord **Activity Privacy** enabled if other users should see the presence.

### First run

1. Install and open Discord Game Emulator.
2. Refresh the catalogue, then search for a game.
3. Select the game and optionally enter details or state text.
4. Click **Emulate to Discord**.
5. Click **Stop Emulating** when finished.

## Deliberately out of scope

This project does **not**:

- automate or complete Discord Quests, Orbs, rewards or achievements;
- claim that a game is owned, licensed, installed or launched;
- create fake Steam manifests, executables or game processes;
- inject into, patch, scrape or modify the Discord client;
- read Discord tokens, messages, friends, servers or credentials;
- accept arbitrary custom application IDs.

## Built with

<p>
  <img src="https://img.shields.io/badge/Tauri_2-FFC131?style=for-the-badge&logo=tauri&logoColor=10131A" alt="Tauri 2">
  <img src="https://img.shields.io/badge/Rust-10131A?style=for-the-badge&logo=rust&logoColor=white" alt="Rust">
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite 8">
</p>

## Develop locally

Install Node.js 20+, Rust stable, and the platform dependencies listed in the
[Tauri prerequisites guide](https://v2.tauri.app/start/prerequisites/).

```powershell
git clone https://github.com/Conroy1988/Discord-Game-Emulator.git
cd Discord-Game-Emulator
npm install
npm run check
npm run tauri dev
```

Build Windows installers:

```powershell
npm run tauri build
```

The React interface can be previewed without Tauri using `npm run dev`. That
preview uses demo catalogue records and cannot reach Discord IPC.

## Quality gates

Every change to `main` runs:

- TypeScript validation, Vitest and a production Vite build;
- Rust formatting and Clippy with warnings denied;
- Rust catalogue, search and request-boundary tests; and
- a native Windows Tauri build.

See the [technical notes](docs/TECHNICAL_NOTES.md) and
[Windows release test plan](docs/TEST_PLAN.md) for deeper implementation and
verification details.

## Known limitations

- Discord's detectable-game endpoint is not a documented stable public API.
- Catalogue entries can disappear or change without notice.
- Some game configurations ignore custom text or external artwork.
- Discord or a genuine game can replace the activity while this utility runs.
- Cosmetic presence does not count as genuine gameplay or Quest progress.
- Automated checks cannot prove that every Discord version will render every
  application identity.

## Privacy, security and contributing

- Read the project's [privacy statement](PRIVACY.md).
- Review the [security policy and capability boundaries](SECURITY.md).
- Follow the [contribution guide](CONTRIBUTING.md) before opening a pull request.
- Never include tokens, credentials or private Discord data in an issue.

## Support the project

If Discord Game Emulator made you smile, helped with a presence experiment or
saved you time, you can support continued development here:

<p align="center">
  <a href="https://ko-fi.com/D4P124RWI9"><img src="https://img.shields.io/badge/Support_me_on_Ko--fi-72A4F2?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Support me on Ko-fi"></a>
</p>

## Licence and trademarks

The source is released under the [MIT Licence](LICENSE). Discord and all game
names, artwork and related marks are the property of their respective owners.
Catalogue availability does not imply sponsorship, affiliation or endorsement.

The panoramic hero artwork in this repository was created specifically for
Discord Game Emulator and does not depict any existing game franchise.
