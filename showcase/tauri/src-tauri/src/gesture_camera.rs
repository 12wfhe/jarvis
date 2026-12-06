use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{Url, WebviewWindow};
use webview2_com::Microsoft::Web::WebView2::Win32::*;
use webview2_com::{take_pwstr, PermissionRequestedEventHandler};
use windows_core::{Interface, PWSTR};

static REQUEST: Mutex<Option<(String, Instant)>> = Mutex::new(None);

pub fn request(label: &str, on: bool) {
    let mut pending = REQUEST.lock().unwrap();
    if on {
        *pending = Some((label.into(), Instant::now()));
    } else if pending.as_ref().is_some_and(|(owner, _)| owner == label) {
        pending.take();
    }
}

fn app_origin(uri: &str) -> bool {
    Url::parse(uri).is_ok_and(|url| {
        matches!(url.scheme(), "http" | "https")
            && url.host_str() == Some("tauri.localhost")
            && url.port().is_none()
    })
}

pub fn install(window: &WebviewWindow) {
    let label = window.label().to_owned();
    let result = window.with_webview(move |webview| {
        let handler = PermissionRequestedEventHandler::create(Box::new(move |_, args| {
            let Some(args) = args else { return Ok(()) };
            let mut kind = COREWEBVIEW2_PERMISSION_KIND::default();
            unsafe { args.PermissionKind(&mut kind)? };
            if kind != COREWEBVIEW2_PERMISSION_KIND_CAMERA {
                return Ok(());
            }
            let mut uri = PWSTR::null();
            unsafe { args.Uri(&mut uri)? };
            let allowed = if app_origin(&take_pwstr(uri)) {
                let mut pending = REQUEST.lock().unwrap();
                let allowed = pending.as_ref().is_some_and(|(owner, time)| {
                    owner == &label && time.elapsed() < Duration::from_secs(10)
                });
                if allowed {
                    pending.take();
                }
                allowed
            } else {
                false
            };
            // The overlay cannot host WebView2's permission bubble. Keep this explicit,
            // single request out of the browser profile. Windows privacy settings still apply.
            let args3 = args.cast::<ICoreWebView2PermissionRequestedEventArgs3>()?;
            unsafe {
                args3.SetSavesInProfile(false)?;
                args.SetState(if allowed {
                    COREWEBVIEW2_PERMISSION_STATE_ALLOW
                } else {
                    COREWEBVIEW2_PERMISSION_STATE_DENY
                })
            }
        }));
        let result = unsafe { webview.controller().CoreWebView2() }
            .and_then(|core| unsafe { core.add_PermissionRequested(&handler, &mut 0) });
        if let Err(error) = result {
            eprintln!("Camera permission handler: {error}");
        }
    });
    if let Err(error) = result {
        eprintln!("Camera webview unavailable: {error}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn camera_requests_must_come_from_the_app_origin() {
        assert!(app_origin("http://tauri.localhost/desktop.html"));
        assert!(!app_origin("http://tauri.localhost:8000/desktop.html"));
        assert!(!app_origin("https://tauri.localhost.example.org/"));
        assert!(!app_origin("file:///desktop.html"));
    }
}
