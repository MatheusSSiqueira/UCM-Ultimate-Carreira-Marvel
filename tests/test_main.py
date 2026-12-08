import re
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app import main
from app.schemas import AIHeroDecision, HeroKey, UserProfileRequest

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def clear_runtime_state():
    main._ip_request_log.clear()
    main._global_request_log.clear()
    main._gemini_clients.clear()
    yield
    main._ip_request_log.clear()
    main._global_request_log.clear()
    main._gemini_clients.clear()


def valid_profile_payload():
    return {
        "career_stage": "Início de carreira (Júnior)",
        "work_style": (
            "Construção de produtos, automação de processos e soluções técnicas inovadoras"
        ),
        "main_skill": "Python e FastAPI",
        "biggest_challenge": "Escalar arquitetura e estruturar portfólio",
        "career_goal": "Atuar como engenheiro de software pleno",
        "lgpd_consent": True,
    }


def test_short_field_returns_422():
    payload = valid_profile_payload()
    payload["work_style"] = "ab"

    response = client.post("/api/v1/match", json=payload)

    assert response.status_code == 422


def test_career_stage_has_default_when_omitted():
    payload = valid_profile_payload()
    payload.pop("career_stage")

    profile = UserProfileRequest.model_validate(payload)

    assert profile.career_stage == "Em desenvolvimento profissional"


def test_rate_limit_returns_429_after_maximum_requests(monkeypatch):
    monkeypatch.setattr(main, "MAX_REQUESTS_PER_WINDOW", 2)
    monkeypatch.setattr(main, "RATE_LIMIT_WINDOW_SECONDS", 60)
    monkeypatch.setenv("GEMINI_API_KEY", "")

    first_response = client.post("/api/v1/match", json=valid_profile_payload())
    second_response = client.post("/api/v1/match", json=valid_profile_payload())
    third_response = client.post("/api/v1/match", json=valid_profile_payload())

    assert first_response.status_code == 200
    assert first_response.json()["analysis_source"] == "regras"
    assert second_response.status_code == 200
    assert third_response.status_code == 429


def test_forwarded_for_is_ignored_when_proxy_trust_is_disabled(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "false")
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    monkeypatch.setattr(main, "MAX_REQUESTS_PER_WINDOW", 1)

    first_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "1.1.1.1"},
    )
    second_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "2.2.2.2"},
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 429


def test_trusted_proxy_uses_last_forwarded_ip_and_ignores_forged_prefix(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "true")
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    monkeypatch.setattr(main, "MAX_REQUESTS_PER_WINDOW", 1)

    first_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "1.1.1.1, 2.2.2.2"},
    )
    second_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "9.9.9.9, 2.2.2.2"},
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 429


