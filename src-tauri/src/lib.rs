mod catalog;
mod models;
mod presence;

use catalog::{initialise_catalog, search_games, CatalogStore};
use presence::{get_presence_status, start_presence, stop_presence, PresenceStore};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(CatalogStore::default())
        .manage(PresenceStore::default())
        .invoke_handler(tauri::generate_handler![
            initialise_catalog,
            search_games,
            start_presence,
            stop_presence,
            get_presence_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running Discord Game Emulator");
}
