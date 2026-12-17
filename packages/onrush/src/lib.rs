//! Tuix feedback for Onrush. Call [`install`] at boot, then pass the result
//! of [`TuixExt::tuix`] to the page template. Only the server signs reviewers.

use hmac::{Hmac, KeyInit, Mac};
use onrush::prelude::{Conn, Error, Onrush, Result, SafeHtml, escape_html};
use serde::Serialize;
use sha2::Sha256;
use std::env;
use url::Url;

const BOOTSTRAP: &str = include_str!("bootstrap.js");

/// Trusted host data. Only supply an email the host has verified and a group
/// the current user belongs to. Never build this from form or query fields.
pub struct Reviewer {
    pub id: String,
    pub name: String,
    pub verified_email: Option<String>,
    pub group: Option<String>,
    pub group_name: Option<String>,
}

impl Reviewer {
    pub fn new(id: impl ToString, name: impl Into<String>) -> Self {
        Self {
            id: id.to_string(),
            name: name.into(),
            verified_email: None,
            group: None,
            group_name: None,
        }
    }
}

#[derive(Serialize)]
struct Options {
    project: String,
    api: String,
    environment: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    release: Option<String>,
}

/// Manage one instance on the Onrush app. Only the public options can be serialized.
pub struct Tuix {
    options: Options,
    secret: String,
}

fn check(value: &str, field: &str, limit: usize) -> Result<()> {
    if value.trim().is_empty() || value.len() > limit {
        return Err(Error::internal(format!("Invalid Tuix {field}")));
    }
    Ok(())
}

fn normalize_email(raw: &str) -> Result<String> {
    check(raw, "email", 254)?;
    let email = raw.trim().to_lowercase();
    let valid = email.split_once('@').is_some_and(|(local, domain)| {
        !local.is_empty()
            && !domain.contains('@')
            && domain
                .split_once('.')
                .is_some_and(|(first, rest)| !first.is_empty() && !rest.is_empty())
    });
    if !valid || email.contains(char::is_whitespace) || email.len() > 254 {
        return Err(Error::internal("Invalid Tuix email"));
    }
    Ok(email)
}

impl Tuix {
    pub fn new(project: impl Into<String>, secret: impl Into<String>) -> Result<Self> {
        let project = project.into();
        let secret = secret.into();
        check(&project, "project key", 128)?;
        if secret.len() < 32 || secret.trim().is_empty() {
            return Err(Error::internal("TUIX_SECRET_KEY needs at least 32 bytes"));
        }
        Ok(Self {
            options: Options {
                project,
                api: "https://tuix.app".into(),
                environment: "uat".into(),
                release: None,
            },
            secret,
        })
    }

    /// An HTTPS origin, or an HTTP loopback origin for local development.
    pub fn api(mut self, origin: &str) -> Result<Self> {
        let invalid =
            || Error::internal("TUIX_API_URL must be an HTTPS origin (HTTP allowed on localhost)");
        // Url::parse alone also accepts paths such as /a/.. and normalizes them away.
        let (_, authority) = origin
            .strip_suffix('/')
            .unwrap_or(origin)
            .split_once("://")
            .ok_or_else(invalid)?;
        if authority.contains(['/', '@', '\\']) || origin.contains(char::is_whitespace) {
            return Err(invalid());
        }
        let url = Url::parse(origin).map_err(|_| invalid())?;
        let local = matches!(url.host_str(), Some("localhost" | "127.0.0.1"));
        if !(url.scheme() == "https" || (url.scheme() == "http" && local))
            || !url.has_host()
            || url.port() == Some(0)
            || !url.username().is_empty()
            || url.password().is_some()
            || url.path() != "/"
            || url.query().is_some()
            || url.fragment().is_some()
        {
            return Err(invalid());
        }
        self.options.api = url.origin().ascii_serialization();
        Ok(self)
    }

