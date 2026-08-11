use serde::{Deserialize, Deserializer, Serialize};

fn null_default<'de, D, T>(deserializer: D) -> Result<T, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de> + Default,
{
    Option::<T>::deserialize(deserializer).map(Option::unwrap_or_default)
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct GameExecutable {
    #[serde(default, deserialize_with = "null_default")]
    pub os: String,
    #[serde(default, deserialize_with = "null_default")]
    pub name: String,
    #[serde(default, deserialize_with = "null_default")]
    pub is_launcher: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct GameSummary {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    pub icon_url: Option<String>,
    pub cover_url: Option<String>,
    #[serde(default)]
    pub executables: Vec<GameExecutable>,
}

#[derive(Debug, Deserialize)]
pub struct DetectableApplication {
    #[serde(default, deserialize_with = "null_default")]
    pub id: String,
    #[serde(default, deserialize_with = "null_default")]
    pub name: String,
    #[serde(default, deserialize_with = "null_default")]
    pub aliases: Vec<String>,
    #[serde(default, deserialize_with = "null_default")]
    pub executables: Vec<GameExecutable>,
    pub icon_hash: Option<String>,
    pub cover_image_hash: Option<String>,
}

impl DetectableApplication {
    pub fn into_summary(self) -> Option<GameSummary> {
        let id = self.id.trim().to_owned();
        let name = self.name.trim().to_owned();
        if !(15..=22).contains(&id.len())
            || !id.chars().all(|character| character.is_ascii_digit())
            || name.is_empty()
        {
            return None;
        }

        let icon_url = self
            .icon_hash
            .filter(|hash| !hash.is_empty())
            .map(|hash| format!("https://cdn.discordapp.com/app-icons/{id}/{hash}.png?size=256"));
        let cover_url = self
            .cover_image_hash
            .filter(|hash| !hash.is_empty())
            .map(|hash| {
                format!("https://cdn.discordapp.com/app-assets/{id}/store/{hash}.png?size=512")
            });

        let mut aliases = self
            .aliases
            .into_iter()
            .map(|alias| alias.trim().to_owned())
            .filter(|alias| !alias.is_empty() && !alias.eq_ignore_ascii_case(&name))
            .collect::<Vec<_>>();
        aliases.sort_by_key(|alias| alias.to_lowercase());
        aliases.dedup_by(|left, right| left.eq_ignore_ascii_case(right));

        Some(GameSummary {
            id,
            name,
            aliases,
            icon_url,
            cover_url,
            executables: self.executables,
        })
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogSnapshot {
    pub updated_at: i64,
    pub games: Vec<GameSummary>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CatalogStatus {
    pub count: usize,
    pub source: &'static str,
    pub updated_at: i64,
    pub stale: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
#[serde(deny_unknown_fields)]
pub struct PresenceRequest {
    pub game_id: String,
    pub details: Option<String>,
    pub state: Option<String>,
    #[serde(default)]
    pub use_timer: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PresenceStatus {
    pub active: bool,
    pub game_id: Option<String>,
    pub game_name: Option<String>,
    pub started_at: Option<i64>,
}

impl PresenceStatus {
    pub fn inactive() -> Self {
        Self {
            active: false,
            game_id: None,
            game_name: None,
            started_at: None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{DetectableApplication, GameExecutable, PresenceRequest};

    #[test]
    fn maps_a_detectable_application_to_cdn_assets() {
        let game = DetectableApplication {
            id: "123456789012345678".into(),
            name: " Test Game ".into(),
            aliases: vec!["Test Game".into(), " TG ".into()],
            executables: vec![GameExecutable {
                os: "win32".into(),
                name: "test.exe".into(),
                is_launcher: false,
            }],
            icon_hash: Some("icon".into()),
            cover_image_hash: Some("cover".into()),
        }
        .into_summary()
        .expect("valid game");

        assert_eq!(game.name, "Test Game");
        assert_eq!(game.aliases, vec!["TG"]);
        assert_eq!(
            game.icon_url.as_deref(),
            Some("https://cdn.discordapp.com/app-icons/123456789012345678/icon.png?size=256")
        );
    }

    #[test]
    fn rejects_non_numeric_application_ids() {
        let game = DetectableApplication {
            id: "not-an-id".into(),
            name: "Test".into(),
            aliases: vec![],
            executables: vec![],
            icon_hash: None,
            cover_image_hash: None,
        };

        assert!(game.into_summary().is_none());
    }

    #[test]
    fn rejects_frontend_attempts_to_override_the_official_name() {
        let request = serde_json::from_value::<PresenceRequest>(serde_json::json!({
            "gameId": "123456789012345678",
            "gameName": "Anything I want",
            "details": null,
            "state": null,
            "useTimer": true
        }));

        assert!(request.is_err());
    }
}
