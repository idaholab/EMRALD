use tauri::Builder;

use crate::run::run_engine;

mod run;

pub fn run() {
    Builder::default()
        .invoke_handler(tauri::generate_handler![run_engine])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