    pub fn environment(mut self, value: &str) -> Result<Self> {
        if !value.starts_with(|c: char| c.is_ascii_lowercase())
            || value.len() > 40
            || !value
                .bytes()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, b'_' | b'-'))
        {
            return Err(Error::internal("Invalid TUIX_ENVIRONMENT"));
        }
        self.options.environment = value.into();
        Ok(self)
    }

    pub fn release(mut self, value: &str) -> Result<Self> {
        check(value, "release", 200)?;
        self.options.release = Some(value.into());
        Ok(self)
    }

    /// The exact payload consumed by `tuix('identify', user)`.
    pub fn identify(&self, user: Reviewer) -> Result<serde_json::Value> {
        let Reviewer {
            id,
            name,
            verified_email,
            group,
            group_name,
        } = user;
        check(&id, "id", 200)?;
        check(&name, "name", 200)?;
        if id.contains(['\n', '\r']) {
            return Err(Error::internal("Invalid Tuix id"));
        }
        let mut signed = serde_json::json!({ "id": id, "name": name });
        let email = verified_email.as_deref().map(normalize_email).transpose()?;
        let group_name = group_name.filter(|s| !s.is_empty());
        let message = match (&group, &email) {
            (Some(group), email) => {
                for field in std::iter::once(group).chain(&group_name) {
                    check(field, "group field", 200)?;
                    if field.contains(char::is_control) {
                        return Err(Error::internal("Invalid Tuix group field"));
                    }
                }
                [
                    "v3",
                    &id,
                    email.as_deref().unwrap_or_default(),
                    group,
                    group_name.as_deref().unwrap_or_default(),
                ]
                .join("\n")
            }
            (None, _) if group_name.is_some() => {
                return Err(Error::internal("Tuix group_name requires a group"));
            }
            (None, Some(email)) => format!("{id}\n{email}"),
            (None, None) => id,
        };
        for (key, value) in [
            ("email", email),
            ("group", group),
            ("group_name", group_name),
        ] {
            if let Some(value) = value {
                signed[key] = value.into();
            }
        }
        let mut mac = Hmac::<Sha256>::new_from_slice(self.secret.as_bytes())
            .expect("HMAC accepts any key length");
        mac.update(message.as_bytes());
        signed["hash"] = hex::encode(mac.finalize().into_bytes()).into();
        Ok(signed)
    }

    /// Render once per document. Keep the bootstrap in the head so it survives
    /// htmx body swaps, including a transition from signed out to signed in.
    pub fn widget(&self, user: Option<Reviewer>, nonce: Option<&str>) -> Result<Widget> {
        let nonce = nonce
            .map(|n| format!(r#" nonce="{}""#, escape_html(n)))
            .unwrap_or_default();
        let options = serde_json::to_string(&self.options).map_err(Error::internal)?;
        let assets = SafeHtml::from_trusted(format!(
            r#"<script{nonce} data-tuix-options="{}">{BOOTSTRAP}</script>"#,
            escape_html(&options)
        ));
        let identity = match user {
            None => SafeHtml::default(),
            Some(user) => SafeHtml::from_trusted(format!(
                r#"<div hidden id="tuix-onrush" data-tuix-user="{}"></div>"#,
                escape_html(&self.identify(user)?.to_string())
            )),
        };
        Ok(Widget { assets, identity })
    }
}

/// Render `{{ feedback.assets }}` in the head, `{{ feedback.identity }}` in the body.
#[derive(Default, Serialize)]
pub struct Widget {
    pub assets: SafeHtml,
    pub identity: SafeHtml,
}

pub trait TuixExt {
    /// Pass None to clear feedback on a signed-out or ineligible page.
    fn tuix(&self, user: Option<Reviewer>) -> Result<Widget>;
}

impl TuixExt for Conn {
    fn tuix(&self, user: Option<Reviewer>) -> Result<Widget> {
        match self.state().get::<Tuix>() {
            Some(tuix) => tuix.widget(user, self.session().csp_nonce().as_deref()),
            None => Ok(Widget::default()),
        }
    }
}

fn setting(name: &str) -> Result<Option<String>> {
    match env::var(name) {
        Ok(value) => Ok(Some(value)),
        Err(env::VarError::NotPresent) => Ok(None),
        Err(_) => Err(Error::internal(format!("{name} must be UTF-8"))),
    }
}

/// Install before `startup()`. Leaving both keys unset disables the integration.
pub fn install(app: Onrush) -> Result<Onrush> {
    let mut tuix = match (setting("TUIX_PROJECT_KEY")?, setting("TUIX_SECRET_KEY")?) {
        (None, None) => return Ok(app),
        (Some(project), Some(secret)) => Tuix::new(project, secret)?,
        _ => {
            return Err(Error::internal(
                "Set both TUIX_PROJECT_KEY and TUIX_SECRET_KEY",
            ));
        }
    };
    if let Some(api) = setting("TUIX_API_URL")? {
        tuix = tuix.api(&api)?;
    }
    if let Some(environment) = setting("TUIX_ENVIRONMENT")? {
        tuix = tuix.environment(&environment)?;
    }
    if let Some(release) = setting("TUIX_RELEASE")? {
        tuix = tuix.release(&release)?;
    }
    Ok(app.manage(tuix))
}
