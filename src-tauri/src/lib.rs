use std::process::Command;
use std::path::Path;

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct MediaPlayerInfo {
    name: String,
    path: String,
    detected: bool,
}

#[tauri::command]
fn get_detected_players() -> Vec<MediaPlayerInfo> {
  let mut players = Vec::new();
  
  // Check VLC
  let vlc_paths = [
      "C:\\Program Files\\VideoLAN\\VLC\\vlc.exe",
      "C:\\Program Files (x86)\\VideoLAN\\VLC\\vlc.exe",
  ];
  let mut vlc_detected = false;
  let mut vlc_path = String::new();
  for p in vlc_paths {
      if Path::new(p).exists() {
          vlc_detected = true;
          vlc_path = p.to_string();
          break;
      }
  }
  players.push(MediaPlayerInfo {
      name: "VLC Media Player".to_string(),
      path: vlc_path,
      detected: vlc_detected,
  });
  
  // Check Windows Media Player
  let wmp_paths = [
      "C:\\Program Files\\Windows Media Player\\wmplayer.exe",
      "C:\\Program Files (x86)\\Windows Media Player\\wmplayer.exe",
  ];
  let mut wmp_detected = false;
  let mut wmp_path = String::new();
  for p in wmp_paths {
      if Path::new(p).exists() {
          wmp_detected = true;
          wmp_path = p.to_string();
          break;
      }
  }
  players.push(MediaPlayerInfo {
      name: "Windows Media Player".to_string(),
      path: wmp_path,
      detected: wmp_detected,
  });
  
  players
}

#[tauri::command]
fn play_youtube_music(playlist_url: String) -> Result<(), String> {
  let chrome_paths = [
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ];
  
  let user_profile = std::env::var("USERPROFILE").unwrap_or_default();
  let user_chrome = format!("{}\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe", user_profile);
  
  let mut chrome_path = None;
  for p in chrome_paths {
      if Path::new(p).exists() {
          chrome_path = Some(p.to_string());
          break;
      }
  }
  
  if chrome_path.is_none() && Path::new(&user_chrome).exists() {
      chrome_path = Some(user_chrome);
  }
  
  if let Some(path) = chrome_path {
      Command::new(path)
          .arg(&playlist_url)
          .spawn()
          .map_err(|e| format!("Failed to launch Chrome: {}", e))?;
  } else {
      Command::new("cmd")
          .args(["/C", "start", &playlist_url])
          .spawn()
          .map_err(|e| format!("Failed to launch default browser: {}", e))?;
  }
  
  Ok(())
}

#[tauri::command]
fn play_media_player(player_path: String, mode: String, playlist_path: String) -> Result<(), String> {
  let target = if mode == "general" {
      let user_profile = std::env::var("USERPROFILE").unwrap_or_default();
      let music_dir = format!("{}\\Music", user_profile);
      if Path::new(&music_dir).exists() {
          music_dir
      } else {
          return Err("Music folder not found".to_string());
      }
  } else {
      if playlist_path.is_empty() {
          return Err("Playlist path is empty".to_string());
      }
      playlist_path
  };
  
  if player_path.is_empty() {
      Command::new("cmd")
          .args(["/C", "start", &target])
          .spawn()
          .map_err(|e| format!("Failed to play with default action: {}", e))?;
  } else {
      if player_path.contains("vlc.exe") {
          Command::new(player_path)
              .args(["--random", "--loop", &target])
              .spawn()
              .map_err(|e| format!("Failed to launch VLC: {}", e))?;
      } else {
          Command::new(player_path)
              .arg(&target)
              .spawn()
              .map_err(|e| format!("Failed to launch media player: {}", e))?;
      }
  }
  
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_notification::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
        get_detected_players,
        play_youtube_music,
        play_media_player
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