def test_global_rate_limit_returns_429_across_different_ips(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "true")
    monkeypatch.setenv("TRUSTED_PROXY_HOPS", "1")
    monkeypatch.setattr(main, "MAX_REQUESTS_PER_WINDOW", 10)
    monkeypatch.setattr(main, "GLOBAL_MAX_REQUESTS_PER_WINDOW", 1)

    first_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "1.1.1.1"},
    )
    second_response = client.post(
        "/api/v1/match",
        json=valid_profile_payload(),
        headers={"X-Forwarded-For": "2.2.2.2"},
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 429


def test_deterministic_match_returns_valid_hero_key():
    profile = UserProfileRequest.model_validate(valid_profile_payload())

    decision = main.build_deterministic_match(profile)

    assert isinstance(decision.hero_key, HeroKey)


def test_deterministic_match_respects_text_limits_and_quotes_profile_data():
    payload = valid_profile_payload()
    payload["main_skill"] = "habilidade " * 10
    payload["biggest_challenge"] = "desafio " * 25
    payload["career_goal"] = "meta " * 40
    profile = UserProfileRequest.model_validate(payload)

    decision = main.build_deterministic_match(profile)

    assert len(decision.trait_analysis) <= 450
    assert len(decision.career_advice) <= 500
    assert len(decision.recommended_next_step) <= 250
    assert '"habilidade' in decision.trait_analysis
    assert '"desafio' in decision.career_advice
    assert 'à meta "meta' in decision.recommended_next_step


def test_empty_gemini_api_key_uses_deterministic_fallback(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    profile = UserProfileRequest.model_validate(valid_profile_payload())

    decision, analysis_source = main.generate_ai_decision(profile)

    assert isinstance(decision.hero_key, HeroKey)
    assert analysis_source == "regras"


@pytest.mark.parametrize(
    ("error_code", "error_status", "error_message"),
    [
        (404, "NOT_FOUND", "models/gemini-model-test is not found"),
        (403, "PERMISSION_DENIED", "Permission denied for requested model"),
    ],
)
def test_gemini_api_error_uses_fallback_and_logs_unavailable_model(
    monkeypatch, caplog, error_code, error_status, error_message
):
    monkeypatch.setenv("GEMINI_API_KEY", "configured-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-model-test")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "")
    profile = UserProfileRequest.model_validate(valid_profile_payload())

    with patch("app.main.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.side_effect = (
            main.errors.APIError(
                error_code,
                {
                    "error": {
                        "code": error_code,
                        "status": error_status,
                        "message": error_message,
                    }
                },
            )
        )

        decision, analysis_source = main.generate_ai_decision(profile)

    assert isinstance(decision.hero_key, HeroKey)
    assert analysis_source == "regras"
    assert (
        mock_client.return_value.models.generate_content.call_args.kwargs["model"]
        == "gemini-model-test"
    )
    assert "Modelo gemini-model-test indisponível para esta chave" in caplog.text


def test_gemini_automatic_model_fallback_recovers_from_server_error(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "configured-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-primary-test")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-backup-test")
    profile = UserProfileRequest.model_validate(valid_profile_payload())

    valid_json = AIHeroDecision(
        hero_key=HeroKey.IRON_MAN,
        compatibility_score=93,
        trait_analysis="Perfil técnico voltado à automação e entregas práticas.",
        career_advice="Consolide projetos documentados com testes automatizados.",
        recommended_next_step="Publique um estudo de caso técnico no LinkedIn.",
    ).model_dump_json()

    class FakeResponse:
        text = valid_json

    with patch("app.main.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.side_effect = [
            main.errors.APIError(
                503,
                {"error": {"code": 503, "status": "UNAVAILABLE", "message": "Overloaded"}},
            ),
            FakeResponse(),
        ]

        decision, analysis_source = main.generate_ai_decision(profile)

    assert analysis_source == "ia"
    assert decision.hero_key == HeroKey.IRON_MAN
    called_models = [
        call.kwargs["model"]
        for call in mock_client.return_value.models.generate_content.call_args_list
    ]
    assert called_models == ["gemini-primary-test", "gemini-backup-test"]


def test_gemini_network_timeout_falls_back_to_rules(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "configured-key")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "")
    profile = UserProfileRequest.model_validate(valid_profile_payload())

    with patch("app.main.genai.Client") as mock_client:
        mock_client.return_value.models.generate_content.side_effect = TimeoutError("timeout")

        decision, analysis_source = main.generate_ai_decision(profile)

    assert isinstance(decision.hero_key, HeroKey)
    assert analysis_source == "regras"


def test_home_page_uses_focused_editorial_layout_and_official_product_name():
    response = client.get("/")

    assert response.status_code == 200
    assert "<title>UCM - Ultimate Carreira Marvel</title>" in response.text
    assert '<meta name="description"' in response.text
    assert '<meta property="og:title" content="UCM - Ultimate Carreira Marvel"' in response.text
    assert '<meta name="theme-color"' in response.text
    assert '<link rel="icon" type="image/svg+xml" href="/static/favicon.svg"' in response.text
    assert '<html lang="pt-BR" data-theme="light">' in response.text
    assert '<script src="/static/theme-init.js"></script>' in response.text
    assert 'id="hqWall"' not in response.text
    assert 'id="placeholderCard"' not in response.text
    assert 'id="archetypesModal"' in response.text
    assert 'id="btnArchetypes"' in response.text
    assert 'id="btnTheme"' in response.text
    assert '<span id="themeLabel">Tema: Claro</span>' in response.text
    assert 'id="btnCopyLinkedin"' in response.text
    assert 'id="btnResetForm"' in response.text
    assert response.text.count('name="career_stage"') == 5
    assert response.text.count('name="work_style"') == 6
    assert "<select" not in response.text
    assert "heroArchetypeSummary" in response.text
    placeholders = re.findall(r'placeholder="([^"]*)"', response.text)
    assert placeholders
    assert all(len(placeholder) <= 45 for placeholder in placeholders)
    assert 'style="' not in response.text
    assert (
        "UCM - Ultimate Carreira Marvel | Projeto pessoal de portfólio | Código aberto (MIT) "
        "| Python, FastAPI e Google Gemini"
    ) in response.text


