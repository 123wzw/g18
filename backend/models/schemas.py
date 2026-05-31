from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class ControlNetType(str, Enum):
    canny = "canny"
    lineart = "lineart"


class PaletteType(str, Enum):
    none = "none"
    gameboy = "gameboy"
    gameboy_pocket = "gameboy_pocket"
    nes = "nes"
    pico8 = "pico8"
    cga = "cga"
    c64 = "c64"


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    controlnet_type: ControlNetType = ControlNetType.canny
    num_inference_steps: Optional[int] = Field(default=None, ge=10, le=150)
    guidance_scale: Optional[float] = Field(default=None, ge=1.0, le=30.0)
    controlnet_conditioning_scale: Optional[float] = Field(default=None, ge=0.0, le=2.0)
    palette: PaletteType = PaletteType.none
    animation_mode: bool = False
    frame_count: int = Field(default=4, ge=2, le=8)


class GenerateParameters(BaseModel):
    controlnet_type: str
    num_inference_steps: int
    guidance_scale: float
    controlnet_conditioning_scale: float
    lora_scale: Optional[float] = None
    palette: Optional[str] = "none"
    postprocessed: Optional[bool] = None
    is_animation: Optional[bool] = None
    frame_count: Optional[int] = None
    frame_duration_ms: Optional[int] = None


class GenerateResponse(BaseModel):
    success: bool
    image_base64: str
    gif_base64: Optional[str] = None
    frames_base64: Optional[List[str]] = None
    prompt: str
    parameters: GenerateParameters


class PaletteInfo(BaseModel):
    id: str
    name: str
    color_count: int
    preview_colors: List[List[int]]


class PaletteListResponse(BaseModel):
    palettes: List[PaletteInfo]


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    device: str
