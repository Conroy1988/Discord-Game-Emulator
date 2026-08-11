# Windows release test plan

Automated tests cover catalogue mapping/search, input validation, utility
formatting, TypeScript compilation, and frontend bundling. They cannot prove how
a live Discord client renders third-party application identities.

Run this checklist on a clean Windows 10 or 11 virtual machine before every
release.

## Installation

- [ ] NSIS `.exe` installs and launches for a standard user.
- [ ] MSI installs and launches for a standard user.
- [ ] App name, icon, publisher status, and version are correct.
- [ ] Uninstall removes program files without touching Discord.

## Catalogue

- [ ] First launch downloads a non-empty catalogue.
- [ ] Name and alias search return expected official games.
- [ ] App IDs are numeric and artwork loads over HTTPS.
- [ ] Refresh replaces the snapshot without freezing the UI.
- [ ] With network disabled, a prior cache loads and is labelled `cache`.
- [ ] A missing network and missing cache produce a useful retry message.

## Presence

Test with stable Discord desktop open and signed in.

- [ ] Starting a known game displays `Playing <official game name>` on the same
      account when viewed from a second account/device.
- [ ] The ID shown in the UI matches the selected catalogue record.
- [ ] Details and state render when supported by that game identity.
- [ ] The elapsed timer starts near zero and advances normally.
- [ ] Artwork renders when supported; failure does not break the base activity.
- [ ] Stop clears the activity promptly.
- [ ] Closing or terminating the utility clears the activity.
- [ ] Starting while Discord is closed produces a useful error.
- [ ] A real game or another Rich Presence client replacing the activity does not
      crash this app.

Repeat presence tests with at least five unrelated game IDs. Record IDs, Discord
version, OS build, exact results, and screenshots in the release issue.

## Scope and privacy

- [ ] No Discord token, login prompt, game ownership, process launch, Quest, or
      reward behavior occurs.
- [ ] Ko-fi opens exactly `https://ko-fi.com/D4P124RWI9` in the default browser
      and never navigates silently.
- [ ] Network inspection shows only documented catalogue/CDN requests plus
      user-initiated Ko-fi navigation.

## Release evidence

- [ ] CI is green for the tagged commit.
- [ ] Installer SHA-256 checksums are attached to the GitHub release.
- [ ] Known client-specific failures are listed in release notes.
- [ ] The release remains labelled experimental and unofficial.
