// feathcraft — Tauri commands for project storage.
//
// Projects are stored as one JSON file per project under the app data dir:
//   {app_data}/projects/{id}.json
// This replaces the expo-file-system / localStorage layer used by the RN app
// and the web desktop shell.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::Manager;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Project {
    pub id: String,
    pub name: String,
    pub updated_at: i64,
    #[serde(default)]
    pub data: serde_json::Value,
    #[serde(default)]
    pub favorite: bool,
    #[serde(default)]
    pub trashed: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ProjectMeta {
    pub id: String,
    pub name: String,
    pub updated_at: i64,
    pub favorite: bool,
    pub trashed: bool,
    pub size: u64,
    #[serde(default)]
    pub thumb: Option<String>,
}

fn projects_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app_data_dir: {e}"))?;
    let dir = base.join("projects");
    fs::create_dir_all(&dir).map_err(|e| format!("create_dir_all: {e}"))?;
    Ok(dir)
}

fn project_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
    // Guard against path traversal
    if id.is_empty() || id.contains('/') || id.contains('\\') || id.contains("..") {
        return Err("invalid project id".into());
    }
    Ok(projects_dir(app)?.join(format!("{id}.json")))
}

#[tauri::command]
pub fn list_projects(app: tauri::AppHandle) -> Result<Vec<ProjectMeta>, String> {
    let dir = projects_dir(&app)?;
    let mut out = Vec::new();
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        let meta = match entry.metadata() {
            Ok(m) => m,
            Err(e) => {
                eprintln!("list_projects: skip unreadable entry {path:?}: {e}");
                continue;
            }
        };
        let raw = match fs::read_to_string(&path) {
            Ok(r) => r,
            Err(e) => {
                eprintln!("list_projects: skip unreadable file {path:?}: {e}");
                continue;
            }
        };
        // One corrupt project must never take down the whole library.
        let p: Project = match serde_json::from_str(&raw) {
            Ok(p) => p,
            Err(e) => {
                eprintln!("list_projects: skip corrupt project {path:?}: {e}");
                continue;
            }
        };
        let thumb = p
            .data
            .get("thumb")
            .and_then(|t| t.as_str())
            .map(|t| t.to_string());
        out.push(ProjectMeta {
            id: p.id,
            name: p.name,
            updated_at: p.updated_at,
            favorite: p.favorite,
            trashed: p.trashed,
            size: meta.len(),
            thumb,
        });
    }
    out.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    Ok(out)
}

#[tauri::command]
pub fn read_project(app: tauri::AppHandle, id: String) -> Result<Project, String> {
    let path = project_path(&app, &id)?;
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&raw).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn write_project(app: tauri::AppHandle, mut project: Project) -> Result<(), String> {
    let path = project_path(&app, &project.id)?;
    let existing: Option<Project> = if path.exists() {
        fs::read_to_string(&path)
            .ok()
            .and_then(|raw| serde_json::from_str::<Project>(&raw).ok())
    } else {
        None
    };
    // Frontend sends data:null when it only changed metadata (rename/favorite/trash)
    // for a project whose scene data wasn't loaded. Preserve existing scene data.
    if project.data.is_null() {
        project.data = existing
            .as_ref()
            .map(|e| e.data.clone())
            .unwrap_or_else(|| serde_json::Value::Object(serde_json::Map::new()));
    }
    // Autosave fires often; skip the disk write when nothing actually changed.
    if existing.as_ref() == Some(&project) {
        return Ok(());
    }
    // Compact JSON: project files only ever go through our own parser, and
    // pretty-printing doubles the size of large drawings.
    let json = serde_json::to_string(&project).map_err(|e| e.to_string())?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, &json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_project(app: tauri::AppHandle, id: String) -> Result<(), String> {
    let path = project_path(&app, &id)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn save_export(app: tauri::AppHandle, name: String, b64: String) -> Result<String, String> {
    use base64::Engine;
    // Strip optional data:...;base64, prefix
    let payload = b64.split(',').last().unwrap_or(&b64);
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(payload.trim())
        .map_err(|e| format!("base64 decode: {e}"))?;

    // Exports live in the app data dir, not the cache: Android may clear the
    // cache at any time and the user would lose the exported file.
    let base = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let dir = base.join("exports");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    // Sanitize filename
    let safe = name.replace(['/', '\\', ':', '*', '?', '"', '<', '>', '|'], "_");
    let safe = if safe.is_empty() { "export".to_string() } else { safe };
    let path = dir.join(&safe);
    fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

// ── App settings (theme, language, …) ─────────────────────────────
// Stored as a single JSON file under the app data dir:
//   {app_data}/settings.json
// Replaces the localStorage keys used by the web shell so settings survive
// WebView data clears and are shared with the Rust side.

fn settings_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app_data_dir: {e}"))?;
    fs::create_dir_all(&base).map_err(|e| format!("create_dir_all: {e}"))?;
    Ok(base.join("settings.json"))
}

/// Read the settings file. Returns an empty object when missing/corrupt so
/// the caller can fall back to defaults instead of failing.
#[tauri::command]
pub fn load_settings(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let path = settings_path(&app)?;
    if !path.exists() {
        return Ok(serde_json::Value::Object(serde_json::Map::new()));
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    match serde_json::from_str::<serde_json::Value>(&raw) {
        Ok(v) => Ok(v),
        Err(_) => Ok(serde_json::Value::Object(serde_json::Map::new())),
    }
}

/// Merge `patch` into the stored settings and persist atomically
/// (write temp file, then rename) to avoid truncation on crash.
#[tauri::command]
pub fn save_settings(
    app: tauri::AppHandle,
    patch: serde_json::Value,
) -> Result<serde_json::Value, String> {
    let path = settings_path(&app)?;

    let mut current: serde_json::Map<String, serde_json::Value> = if path.exists() {
        fs::read_to_string(&path)
            .ok()
            .and_then(|raw| serde_json::from_str::<serde_json::Value>(&raw).ok())
            .and_then(|v| v.as_object().cloned())
            .unwrap_or_default()
    } else {
        serde_json::Map::new()
    };

    if let Some(obj) = patch.as_object() {
        for (k, v) in obj {
            current.insert(k.clone(), v.clone());
        }
    }

    let next = serde_json::Value::Object(current);
    let json = serde_json::to_string_pretty(&next).map_err(|e| e.to_string())?;

    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, &json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;

    Ok(next)
}
