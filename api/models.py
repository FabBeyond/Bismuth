from typing import Literal

from pydantic import BaseModel, Field, model_validator

class ModuleUpdate(BaseModel):
    enabled: bool

class ReactionRole(BaseModel):
    channel_id: str = Field(pattern=r"^\d{17,20}$")
    message_id: str = Field(pattern=r"^\d{17,20}$")
    emoji: str
    role_id: str = Field(pattern=r"^\d{17,20}$")

class AutoRole(BaseModel):
    role_id: str = Field(pattern=r"^\d{17,20}$")

class Honeypot(BaseModel):
    channel_id: str = Field(pattern=r"^\d{17,20}$")
    action: Literal["kick", "ban"]
    message: str | None = Field(default=None, max_length=2000)
    delete_seconds: int = Field(default=3600, ge=0, le=604800)

class LevelSettings(BaseModel):
    xp_min: int = Field(default=15, ge=0)
    xp_max: int = Field(default=25, ge=0)
    cooldown: int = Field(default=60, ge=0, le=3600)
    curve_type: Literal["linear", "quadratic"] = "quadratic"
    curve_params: dict = Field(default_factory=lambda: {"a": 5, "b": 50})
    announce_channel_id: str | None = Field(pattern=r"^\d{17,20}$", default=None)

    @model_validator(mode="after")
    def check_ranges(self):
        if self.xp_min > self.xp_max:
            raise ValueError("xp_min must be <= xp_max")
        params = CURVE_PARAMS[self.curve_type].model_validate(self.curve_params)
        self.curve_params = params.model_dump()

        return self

class LinearParams(BaseModel):
    xp_per_level: int = Field(gt=0)

class QuadraticParams(BaseModel):
    a: int = Field(ge=0)
    b: int = Field(ge=0)

    @model_validator(mode="after")
    def check_ranges(self):
        if self.a + self.b == 0:
            raise ValueError("curve_a and curve_b can't both be 0")
        return self

class LevelReward(BaseModel):
    level: int = Field(ge=1)
    role_id: int = Field(pattern=r"^\d{17,20}$")

class ActionMessage(BaseModel):
    action: Literal["join", "leave", "boost", "new_emoji", "update_emoji", "delete_emoji", "new_sticker", "update_sticker", "delete_sticker", "new_soundboard", "update_soundboard", "delete_soundboard", "icon_change", "name_change", "banner_change"]
    message: str = Field(min_length=1, max_length=2000)
    channel_id: str = Field(pattern=r"^\d{17,20}$")

CURVE_PARAMS = {"linear": LinearParams, "quadratic": QuadraticParams}

class SendMessage(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
