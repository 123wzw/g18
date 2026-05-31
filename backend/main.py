import sys
import os
import logging
import asyncio
import traceback
from typing import Optional
import json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image
import io

from models.schemas import (
    ControlNetType, PaletteType, GenerateResponse, HealthResponse,
    PaletteInfo, PaletteListResponse,
)
from services.image_service import image_service
from services.palettes import PALETTES, PALETTE_DISPLAY_NAMES

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="Pixel Art Generator", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)


@app.middleware("http")
async def error_handling_middleware(request: Request, call_next):
    try:
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response
    except HTTPException as he:
        logger.warning(f"HTTP exception: {he.detail}")
        return JSONResponse(
            status_code=he.status_code,
            content={"detail": str(he.detail)},
            headers={"Content-Type": "application/json", "X-Content-Type-Options": "nosniff"},
        )
    except Exception as e:
        logger.error(f"Unhandled exception in middleware: {e}")
        logger.error(traceback.format_exc())
        return JSONResponse(
            status_code=500,
            content={"detail": f"Internal server error: {type(e).__name__}"},
            headers={"Content-Type": "application/json", "X-Content-Type-Options": "nosniff"},
        )


@app.on_event("startup")
async def startup():
    loop = asyncio.get_event_loop()
    image_service.set_event_loop(loop)
    logger.info("Starting model loading in background...")
    import threading
    thread = threading.Thread(target=image_service.load_models, daemon=True)
    thread.start()


@app.get("/api/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        status="ok" if image_service.is_loaded else "loading",
        model_loaded=image_service.is_loaded,
        device=image_service.device,
    )


@app.get("/api/palettes", response_model=PaletteListResponse)
async def list_palettes():
    palette_list = []
    for pid, name in PALETTE_DISPLAY_NAMES.items():
        colors = PALETTES.get(pid)
        if pid == "none" or colors is None:
            palette_list.append(PaletteInfo(id=pid, name=name, color_count=0, preview_colors=[]))
        else:
            preview = [list(c) for c in colors[:8]]
            palette_list.append(PaletteInfo(id=pid, name=name, color_count=len(colors), preview_colors=preview))
    return PaletteListResponse(palettes=palette_list)


@app.post("/api/generate", response_model=GenerateResponse)
async def generate(
    prompt: str = Form(...),
    sketch: UploadFile = File(None),
    controlnet_type: str = Form("canny"),
    num_inference_steps: Optional[int] = Form(None),
    guidance_scale: Optional[float] = Form(None),
    controlnet_conditioning_scale: Optional[float] = Form(None),
    palette: str = Form("none"),
    animation_mode: bool = Form(False),
    frame_count: int = Form(4),
):
    if not image_service.is_loaded:
        raise HTTPException(status_code=503, detail="Model is still loading, please wait")

    try:
        cn_type = ControlNetType(controlnet_type)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid controlnet_type: {controlnet_type}. Use 'canny' or 'lineart'",
        )

    try:
        pal_type = PaletteType(palette)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid palette: {palette}. Available: none, gameboy, gameboy_pocket, nes, pico8, cga, c64",
        )

    sketch_image = None
    if sketch is not None:
        try:
            contents = await sketch.read()
            if not contents:
                raise ValueError("Empty file uploaded")
            sketch_image = Image.open(io.BytesIO(contents))
            sketch_image.verify()
            sketch_image = Image.open(io.BytesIO(contents))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid sketch image: {e}")

    if animation_mode and sketch_image is not None:
        logger.warning("Animation mode with sketch: sketch will be used as reference for all frames")

    default_steps = 40
    default_cfg = 8.0

    try:
        result = await image_service.generate_async(
            prompt=prompt,
            sketch=sketch_image,
            controlnet_type=cn_type,
            num_inference_steps=num_inference_steps if num_inference_steps is not None else default_steps,
            guidance_scale=guidance_scale if guidance_scale is not None else default_cfg,
            controlnet_conditioning_scale=controlnet_conditioning_scale,
            palette_name=pal_type.value,
            animation_mode=animation_mode,
            frame_count=frame_count,
        )
        return GenerateResponse(**result)
    except Exception as e:
        logger.error(f"Generation failed: {e}")
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=500,
            detail=f"Image generation failed: {type(e).__name__}",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, timeout_keep_alive=600)
