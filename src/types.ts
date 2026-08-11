export interface GameExecutable {
  os: string;
  name: string;
  isLauncher: boolean;
}

export interface GameSummary {
  id: string;
  name: string;
  aliases: string[];
  iconUrl: string | null;
  coverUrl: string | null;
  executables: GameExecutable[];
}

export interface CatalogStatus {
  count: number;
  source: "discord" | "cache";
  updatedAt: number;
  stale: boolean;
}

export interface PresenceRequest {
  gameId: string;
  details: string | null;
  state: string | null;
  useTimer: boolean;
}

export interface PresenceStatus {
  active: boolean;
  gameId: string | null;
  gameName: string | null;
  startedAt: number | null;
}

export type ToastKind = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  kind: ToastKind;
  text: string;
}
