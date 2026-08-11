use crate::{
    catalog::{now_seconds, CatalogStore},
    models::{PresenceRequest, PresenceStatus},
};
use discord_rich_presence::{activity, DiscordIpc, DiscordIpcClient};
use std::sync::Mutex;
use tauri::State;

const MAX_FIELD_LENGTH: usize = 128;

struct ActivePresence {
    client: DiscordIpcClient,
    game_id: String,
    game_name: String,
    started_at: i64,
}

impl Drop for ActivePresence {
    fn drop(&mut self) {
        let _ = self.client.clear_activity();
        let _ = self.client.close();
    }
}

#[derive(Default)]
pub struct PresenceStore {
    active: Mutex<Option<ActivePresence>>,
}

#[tauri::command]
pub fn start_presence(
    request: PresenceRequest,
    catalog: State<'_, CatalogStore>,
    presence: State<'_, PresenceStore>,
) -> Result<PresenceStatus, String> {
    let game = catalog
        .find(request.game_id.trim())?
        .ok_or_else(|| {
            "That application ID is not in the downloaded official detectable-game catalogue. Refresh the catalogue and try again."
                .to_owned()
        })?;
    let details = validated_field("Details", request.details)?;
    let state = validated_field("State", request.state)?;
    let started_at = now_seconds();

    // Clear an existing session before opening the replacement. Dropping it after the new
    // activity is sent could clear the replacement because both sessions use this process ID.
    let previous = presence
        .active
        .lock()
        .map_err(|_| "The Discord presence lock was poisoned.".to_owned())?
        .take();
    drop(previous);

    let mut activity = activity::Activity::new()
        .name(game.name.as_str())
        .activity_type(activity::ActivityType::Playing);
    if let Some(value) = details.as_deref() {
        activity = activity.details(value);
    }
    if let Some(value) = state.as_deref() {
        activity = activity.state(value);
    }
    if request.use_timer {
        // Discord's SET_ACTIVITY RPC example uses time(nullptr), so this payload is seconds.
        // Gateway activity events expose the resulting timestamp in milliseconds.
        activity = activity.timestamps(activity::Timestamps::new().start(started_at));
    }
    if let Some(icon_url) = game.icon_url.as_deref() {
        activity = activity.assets(
            activity::Assets::new()
                .large_image(icon_url)
                .large_text(game.name.as_str()),
        );
    }

    let mut client = DiscordIpcClient::new(&game.id);
    client.connect().map_err(|error| {
        format!(
            "Could not connect to Discord. Open the desktop client, sign in, and try again. ({error})"
        )
    })?;
    if let Err(error) = client.set_activity(activity) {
        let _ = client.close();
        return Err(format!(
            "Could not send the presence for {} (application ID {}). ({error})",
            game.name, game.id
        ));
    }

    let mut active = presence
        .active
        .lock()
        .map_err(|_| "The Discord presence lock was poisoned.".to_owned())?;
    *active = Some(ActivePresence {
        client,
        game_id: game.id.clone(),
        game_name: game.name.clone(),
        started_at,
    });

    Ok(PresenceStatus {
        active: true,
        game_id: Some(game.id),
        game_name: Some(game.name),
        started_at: Some(started_at),
    })
}

#[tauri::command]
pub fn stop_presence(presence: State<'_, PresenceStore>) -> Result<PresenceStatus, String> {
    let mut active = presence
        .active
        .lock()
        .map_err(|_| "The Discord presence lock was poisoned.".to_owned())?;
    drop(active.take());
    Ok(PresenceStatus::inactive())
}

#[tauri::command]
pub fn get_presence_status(presence: State<'_, PresenceStore>) -> Result<PresenceStatus, String> {
    let active = presence
        .active
        .lock()
        .map_err(|_| "The Discord presence lock was poisoned.".to_owned())?;

    Ok(active
        .as_ref()
        .map(|current| PresenceStatus {
            active: true,
            game_id: Some(current.game_id.clone()),
            game_name: Some(current.game_name.clone()),
            started_at: Some(current.started_at),
        })
        .unwrap_or_else(PresenceStatus::inactive))
}

fn validated_field(label: &str, value: Option<String>) -> Result<Option<String>, String> {
    let value = match value {
        Some(value) => value,
        None => return Ok(None),
    };
    let value = value.trim().to_owned();
    if value.is_empty() {
        return Ok(None);
    }
    let length = value.chars().count();
    if !(2..=MAX_FIELD_LENGTH).contains(&length) {
        return Err(format!(
            "{label} must be between 2 and {MAX_FIELD_LENGTH} characters, or left blank."
        ));
    }
    Ok(Some(value))
}

#[cfg(test)]
mod tests {
    use super::validated_field;

    #[test]
    fn trims_valid_optional_fields() {
        assert_eq!(
            validated_field("Details", Some("  Exploring  ".into())).unwrap(),
            Some("Exploring".into())
        );
    }

    #[test]
    fn rejects_single_character_fields() {
        assert!(validated_field("State", Some("x".into())).is_err());
    }
}
