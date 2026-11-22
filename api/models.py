from typing import Literal

from pydantic import BaseModel, Field, model_validator

class ModuleUpdate(BaseModel):
    enabled: bool

class ReactionRole(BaseModel):
    channel_id: str
    message_id: str
    emoji: str
    role_id: str

class AutoRole(BaseModel):
    role_id: str

class Honeypot(BaseModel):
    channel_id: str
    action: Literal["kick", "ban"]
    message: str | None = Field(default=None, max_length=2000)
    delete_seconds: int = Field(default=3600, ge=0, le=604800)

class LevelSettings(BaseModel):
    xp_min: int = Field(default=15, ge=0)
    xp_max: int = Field(default=25, ge=0)
    cooldown: int = Field(default=60, ge=0, le=3600)
    curve_a: int = Field(default=5, ge=0)
    curve_b: int = Field(default=50, ge=0)
    announce_channel_id: str | None = None

    @model_validator(mode="after")
    def check_ranges(self):
        if self.xp_min > self.xp_max:
            raise ValueError("xp_min must be <= xp_max")
        if self.curve_a + self.curve_b == 0:
            raise ValueError("curve_a and curve_b can't both be 0")
        return self

class SendMessage(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