def test_health_check_and_security_headers(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-model-test")
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["persistence"] == "stateless"
    assert response.json()["ai_enabled"] is False
    assert response.json()["ai_model"] == "gemini-model-test"
    assert "script-src 'self'" in response.headers["Content-Security-Policy"]
    assert "img-src 'self' data:" in response.headers["Content-Security-Policy"]
    assert "'unsafe-inline'" not in response.headers["Content-Security-Policy"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Permissions-Policy"] == (
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    )


def test_production_health_check_sets_hsts_and_reports_ai_state(monkeypatch):
    monkeypatch.setenv("ENV", "production")
    monkeypatch.setenv("GEMINI_API_KEY", "configured-key")

    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["ai_enabled"] is True
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000"


def test_version_endpoint_returns_current_version():
    response = client.get("/api/v1/version")

    assert response.status_code == 200
    assert response.json() == {"version": main.__version__}


def test_health_check_reports_fallback_models_and_deduplicates(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-primary")
    monkeypatch.setenv("GEMINI_FALLBACK_MODELS", "gemini-primary, gemini-backup, gemini-backup")

    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "healthy",
        "persistence": "stateless",
        "ai_enabled": False,
        "ai_model": "gemini-primary",
        "ai_fallback_models": ["gemini-backup"],
    }


def test_hero_key_uses_strenum_string_serialization():
    assert str(HeroKey.IRON_MAN) == "IRON_MAN"
    assert HeroKey.IRON_MAN == "IRON_MAN"


def test_favicon_route_redirects_to_svg():
    redirect_response = client.get("/favicon.ico", follow_redirects=False)
    favicon_response = client.get("/static/favicon.svg")

    assert redirect_response.status_code == 307
    assert redirect_response.headers["location"] == "/static/favicon.svg"
    assert favicon_response.status_code == 200
    assert "image/svg+xml" in favicon_response.headers["content-type"]


def test_heroes_catalog_contains_archetype_summaries_and_image_urls():
    response = client.get("/api/v1/heroes")

    assert response.status_code == 200
    heroes = response.json()
    assert len(heroes) == len(HeroKey)
    assert {hero["hero_key"] for hero in heroes} == {hero.value for hero in HeroKey}
    for hero in heroes:
        catalog_entry = main.HERO_CATALOG[HeroKey(hero["hero_key"])]
        assert hero["hero_name"] == catalog_entry["hero_name"]
        assert hero["alter_ego"] == catalog_entry["alter_ego"]
        assert hero["archetype_summary"] == catalog_entry["archetype_summary"]
        assert hero["image_url"].startswith(f"/static/img/heroes/{hero['hero_key']}.")


def test_resolve_hero_image_url_prefers_raster_over_svg(tmp_path, monkeypatch):
    (tmp_path / "IRON_MAN.svg").write_text("<svg></svg>", encoding="utf-8")
    (tmp_path / "IRON_MAN.png").write_bytes(b"png")
    (tmp_path / "SPIDER_MAN.svg").write_text("<svg></svg>", encoding="utf-8")
    (tmp_path / "SPIDER_MAN.webp").write_bytes(b"webp")
    (tmp_path / "SPIDER_MAN.png").write_bytes(b"png")
    monkeypatch.setattr(main, "HEROES_IMAGE_DIRECTORY", tmp_path)

    assert main.resolve_hero_image_url(HeroKey.IRON_MAN) == "/static/img/heroes/IRON_MAN.png"
    assert main.resolve_hero_image_url(HeroKey.SPIDER_MAN) == "/static/img/heroes/SPIDER_MAN.webp"
    assert main.resolve_hero_image_url(HeroKey.BLACK_WIDOW) == "/static/img/heroes/BLACK_WIDOW.svg"


def test_hq_panels_endpoint_returns_empty_list_when_directory_has_no_panels(
    tmp_path, monkeypatch
):
    monkeypatch.setattr(main, "HQ_PANELS_DIRECTORY", tmp_path)

    response = client.get("/api/v1/hq-panels")

    assert response.status_code == 200
    assert response.json() == []


def test_hq_panels_endpoint_lists_supported_image_panels(tmp_path, monkeypatch):
    (tmp_path / "painel-02.webp").write_bytes(b"webp")
    (tmp_path / "painel-01.jpg").write_bytes(b"jpg")
    (tmp_path / "painel-03.png").write_bytes(b"png")
    (tmp_path / "painel-ignorado.txt").write_bytes(b"txt")
    (tmp_path / "outro-painel.webp").write_bytes(b"webp")
    monkeypatch.setattr(main, "HQ_PANELS_DIRECTORY", tmp_path)

    response = client.get("/api/v1/hq-panels")

    assert response.status_code == 200
    assert response.json() == [
        {"name": "painel-01.jpg", "url": "/static/img/hq/painel-01.jpg"},
        {"name": "painel-02.webp", "url": "/static/img/hq/painel-02.webp"},
        {"name": "painel-03.png", "url": "/static/img/hq/painel-03.png"},
    ]


def test_separated_frontend_assets_served():
    html_res = client.get("/")
    css_res = client.get("/static/styles.css")
    js_res = client.get("/static/app.js")
    theme_init_res = client.get("/static/theme-init.js")

    assert html_res.status_code == 200
    assert "text/html" in html_res.headers["content-type"]
    assert "/static/styles.css" in html_res.text
    assert "/static/app.js" in html_res.text

    assert css_res.status_code == 200
    assert "text/css" in css_res.headers["content-type"]

    assert js_res.status_code == 200
    assert any(
        mime in js_res.headers["content-type"]
        for mime in ("application/javascript", "text/javascript")
    )
    assert theme_init_res.status_code == 200
    assert any(
        mime in theme_init_res.headers["content-type"]
        for mime in ("application/javascript", "text/javascript")
    )


def test_rejects_missing_lgpd_consent():
    response = client.post(
        "/api/v1/match",
        json={
            **valid_profile_payload(),
            "lgpd_consent": False,
        },
    )
    assert response.status_code == 422


@patch("app.main.generate_ai_decision")
def test_successful_hero_match(mock_ai):
    mock_ai.return_value = (
        AIHeroDecision(
            hero_key=HeroKey.IRON_MAN,
            compatibility_score=95,
            trait_analysis="Perfil altamente orientado à resolução técnica com automação.",
            career_advice=(
                "Invista em arquitetura de sistemas distribuídos e lidere revisões de código."
            ),
            recommended_next_step=(
                "Containerize seus projetos principais e documente decisões arquiteturais."
            ),
        ),
        "ia",
    )

    response = client.post(
        "/api/v1/match",
        json={
            **valid_profile_payload(),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["hero_name"] == "Homem de Ferro"
    assert body["analysis_source"] == "ia"
    assert body["image_url"].startswith("/static/img/heroes/IRON_MAN.")


@pytest.mark.parametrize(
    "hero_key",
    [hero.value for hero in HeroKey],
)
def test_hero_assets_are_served(hero_key):
    image_url = main.resolve_hero_image_url(HeroKey(hero_key))
    response = client.get(image_url)

    assert response.status_code == 200
    assert any(
        mime in response.headers["content-type"]
        for mime in ("image/svg+xml", "image/webp", "image/png", "image/jpeg")
    )