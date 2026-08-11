use crate::models::{CatalogSnapshot, CatalogStatus, DetectableApplication, GameSummary};
use reqwest::Client;
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    sync::RwLock,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::{AppHandle, Manager, State};

const CATALOG_ENDPOINTS: [&str; 2] = [
    "https://discord.com/api/v9/applications/detectable",
    "https://discord.com/api/v9/games/detectable",
];
const CACHE_FILE_NAME: &str = "detectable-games-v1.json";
const REFRESH_AFTER_SECONDS: i64 = 24 * 60 * 60;
const STALE_AFTER_SECONDS: i64 = 7 * 24 * 60 * 60;

#[derive(Default)]
pub struct CatalogStore {
    snapshot: RwLock<Option<CatalogSnapshot>>,
}

impl CatalogStore {
    pub fn find(&self, id: &str) -> Result<Option<GameSummary>, String> {
        let snapshot = self
            .snapshot
            .read()
            .map_err(|_| "The catalogue lock was poisoned.".to_owned())?;
        Ok(snapshot
            .as_ref()
            .and_then(|catalog| catalog.games.iter().find(|game| game.id == id).cloned()))
    }

    fn status(&self, source: &'static str) -> Result<Option<CatalogStatus>, String> {
        let snapshot = self
            .snapshot
            .read()
            .map_err(|_| "The catalogue lock was poisoned.".to_owned())?;
        Ok(snapshot.as_ref().map(|catalog| status_for(catalog, source)))
    }

    fn replace(&self, snapshot: CatalogSnapshot) -> Result<(), String> {
        *self
            .snapshot
            .write()
            .map_err(|_| "The catalogue lock was poisoned.".to_owned())? = Some(snapshot);
        Ok(())
    }
}

#[tauri::command]
pub async fn initialise_catalog(
    app: AppHandle,
    store: State<'_, CatalogStore>,
    force: bool,
) -> Result<CatalogStatus, String> {
    if !force {
        if let Some(status) = store.status("cache")? {
            return Ok(status);
        }
    }

    let cache_path = cache_path(&app)?;
    let cached = read_cache(&cache_path);

    if !force {
        if let Some(snapshot) = cached.as_ref() {
            if age_seconds(snapshot.updated_at) <= REFRESH_AFTER_SECONDS {
                store.replace(snapshot.clone())?;
                return Ok(status_for(snapshot, "cache"));
            }
        }
    }

    match download_catalog().await {
        Ok(snapshot) => {
            if let Some(parent) = cache_path.parent() {
                let _ = fs::create_dir_all(parent);
            }
            if let Ok(serialised) = serde_json::to_vec(&snapshot) {
                let _ = fs::write(&cache_path, serialised);
            }
            let status = status_for(&snapshot, "discord");
            store.replace(snapshot)?;
            Ok(status)
        }
        Err(download_error) => {
            if let Some(snapshot) = cached {
                let status = status_for(&snapshot, "cache");
                store.replace(snapshot)?;
                Ok(status)
            } else {
                Err(format!(
                    "Could not download Discord's detectable-game catalogue. {download_error}"
                ))
            }
        }
    }
}

#[tauri::command]
pub fn search_games(
    store: State<'_, CatalogStore>,
    query: String,
    limit: usize,
) -> Result<Vec<GameSummary>, String> {
    let snapshot = store
        .snapshot
        .read()
        .map_err(|_| "The catalogue lock was poisoned.".to_owned())?;
    let catalog = snapshot
        .as_ref()
        .ok_or_else(|| "The official game catalogue has not been initialised yet.".to_owned())?;

    Ok(search_catalog(&catalog.games, &query, limit.clamp(1, 250)))
}

fn search_catalog(games: &[GameSummary], query: &str, limit: usize) -> Vec<GameSummary> {
    let needle = query.trim().to_lowercase();
    let mut ranked = games
        .iter()
        .filter_map(|game| rank_game(game, &needle).map(|rank| (rank, game)))
        .collect::<Vec<_>>();

    ranked.sort_by(|(left_rank, left), (right_rank, right)| {
        left_rank
            .cmp(right_rank)
            .then_with(|| left.name.to_lowercase().cmp(&right.name.to_lowercase()))
            .then_with(|| left.id.cmp(&right.id))
    });

    ranked
        .into_iter()
        .take(limit)
        .map(|(_, game)| game.clone())
        .collect()
}

