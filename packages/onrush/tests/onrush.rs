use axum::{
    body::{Body, to_bytes},
    http::{Request, header},
};
use onrush::prelude::*;
use tower::ServiceExt;
use tuix_onrush::{Reviewer, Tuix, TuixExt};

const SECRET: &str = "test-secret-test-secret-test-secret-test-secret-";

fn page(conn: Conn, user: Option<Reviewer>) -> Result<Response> {
    let feedback = conn.tuix(user)?;
    Ok(conn.render("page.html", context! { feedback => feedback }))
}

async fn alice(conn: Conn) -> Result<Response> {
    let mut user = Reviewer::new(42, "Ada");
    user.verified_email = Some("  ADA@example.com  ".into());
    page(conn, Some(user))
}

async fn bob(conn: Conn) -> Result<Response> {
    let mut user = Reviewer::new("bob", r#"Bob"><script>alert(1)</script>&"#);
    user.group = Some("team".into());
    user.group_name = Some("Team".into());
    page(conn, Some(user))
}

#[tokio::test]
async fn rendered_pages() -> Result<()> {
    let repo = Repo::builder().connect("sqlite::memory:").await?;
    let app = Onrush::new(Config::for_test(), repo).templates(crate_dir!("tests/templates"));
    let output = std::env::var_os("TUIX_TEST_DIR");
    let app = if output.is_some() {
        // The browser test supplies the same configuration through the public installer.
        tuix_onrush::install(app)?
    } else {
        app.manage(
            Tuix::new("onrush-test", SECRET)?
                .api("https://tuix.example.test/")?
                .environment("local")?
                .release("demo")?,
        )
    };
    let app = app
        .manage(CspPolicy::new(|nonce| {
            format!("script-src 'self' 'nonce-{nonce}' https://tuix.example.test")
        }))
        .startup()
        .await?;
    let routes = Router::new()
        .route("/", get(|conn: Conn| async { page(conn, None) }))
        .route("/alice", get(alice))
        .route("/bob", get(bob));
    let router = PolicyRouter::browser(routes, app.state().clone());
    let router = app.final_router(router).await?;
    let mut pages = json!({});
    for path in ["/", "/alice", "/bob"] {
        let request = Request::get(path).body(Body::empty()).unwrap();
        let response = router.clone().oneshot(request).await.unwrap();
        assert_eq!(response.status(), 200);
        let csp = response.headers()[header::CONTENT_SECURITY_POLICY]
            .to_str()
            .unwrap()
            .to_owned();
        let nonce = csp
            .split_once("nonce-")
            .unwrap()
            .1
            .split('\'')
            .next()
            .unwrap();
        let body = to_bytes(response.into_body(), 1_000_000).await.unwrap();
        let html = String::from_utf8(body.to_vec()).unwrap();
        assert!(!html.contains(SECRET));
        assert!(html.contains(&format!(r#"<script nonce="{nonce}" data-tuix-options="#)));
        assert!(html.contains("&quot;release&quot;:&quot;demo&quot;"));
        assert_eq!(html.contains("data-tuix-user=\""), path != "/");
        if path == "/alice" {
            assert!(html.contains("ada@example.com"));
            assert!(
                html.contains("8d8d3ed9ee65fd8c51a7f7f0248d512cfd32a1f462afb8cf2afcdfc18b9e53be")
            );
        }
        if path == "/bob" {
            assert!(html.contains("Bob\\&quot;&gt;&lt;script&gt;"));
            assert!(!html.contains("<script>alert(1)"));
        }
        pages[path] = json!({"html": html, "csp": csp});
    }
    // The browser test serves these exact Onrush responses with their nonce policies.
    if let Some(dir) = output {
        std::fs::write(
            std::path::Path::new(&dir).join("pages.json"),
            pages.to_string(),
        )
        .unwrap();
    }
    Ok(())
}
