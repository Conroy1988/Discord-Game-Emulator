import { invoke } from "@tauri-apps/api/core";
import type {
  CatalogStatus,
  GameSummary,
  PresenceRequest,
  PresenceStatus,
} from "./types";

const isTauriRuntime = () => "__TAURI_INTERNALS__" in window;

const demoGames: GameSummary[] = [
  {
    id: "379286085710381999",
    name: "Rocket League",
    aliases: ["Rocket League®"],
    iconUrl: null,
    coverUrl: null,
    executables: [{ os: "win32", name: "rocketleague.exe", isLauncher: false }],
  },
  {
    id: "356875570916753438",
    name: "FINAL FANTASY XIV",
    aliases: ["FFXIV"],
    iconUrl: null,
    coverUrl: null,
    executables: [{ os: "win32", name: "ffxiv_dx11.exe", isLauncher: false }],
  },
  {
    id: "401518684763586570",
    name: "ELDEN RING",
    aliases: ["Elden Ring"],
    iconUrl: null,
    coverUrl: null,
    executables: [{ os: "win32", name: "eldenring.exe", isLauncher: false }],
  },
];

export async function initialiseCatalog(force = false): Promise<CatalogStatus> {
  if (!isTauriRuntime()) {
    return { count: demoGames.length, source: "cache", updatedAt: 0, stale: true };
  }
  return invoke<CatalogStatus>("initialise_catalog", { force });
}

export async function searchGames(query: string, limit = 60): Promise<GameSummary[]> {
  if (!isTauriRuntime()) {
    const normalised = query.trim().toLowerCase();
    return demoGames
      .filter((game) =>
        [game.name, ...game.aliases].some((value) => value.toLowerCase().includes(normalised)),
      )
      .slice(0, limit);
  }
  return invoke<GameSummary[]>("search_games", { query, limit });
}

export async function startPresence(request: PresenceRequest): Promise<PresenceStatus> {
  if (!isTauriRuntime()) {
    throw new Error("Discord IPC is available in the installed desktop application only.");
  }
  return invoke<PresenceStatus>("start_presence", { request });
}

export async function stopPresence(): Promise<PresenceStatus> {
  if (!isTauriRuntime()) {
    return { active: false, gameId: null, gameName: null, startedAt: null };
  }
  return invoke<PresenceStatus>("stop_presence");
}

export async function getPresenceStatus(): Promise<PresenceStatus> {
  if (!isTauriRuntime()) {
    return { active: false, gameId: null, gameName: null, startedAt: null };
  }
  return invoke<PresenceStatus>("get_presence_status");
}
