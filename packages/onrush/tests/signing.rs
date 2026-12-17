use serde_json::Value;
use tuix_onrush::{Reviewer, Tuix};

fn reviewer(user: &Value) -> Reviewer {
    let optional = |key: &str| user[key].as_str().map(String::from);
    Reviewer {
        id: optional("id").unwrap_or_else(|| user["id"].as_i64().unwrap().to_string()),
        name: optional("name").unwrap(),
        verified_email: optional("email"),
        group: optional("group"),
        group_name: optional("group_name"),
    }
}

#[test]
fn shared_signing_vectors() {
    let vectors: Value =
        serde_json::from_str(include_str!("../../test-fixtures/identity-signing.json")).unwrap();
    let tuix = Tuix::new("test", vectors["secret"].as_str().unwrap()).unwrap();
    for key in ["cases", "v3_cases", "v3_rejected"] {
        for case in vectors[key].as_array().unwrap() {
            let result = tuix.identify(reviewer(&case["user"]));
            if key == "v3_rejected" {
                assert!(result.is_err(), "{}", case["label"]);
            } else {
                assert_eq!(result.unwrap(), case["signed"], "{}", case["label"]);
            }
        }
    }
}

#[test]
fn rejects_bad_settings_and_identity() {
    let config = || Tuix::new("test", "x".repeat(32)).unwrap();
    assert!(Tuix::new("test", "x".repeat(31)).is_err());
    assert!(Tuix::new("  ", "x".repeat(32)).is_err());
    for origin in [
        "http://tuix.app",
        "https:tuix.app",
        "https://tuix.app/a/..",
        "https://a@b.test",
        "https://example.test/other",
        "https://example.test?x",
        "https://example.test/#x",
        "javascript:alert(1)",
        "https://example.test:0",
    ] {
        assert!(config().api(origin).is_err(), "{origin}");
    }
    for origin in [
        "http://localhost:4000",
        "http://127.0.0.1:4000",
        "https://example.test/",
    ] {
        assert!(config().api(origin).is_ok(), "{origin}");
    }
    for env in ["", "UAT", "0production", "a b", &"x".repeat(41)] {
        assert!(config().environment(env).is_err());
    }
    for email in [
        "",
        "a@",
        "@example.com",
        "a@example",
        "a@ex ample.com",
        "a@b@c.test",
    ] {
        let mut user = Reviewer::new(1, "Alice");
        user.verified_email = Some(email.into());
        assert!(config().identify(user).is_err());
    }
    assert!(config().identify(Reviewer::new("a\nb", "Alice")).is_err());
    assert!(
        config()
            .identify(Reviewer::new(1, "猫".repeat(67)))
            .is_err()
    );
    assert!(config().identify(Reviewer::new(" ", "Alice")).is_err());
}
