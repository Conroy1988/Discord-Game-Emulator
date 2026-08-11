import {
  AlertTriangle,
  Check,
  ChevronRight,
  Clock3,
  Coffee,
  Database,
  Gamepad2,
  LoaderCircle,
  Radio,
  RefreshCw,
  Search,
  Square,
  Star,
  TimerReset,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getPresenceStatus,
  initialiseCatalog,
  searchGames,
  startPresence,
  stopPresence,
} from "./api";
import type {
  CatalogStatus,
  GameSummary,
  PresenceStatus,
  ToastMessage,
} from "./types";
import {
  formatCatalogAge,
  formatElapsed,
  gameInitials,
  MAX_ACTIVITY_FIELD_LENGTH,
  validateActivityField,
} from "./utils";

const EMPTY_PRESENCE: PresenceStatus = {
  active: false,
  gameId: null,
  gameName: null,
  startedAt: null,
};

const KOFI_URL = "https://ko-fi.com/D4P124RWI9";

async function openSupportPage() {
  if ("__TAURI_INTERNALS__" in window) {
    await openUrl(KOFI_URL);
    return;
  }
  window.open(KOFI_URL, "_blank", "noopener,noreferrer");
}

function loadFavouriteIds(): string[] {
  try {
    const stored = localStorage.getItem("dge-favourites");
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

function App() {
  const [query, setQuery] = useState("");
  const [games, setGames] = useState<GameSummary[]>([]);
  const [selected, setSelected] = useState<GameSummary | null>(null);
  const [catalog, setCatalog] = useState<CatalogStatus | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [presence, setPresence] = useState<PresenceStatus>(EMPTY_PRESENCE);
  const [details, setDetails] = useState("");
  const [state, setState] = useState("");
  const [useTimer, setUseTimer] = useState(true);
  const [working, setWorking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [favourites, setFavourites] = useState<string[]>(loadFavouriteIds);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastId = useRef(0);

  const pushToast = useCallback((kind: ToastMessage["kind"], text: string) => {
    const id = ++toastId.current;
    setToasts((current) => [...current, { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4500);
  }, []);

  const runSearch = useCallback(async (value: string) => {
    setSearching(true);
    try {
      const nextGames = await searchGames(value, 80);
      setGames(nextGames);
      setSelected((current) =>
        current && nextGames.some((game) => game.id === current.id)
          ? current
          : nextGames[0] ?? null,
      );
    } catch (error) {
      setCatalogError(String(error));
    } finally {
      setSearching(false);
    }
  }, []);

  const loadCatalog = useCallback(
    async (force: boolean) => {
      setCatalogLoading(true);
      setCatalogError(null);
      try {
        const status = await initialiseCatalog(force);
        setCatalog(status);
        await runSearch(query);
        if (force) pushToast("success", `Catalogue refreshed: ${status.count.toLocaleString()} games.`);
      } catch (error) {
        const message = String(error);
        setCatalogError(message);
        pushToast("error", message);
      } finally {
        setCatalogLoading(false);
      }
    },
    [pushToast, query, runSearch],
  );

  useEffect(() => {
    void loadCatalog(false);
    void getPresenceStatus().then(setPresence).catch(() => undefined);
    // Initialisation runs once; search updates are handled by the debounced effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!catalog) return;
    const timer = window.setTimeout(() => void runSearch(query), 180);
    return () => window.clearTimeout(timer);
  }, [catalog, query, runSearch]);

  useEffect(() => {
    if (!presence.active || !presence.startedAt) {
      setElapsed(0);
      return;
    }

    const update = () => setElapsed(Math.max(0, Math.floor(Date.now() / 1000 - presence.startedAt!)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [presence.active, presence.startedAt]);

  useEffect(() => {
    localStorage.setItem("dge-favourites", JSON.stringify(favourites));
  }, [favourites]);

  const detailsError = validateActivityField(details);
  const stateError = validateActivityField(state);
  const selectedIsLive = Boolean(presence.active && selected && presence.gameId === selected.id);

  const orderedGames = useMemo(() => {
    return [...games].sort((left, right) => {
      const leftFavourite = favourites.includes(left.id) ? 0 : 1;
      const rightFavourite = favourites.includes(right.id) ? 0 : 1;
      return leftFavourite - rightFavourite;
    });
  }, [favourites, games]);

  const toggleFavourite = (gameId: string) => {
    setFavourites((current) =>
      current.includes(gameId) ? current.filter((id) => id !== gameId) : [...current, gameId],
    );
  };

  const handleStart = async () => {
    if (!selected || detailsError || stateError) return;
    setWorking(true);
    try {
      const status = await startPresence({
        gameId: selected.id,
        details: details.trim() || null,
        state: state.trim() || null,
        useTimer,
      });
      setPresence(status);
      pushToast("success", `${selected.name} is now live on Discord.`);
    } catch (error) {
      pushToast("error", String(error).replace(/^Error:\s*/, ""));
    } finally {
      setWorking(false);
    }
  };

  const handleStop = async () => {
    setWorking(true);
    try {
      setPresence(await stopPresence());
      pushToast("info", "Discord presence cleared.");
    } catch (error) {
      pushToast("error", String(error).replace(/^Error:\s*/, ""));
    } finally {
      setWorking(false);
    }
  };

  const imageUrl = selected?.iconUrl ?? selected?.coverUrl;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <Gamepad2 size={23} strokeWidth={2.2} />
          </div>
          <div>
            <p className="eyebrow">OFFICIAL-ID PRESENCE LAB</p>
            <h1>Discord Game Emulator</h1>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            className="kofi-button"
            type="button"
            title="Support this project on Ko-fi"
            onClick={() =>
              void openSupportPage().catch(() =>
                pushToast("error", "Could not open the Ko-fi page in your browser."),
              )
            }
          >
            <Coffee size={15} />
            <span>Support on Ko-fi</span>
          </button>
          <div className={`connection-pill ${presence.active ? "is-live" : ""}`}>
            {presence.active ? <Radio size={14} /> : <WifiOff size={14} />}
            <span>{presence.active ? `LIVE · ${presence.gameName}` : "NOT EMULATING"}</span>
          </div>
        </div>
      </header>

      <main className="workspace">
        <section className="catalogue-panel panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">01 · SELECT IDENTITY</p>
              <h2>Choose an official game</h2>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Refresh Discord game catalogue"
              title="Refresh Discord game catalogue"
              disabled={catalogLoading}
              onClick={() => void loadCatalog(true)}
            >
              <RefreshCw size={17} className={catalogLoading ? "spin" : ""} />
            </button>
          </div>

          <div className="search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search official game names and aliases…"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={16} />
              </button>
            )}
            {searching && <LoaderCircle className="spin search-loader" size={17} />}
          </div>

          <div className="catalogue-meta">
            <span>
              <Database size={13} />
              {catalog ? `${catalog.count.toLocaleString()} detectable games` : "Connecting to catalogue"}
            </span>
            <span className={catalog?.stale ? "warning-text" : ""}>
              {catalog?.source === "discord" ? <Wifi size={13} /> : <Clock3 size={13} />}
              {catalog ? `${catalog.source} · ${formatCatalogAge(catalog.updatedAt)}` : "please wait"}
            </span>
          </div>

          {catalogError ? (
            <div className="empty-state error-state">
              <AlertTriangle size={26} />
              <strong>Catalogue unavailable</strong>
              <span>{catalogError}</span>
              <button type="button" onClick={() => void loadCatalog(true)}>
                Try again
              </button>
            </div>
          ) : catalogLoading && games.length === 0 ? (
            <div className="empty-state">
              <LoaderCircle className="spin" size={28} />
              <strong>Syncing official IDs</strong>
              <span>The first catalogue download can take a few seconds.</span>
            </div>
          ) : orderedGames.length === 0 ? (
            <div className="empty-state">
              <Search size={27} />
              <strong>No matching identity</strong>
              <span>Try the full title or another known alias.</span>
            </div>
          ) : (
            <div className="game-list" role="listbox" aria-label="Official games">
              {orderedGames.map((game) => {
                const isSelected = selected?.id === game.id;
                const isFavourite = favourites.includes(game.id);
                return (
                  <div
                    key={game.id}
                    className={`game-row ${isSelected ? "is-selected" : ""}`}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => setSelected(game)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") setSelected(game);
                    }}
                  >
                    <div className="game-avatar">
                      {game.iconUrl ? (
                        <img src={game.iconUrl} alt="" loading="lazy" />
                      ) : (
                        <span>{gameInitials(game.name)}</span>
                      )}
                    </div>
                    <div className="game-copy">
                      <strong>{game.name}</strong>
                      <span>ID {game.id}</span>
                    </div>
                    <button
                      className={`favourite-button ${isFavourite ? "is-favourite" : ""}`}
                      type="button"
                      title={isFavourite ? "Remove favourite" : "Add favourite"}
                      aria-label={isFavourite ? "Remove favourite" : "Add favourite"}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleFavourite(game.id);
                      }}
                    >
                      <Star size={15} fill={isFavourite ? "currentColor" : "none"} />
                    </button>
                    <ChevronRight className="row-chevron" size={16} />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="control-panel panel">
          <div className="panel-heading compact">
            <div>
              <p className="section-kicker">02 · CONFIGURE</p>
              <h2>Presence payload</h2>
            </div>
            <span className="mode-badge"><Check size={12} /> OFFICIAL ID</span>
          </div>

          <div className={`discord-preview ${selectedIsLive ? "is-live" : ""}`}>
            <div className="preview-label">PLAYING A GAME</div>
            <div className="preview-body">
              <div className="preview-art">
                {imageUrl ? (
                  <img src={imageUrl} alt="" />
                ) : (
                  <span>{selected ? gameInitials(selected.name) : "?"}</span>
                )}
                {selectedIsLive && <div className="live-dot" title="Live on Discord" />}
              </div>
              <div className="preview-copy">
                <strong>{selected?.name ?? "Select a game"}</strong>
                <span>{details.trim() || "Official game identity"}</span>
                <span>{state.trim() || "Ready to emulate"}</span>
                {useTimer && (
                  <span className="preview-time">
                    <TimerReset size={12} /> {presence.active ? formatElapsed(elapsed) : "00:00:00"} elapsed
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="field-stack">
            <label>
              <span>Details <em>optional</em></span>
              <div className={`text-field ${detailsError ? "has-error" : ""}`}>
                <input
                  value={details}
                  maxLength={MAX_ACTIVITY_FIELD_LENGTH}
                  placeholder="e.g. Exploring the open world"
                  onChange={(event) => setDetails(event.target.value)}
                />
                <small>{details.length}/{MAX_ACTIVITY_FIELD_LENGTH}</small>
              </div>
              {detailsError && <small className="field-error">{detailsError}</small>}
            </label>

            <label>
              <span>State <em>optional</em></span>
              <div className={`text-field ${stateError ? "has-error" : ""}`}>
                <input
                  value={state}
                  maxLength={MAX_ACTIVITY_FIELD_LENGTH}
                  placeholder="e.g. In Main Menu"
                  onChange={(event) => setState(event.target.value)}
                />
                <small>{state.length}/{MAX_ACTIVITY_FIELD_LENGTH}</small>
              </div>
              {stateError && <small className="field-error">{stateError}</small>}
            </label>

            <button
              className={`toggle-row ${useTimer ? "is-enabled" : ""}`}
              type="button"
              role="switch"
              aria-checked={useTimer}
              onClick={() => setUseTimer((value) => !value)}
            >
              <span>
                <TimerReset size={17} />
                <span>
                  <strong>Elapsed session timer</strong>
                  <small>Starts from the moment presence goes live</small>
                </span>
              </span>
              <i><b /></i>
            </button>
          </div>

          <div className="identity-readout">
            <span>Selected application identity</span>
            <strong>{selected?.id ?? "No official ID selected"}</strong>
            <small>
              {selected?.executables.filter((executable) => executable.os === "win32").length ?? 0} recognised Windows executable signature(s)
            </small>
          </div>

          <div className="action-stack">
            {presence.active ? (
              <button className="stop-button" type="button" disabled={working} onClick={() => void handleStop()}>
                {working ? <LoaderCircle className="spin" size={18} /> : <Square size={16} fill="currentColor" />}
                STOP EMULATING
              </button>
            ) : (
              <button
                className="start-button"
                type="button"
                disabled={!selected || working || Boolean(detailsError) || Boolean(stateError)}
                onClick={() => void handleStart()}
              >
                {working ? <LoaderCircle className="spin" size={19} /> : <Radio size={19} />}
                EMULATE TO DISCORD
              </button>
            )}

            <p className="scope-note">
              <AlertTriangle size={13} /> Experimental and unofficial. Cosmetic presence only; this build does not automate Quests or modify Discord.
            </p>
          </div>
        </section>
      </main>

      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.kind}`}>
            {toast.kind === "success" ? <Check size={16} /> : <AlertTriangle size={16} />}
            <span>{toast.text}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
