use tauri::Builder;

use crate::run::run_engine;

mod run;

pub fn run() {
    Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![run_engine])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
