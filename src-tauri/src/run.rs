use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, Runtime};
use tokio::{fs, process::Command, spawn};

#[derive(Clone, Deserialize, Serialize)]
enum CouplingType {
    Xmpp,
    WebSocket,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct CouplingInfo {
    coupling_type: CouplingType,
    coupling_password: String,
    user: String,
    coupling_url: Option<String>,
    timeout: i32,
    log_coupling_msgs: bool,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct InitVar {
    var_name: String,
    value: String,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
enum DebugMode {
    Basic,
    Detailed,
    Off,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunConfig {
    ops_ver: f32,
    runct: i32,
    /// Required but passed as null from the frontend
    inpfile: Option<String>,
    /// Can be passed as null if the user never opens the run options config dialog
    resout: Option<String>,
    json_res: String,
    variables: Vec<String>,
    init_vars: Vec<InitVar>,
    runtime: String,
    seed: Option<u64>,
    debug: DebugMode,
    debug_start_idx: Option<usize>,
    debug_end_idx: Option<usize>,
    path_results_interval: i32,
    threads: Option<i32>,
    clear_thread_temps: bool,
    coupling_info: Option<CouplingInfo>,
}

#[tauri::command]
pub async fn run_engine<R: Runtime>(
    app: AppHandle<R>,
    project_name: String,
    project_json: String,
    config: RunConfig,
) -> Result<String, String> {
    let mut config = config.clone();

    let data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Could not resolve app data directory: {e}"))?;

    if !data_dir.exists() {
        fs::create_dir(&data_dir)
            .await
            .map_err(|e| format!("Could not create EMRALD data directory: {e}"))?;
    }

    let resout = data_dir.join(format!("{project_name}_Results.txt"));
    config.resout = Some(resout.display().to_string());

    let inpfile = data_dir.join(format!("{project_name}.json"));
    config.inpfile = Some(inpfile.display().to_string());
    fs::write(&inpfile, project_json)
        .await
        .map_err(|e| format!("Could not write project file: {e}"))?;

    let config_file = data_dir.join(format!("{project_name}_config.json"));
    fs::write(
        &config_file,
        serde_json::to_string(&config)
            .map_err(|e| format!("Could not write run config file: {e}"))?,
    )
    .await
    .map_err(|e| format!("Could not write run config file: {e}"))?;

    spawn(async move {
        let status = Command::new("C:\\Users\\NEVIDM\\Downloads\\EMRALD_SimEngine\\Release\\EMRALD_Sim.exe")
            .arg(&config_file)
            .status()
            .await
            .map_err(|e| format!("Could not start EMRALD_Sim: {e}"))?;
        if status.success() {
            Ok(fs::read_to_string(&resout)
                .await
                .map_err(|e| format!("Could not read results: {e}"))?)
        } else {
            Err(format!("EMRALD_Sim exited with status {status}"))
        }
    })
    .await
    .map_err(|e| format!("EMRALD_Sim task failed: {e}"))?
}
