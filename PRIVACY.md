# Privacy

Discord Game Emulator is designed to operate without an account system,
analytics, advertising identifiers, or telemetry.

## Network activity

The app makes these user-visible network requests:

- a GET request to Discord's detectable-application catalogue when the local
  cache needs refreshing or the user presses Refresh;
- image requests to Discord's CDN for game artwork shown in the interface and
  supplied as optional Rich Presence artwork;
- navigation to `https://ko-fi.com/D4P124RWI9` only after the user clicks the
  **Support on Ko-fi** button.

Discord's services and Ko-fi receive the ordinary connection information that a
web request discloses, such as IP address and user agent, under their own privacy
policies.

## Local data

The app stores:

- a cached copy of the detectable-game catalogue in the operating-system app
  cache; and
- favourite game IDs in the desktop webview's local storage.

It does not read or store Discord tokens, messages, friends, servers,
credentials, game ownership, or browsing history.

## Discord IPC

Presence is sent to the already-running Discord desktop client through a local
operating-system IPC pipe. No Discord login credentials pass through this app.

Delete the app's cache/local-storage directory or uninstall the app to remove
its locally stored data.
