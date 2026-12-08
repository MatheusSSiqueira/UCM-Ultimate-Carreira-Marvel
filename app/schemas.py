import re
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class HeroKey(StrEnum):
    IRON_MAN = "IRON_MAN"
    CAPTAIN_AMERICA = "CAPTAIN_AMERICA"
    BLACK_PANTHER = "BLACK_PANTHER"
    DOCTOR_STRANGE = "DOCTOR_STRANGE"
    BLACK_WIDOW = "BLACK_WIDOW"
    SPIDER_MAN = "SPIDER_MAN"


class UserProfileRequest(BaseModel):
    career_stage: str = Field(
        default="Em desenvolvimento profissional",
        min_length=3,
        max_length=80,
    )
    work_style: str = Field(..., min_length=3, max_length=120)
    main_skill: str = Field(..., min_length=3, max_length=120)
    biggest_challenge: str = Field(..., min_length=3, max_length=200)
    career_goal: str = Field(..., min_length=3, max_length=200)
    lgpd_consent: bool = Field(...)

    @field_validator(
        "career_stage", "work_style", "main_skill", "biggest_challenge", "career_goal"
    )
    @classmethod
    def sanitize_control_characters(cls, value: str) -> str:
        cleaned = re.sub(r"[\x00-\x1f\x7f-\x9f]", " ", value).strip()
        cleaned = re.sub(r"\s+", " ", cleaned)
        if len(cleaned) < 3:
            raise ValueError("O campo deve conter pelo menos 3 caracteres válidos.")
        return cleaned

    @field_validator("lgpd_consent")
    @classmethod
    def must_accept_privacy_terms(cls, value: bool) -> bool:
        if not value:
            raise ValueError("A autorização para o processamento temporário é obrigatória.")
        return value


class AIHeroDecision(BaseModel):
    hero_key: HeroKey
    compatibility_score: int = Field(..., ge=65, le=100)
    trait_analysis: str = Field(..., max_length=450)
    career_advice: str = Field(..., max_length=500)
    recommended_next_step: str = Field(..., max_length=250)


class HeroMatchResponse(BaseModel):
    hero_key: HeroKey
    hero_name: str
    alter_ego: str
    image_url: str
    compatibility_score: int
    trait_analysis: str
    career_advice: str
    recommended_next_step: str
    privacy_notice: str
    analysis_source: Literal["ia", "regras"]


class HeroCatalogEntry(BaseModel):
    hero_key: HeroKey
    hero_name: str
    alter_ego: str
    image_url: str
    archetype_summary: str


class HealthResponse(BaseModel):
    status: Literal["healthy"]
    persistence: Literal["stateless"]
    ai_enabled: bool
    ai_model: str
    ai_fallback_models: list[str]


class VersionResponse(BaseModel):
    version: str