fn rank_game(game: &GameSummary, needle: &str) -> Option<u8> {
    if needle.is_empty() {
        return Some(0);
    }

    let name = game.name.to_lowercase();
    let aliases = game
        .aliases
        .iter()
        .map(|alias| alias.to_lowercase())
        .collect::<Vec<_>>();

    if name == needle {
        Some(0)
    } else if aliases.iter().any(|alias| alias == needle) {
        Some(1)
    } else if name.starts_with(needle) {
        Some(2)
    } else if aliases.iter().any(|alias| alias.starts_with(needle)) {
        Some(3)
    } else if name.contains(needle) {
        Some(4)
    } else if aliases.iter().any(|alias| alias.contains(needle)) {
        Some(5)
    } else {
        None
    }
}

async fn download_catalog() -> Result<CatalogSnapshot, String> {
    let client = Client::builder()
        .timeout(Duration::from_secs(25))
        .user_agent(
            "Discord-Game-Emulator/0.1 (+https://github.com/Conroy1988/Discord-Game-Emulator)",
        )
        .build()
        .map_err(|error| format!("HTTP client error: {error}"))?;
    let mut errors = Vec::new();

    for endpoint in CATALOG_ENDPOINTS {
        match fetch_endpoint(&client, endpoint).await {
            Ok(games) if !games.is_empty() => {
                return Ok(CatalogSnapshot {
                    updated_at: now_seconds(),
                    games,
                });
            }
            Ok(_) => errors.push(format!("{endpoint} returned an empty catalogue")),
            Err(error) => errors.push(format!("{endpoint}: {error}")),
        }
    }

    Err(errors.join("; "))
}

async fn fetch_endpoint(client: &Client, endpoint: &str) -> Result<Vec<GameSummary>, String> {
    let response = client
        .get(endpoint)
        .send()
        .await
        .map_err(|error| error.to_string())?;
    let response = response
        .error_for_status()
        .map_err(|error| error.to_string())?;
    let raw = response
        .json::<Vec<DetectableApplication>>()
        .await
        .map_err(|error| format!("invalid catalogue JSON: {error}"))?;

    let mut deduplicated = BTreeMap::new();
    for game in raw
        .into_iter()
        .filter_map(DetectableApplication::into_summary)
    {
        deduplicated.entry(game.id.clone()).or_insert(game);
    }
    let mut games = deduplicated.into_values().collect::<Vec<_>>();
    games.sort_by_key(|game| game.name.to_lowercase());
    Ok(games)
}

fn cache_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_cache_dir()
        .map(|directory| directory.join(CACHE_FILE_NAME))
        .map_err(|error| format!("Could not resolve the application cache directory: {error}"))
}

fn read_cache(path: &Path) -> Option<CatalogSnapshot> {
    fs::read(path)
        .ok()
        .and_then(|bytes| serde_json::from_slice::<CatalogSnapshot>(&bytes).ok())
        .filter(|snapshot| !snapshot.games.is_empty())
}

fn status_for(snapshot: &CatalogSnapshot, source: &'static str) -> CatalogStatus {
    CatalogStatus {
        count: snapshot.games.len(),
        source,
        updated_at: snapshot.updated_at,
        stale: age_seconds(snapshot.updated_at) > STALE_AFTER_SECONDS,
    }
}

fn age_seconds(timestamp: i64) -> i64 {
    now_seconds().saturating_sub(timestamp)
}

pub fn now_seconds() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

#[cfg(test)]
mod tests {
    use super::search_catalog;
    use crate::models::GameSummary;

    fn game(id: &str, name: &str, aliases: &[&str]) -> GameSummary {
        GameSummary {
            id: id.into(),
            name: name.into(),
            aliases: aliases.iter().map(|value| (*value).into()).collect(),
            icon_url: None,
            cover_url: None,
            executables: vec![],
        }
    }

    #[test]
    fn exact_aliases_rank_before_partial_names() {
        let games = vec![
            game("1", "Final Fantasy XIV Online", &[]),
            game("2", "A Realm Reborn", &["FFXIV"]),
        ];

        let results = search_catalog(&games, "ffxiv", 20);
        assert_eq!(results[0].id, "2");
    }

    #[test]
    fn an_empty_query_returns_alphabetical_results() {
        let games = vec![game("1", "Zeta", &[]), game("2", "Alpha", &[])];
        let results = search_catalog(&games, "", 20);
        assert_eq!(results[0].name, "Alpha");
    }
}
