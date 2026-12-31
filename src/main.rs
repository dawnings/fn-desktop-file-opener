#[path = "ipc.rs"]
mod ipc;
use axum::{
    Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode as Code},
    response::Html,
    routing::{get, post},
};
use serde_json::{Value, json};
use std::{collections::HashSet, os::unix::fs::PermissionsExt, path::PathBuf};
#[derive(serde::Deserialize, Default)]
#[serde(deny_unknown_fields, default)]
struct Open {
    path: Option<String>,
    paths: Vec<String>,
    playlist: bool,
}
async fn open(
    State(lock): State<std::sync::Arc<tokio::sync::Mutex<()>>>,
    headers: HeaderMap,
    Json(q): Json<Open>,
) -> Result<Json<Value>, Code> {
    let uid = headers
        .get("x-trim-userid")
        .and_then(|v| v.to_str().ok()?.parse::<u32>().ok())
        .ok_or(Code::FORBIDDEN)?;
    if headers.get_all("x-trim-userid").iter().count() != 1
        || headers.get("x-fn-desktop").is_none_or(|v| v != "1")
    {
        return Err(Code::FORBIDDEN);
    }
    let mut paths = match (q.path, q.paths) {
        (Some(p), v) if v.is_empty() => vec![p],
        (None, v) if (1..=500).contains(&v.len()) => v,
        _ => return Err(Code::BAD_REQUEST),
    };
    let mut seen = HashSet::new();
    paths.retain(|p| seen.insert(p.clone()));
    let _owner = lock.try_lock().map_err(|_| Code::CONFLICT)?;
    ipc::request(
        "desktop",
        json!({"op":"media.open","uid":uid,"paths":paths,"playlist":q.playlist||paths.len()>1}),
    )
    .await
    .map(Json)
    .map_err(|e| match e {
        "denied" => Code::FORBIDDEN,
        "invalid" => Code::BAD_REQUEST,
        _ => Code::BAD_GATEWAY,
    })
}
#[tokio::main]
async fn main() -> std::io::Result<()> {
    if unsafe { libc::geteuid() } == 0 {
        return Err(std::io::ErrorKind::PermissionDenied.into());
    }
    let root = PathBuf::from(std::env::var_os("TRIM_APPDEST").ok_or(std::io::ErrorKind::NotFound)?);
    let js = std::fs::read_to_string(root.join("web/trim/index.js"))?;
    let html = || async { Html(include_str!("../fnos/web/index.html")) };
    let routes = Router::new()
        .route("/", get(html))
        .route(
            "/open.js",
            get(|| async {
                (
                    [("content-type", "text/javascript")],
                    include_str!("../fnos/web/open.js"),
                )
            }),
        )
        .route(
            "/trim.js",
            get(move || async { ([("content-type", "text/javascript")], js) }),
        )
        .route("/api/open", post(open))
        .with_state(std::sync::Arc::new(tokio::sync::Mutex::new(())));
    let app=Router::new().merge(routes.clone()).nest("/app/fn-desktop-open",routes).route("/app/fn-desktop-open/",get(html))
 .layer(axum::middleware::map_response(|mut r:axum::response::Response|async move{
 r.headers_mut().insert("cache-control","no-store".parse().unwrap());
 r.headers_mut().insert("referrer-policy","no-referrer".parse().unwrap());
 r.headers_mut().insert("content-security-policy","default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'".parse().unwrap());r}));
    let socket = root.join("app.sock");
    let listener = tokio::net::UnixListener::bind(&socket)?;
    std::fs::set_permissions(socket, std::fs::Permissions::from_mode(0o600))?;
    axum::serve(listener, app).await
}
