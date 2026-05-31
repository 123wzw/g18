import io
import base64
import logging
import threading
import asyncio
from typing import Optional, List
from functools import partial

import torch
import numpy as np
from PIL import Image
from diffusers import StableDiffusionControlNetPipeline, ControlNetModel, EulerAncestralDiscreteScheduler
from controlnet_aux import CannyDetector, LineartDetector

from models.schemas import ControlNetType
from services.palettes import quantize_to_palette, apply_palette_to_grid, PALETTES, PALETTE_DISPLAY_NAMES

logger = logging.getLogger(__name__)

SD_MODEL_ID = "runwayml/stable-diffusion-v1-5"
PIXEL_LORA_ID = "stabilityai/sdxl"  # placeholder, user should replace with actual pixel LoRA
CONTROLNET_CANNY_ID = "lllyasviel/control_v11p_sd15_canny"
CONTROLNET_LINEART_ID = "lllyasviel/control_v11p_sd15_lineart"

PIXEL_STYLE_PREFIX = "masterpiece, best quality, pixel art, 8-bit, retro game style, low resolution, blocky pixels, sharp edges, aligned pixels, perfectly square pixels, "
PIXEL_STYLE_NEGATIVE = (
    "realistic, high resolution, smooth, gradient, photograph, 3d render, blurry, detailed, "
    "floating, defying gravity, floating objects, non-square pixels, distorted pixels, "
    "bad anatomy, bad proportions, extra limbs, missing limbs, malformed, mutated, "
    "jpeg artifacts, compression artifacts, noise, grain, uneven pixels, anti-aliasing, "
    "soft edges, out of frame, text, watermark, signature, deformed, ugly, "
    "cut off, cropped, asymmetric, lopsided, misaligned, "
    "depth of field, bokeh, motion blur, lens flare"
)

DEFAULT_CN_SCALE_CANNY = 0.7
DEFAULT_CN_SCALE_LINEART = 0.85
DEFAULT_LORA_SCALE = 0.85
TARGET_SIZE = 512
ANIMATION_FRAMES = 4
ANIMATION_FRAME_DURATION_MS = 200


def postprocess_pixel_alignment(
    image: Image.Image, palette_name: str = "none"
) -> Image.Image:
    if image.size != (TARGET_SIZE, TARGET_SIZE):
        image = image.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)

    small_size = (TARGET_SIZE // 8, TARGET_SIZE // 8)
    small = image.resize(small_size, Image.Resampling.NEAREST)

    if palette_name != "none" and palette_name in PALETTES and PALETTES[palette_name] is not None:
        palette = PALETTES[palette_name]
        num_colors = min(len(palette), 32)
        palette_img = Image.new("P", (1, 1))
        flat_palette = []
        for r, g, b in palette:
            flat_palette.extend([r, g, b])
        flat_palette.extend([0, 0, 0] * (256 - len(palette)))
        palette_img.putpalette(flat_palette)
        small_rgb = small.convert("RGB")
        quantized = small_rgb.quantize(palette=palette_img, dither=Image.Dither.NONE)
        small = quantized.convert("RGB")
    else:
        small = small.convert("P", palette=Image.Palette.ADAPTIVE, colors=32)
        small = small.convert("RGB")

    aligned = small.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.NEAREST)

    arr = np.array(aligned)
    block_size = 8
    h, w, _ = arr.shape

    if palette_name != "none" and palette_name in PALETTES and PALETTES[palette_name] is not None:
        palette_arr = np.array(PALETTES[palette_name], dtype=np.int32)
        for y in range(0, h, block_size):
            for x in range(0, w, block_size):
                block = arr[y:y + block_size, x:x + block_size]
                colors = block.reshape(-1, 3)
                distances = np.sqrt(
                    np.sum((colors[:, np.newaxis, :] - palette_arr[np.newaxis, :, :]) ** 2, axis=2)
                )
                votes = np.argmin(distances, axis=1)
                dominant_idx = np.bincount(votes).argmax()
                arr[y:y + block_size, x:x + block_size] = palette_arr[dominant_idx]
    else:
        for y in range(0, h, block_size):
            for x in range(0, w, block_size):
                block = arr[y:y + block_size, x:x + block_size]
                colors = block.reshape(-1, 3)
                colors_tuple = [tuple(c) for c in colors]
                dominant_color = max(set(colors_tuple), key=colors_tuple.count)
                arr[y:y + block_size, x:x + block_size] = dominant_color

    return Image.fromarray(arr)


def frames_to_gif(frames: List[Image.Image], duration_ms: int = ANIMATION_FRAME_DURATION_MS) -> bytes:
    buffer = io.BytesIO()
    frames[0].save(
        buffer,
        format="GIF",
        save_all=True,
        append_images=frames[1:],
        duration=duration_ms,
        loop=0,
        disposal=2,
    )
    buffer.seek(0)
    return buffer.getvalue()


class ImageService:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self._canny_pipe = None
        self._lineart_pipe = None
        self._canny_detector = None
        self._lineart_detector = None
        self._loaded = False
        self._generation_lock = threading.Lock()
        self._loop = None
        self._async_lock = None

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def set_event_loop(self, loop: asyncio.AbstractEventLoop):
        self._loop = loop
        self._async_lock = asyncio.Lock()

    def load_models(self):
        if self._loaded:
            return

        logger.info("Loading ControlNet Canny model...")
        controlnet_canny = ControlNetModel.from_pretrained(
            CONTROLNET_CANNY_ID, torch_dtype=self.dtype
        )

        logger.info("Loading ControlNet Lineart model...")
        controlnet_lineart = ControlNetModel.from_pretrained(
            CONTROLNET_LINEART_ID, torch_dtype=self.dtype
        )

        logger.info("Loading Stable Diffusion 1.5 pipeline with Canny ControlNet...")
        self._canny_pipe = StableDiffusionControlNetPipeline.from_pretrained(
            SD_MODEL_ID,
            controlnet=controlnet_canny,
            torch_dtype=self.dtype,
            safety_checker=None,
        )
        self._canny_pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(
            self._canny_pipe.scheduler.config
        )
        self._canny_pipe.to(self.device)

        logger.info("Loading Stable Diffusion 1.5 pipeline with Lineart ControlNet...")
        self._lineart_pipe = StableDiffusionControlNetPipeline.from_pretrained(
            SD_MODEL_ID,
            controlnet=controlnet_lineart,
            torch_dtype=self.dtype,
            safety_checker=None,
        )
        self._lineart_pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(
            self._lineart_pipe.scheduler.config
        )
        self._lineart_pipe.to(self.device)

        try:
            self._load_lora(self._canny_pipe)
            self._load_lora(self._lineart_pipe)
            self._canny_pipe.set_adapters(["pixel_lora"], adapter_weights=[DEFAULT_LORA_SCALE])
            self._lineart_pipe.set_adapters(["pixel_lora"], adapter_weights=[DEFAULT_LORA_SCALE])
            logger.info(f"Pixel art LoRA loaded with scale {DEFAULT_LORA_SCALE}")
        except Exception as e:
            logger.warning(f"LoRA loading skipped (not critical): {e}")

        logger.info("Loading ControlNet pre-processors...")
        self._canny_detector = CannyDetector()
        self._lineart_detector = LineartDetector()

        if self.device == "cuda":
            self._canny_pipe.enable_model_cpu_offload()
            self._lineart_pipe.enable_model_cpu_offload()

        self._canny_pipe.set_progress_bar_config(disable=True)
        self._lineart_pipe.set_progress_bar_config(disable=True)

        self._loaded = True
        logger.info(f"All models loaded on {self.device}")

    def _load_lora(self, pipe):
        try:
            pipe.load_lora_weights(PIXEL_LORA_ID, adapter_name="pixel_lora")
            logger.info("Pixel art LoRA loaded successfully")
        except Exception as e:
            logger.warning(f"Could not load pixel LoRA: {e}. Using base SD1.5 with pixel prompt prefix.")

    def _preprocess_sketch(self, image: Image.Image, controlnet_type: ControlNetType) -> Image.Image:
        image = image.convert("RGB")
        if image.size != (TARGET_SIZE, TARGET_SIZE):
            image = image.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)
        if controlnet_type == ControlNetType.canny:
            processed = self._canny_detector(image, low_threshold=80, high_threshold=160)
        else:
            processed = self._lineart_detector(image)
        return processed

    def _run_pipe(
        self,
        pipe,
        prompt: str,
        negative_prompt: str,
        num_inference_steps: int,
        guidance_scale: float,
        control_image: Optional[Image.Image],
        controlnet_conditioning_scale: float,
        generator: Optional[torch.Generator] = None,
    ) -> Image.Image:
        kwargs = dict(
            prompt=prompt,
            negative_prompt=negative_prompt,
            num_inference_steps=num_inference_steps,
            guidance_scale=guidance_scale,
            width=TARGET_SIZE,
            height=TARGET_SIZE,
        )
        if control_image is not None:
            kwargs["image"] = control_image
            kwargs["controlnet_conditioning_scale"] = controlnet_conditioning_scale
        if generator is not None:
            kwargs["generator"] = generator
        result = pipe(**kwargs)
        return result.images[0]

    def _generate_single_sync(
        self,
        prompt: str,
        sketch: Optional[Image.Image],
        controlnet_type: ControlNetType,
        num_inference_steps: int,
        guidance_scale: float,
        controlnet_conditioning_scale: float,
        palette_name: str,
    ) -> dict:
        with self._generation_lock:
            full_prompt = PIXEL_STYLE_PREFIX + prompt
            if palette_name != "none" and palette_name in PALETTE_DISPLAY_NAMES:
                full_prompt += f"limited color palette, {PALETTE_DISPLAY_NAMES.get(palette_name, '')} color scheme, "

            pipe = self._canny_pipe if controlnet_type == ControlNetType.canny else self._lineart_pipe

            if sketch is not None:
                control_image = self._preprocess_sketch(sketch, controlnet_type)
            else:
                blank = Image.new("RGB", (TARGET_SIZE, TARGET_SIZE), (255, 255, 255))
                control_image = self._preprocess_sketch(blank, controlnet_type)

            actual_cn_scale = controlnet_conditioning_scale if sketch is not None else 0.0

            logger.info(
                f"Generating single image: prompt='{prompt}', palette={palette_name}, "
                f"controlnet={controlnet_type.value}, steps={num_inference_steps}"
            )

            generated_image = self._run_pipe(
                pipe, full_prompt, PIXEL_STYLE_NEGATIVE,
                num_inference_steps, guidance_scale,
                control_image, actual_cn_scale,
            )

            logger.info(f"Applying pixel alignment with palette '{palette_name}'...")
            aligned_image = postprocess_pixel_alignment(generated_image, palette_name)

            buffered = io.BytesIO()
            aligned_image.save(buffered, format="PNG")
            img_base64 = base64.b64encode(buffered.getvalue()).decode("utf-8")

            return {
                "success": True,
                "image_base64": img_base64,
                "prompt": prompt,
                "parameters": {
                    "controlnet_type": controlnet_type.value,
                    "num_inference_steps": num_inference_steps,
                    "guidance_scale": guidance_scale,
                    "controlnet_conditioning_scale": actual_cn_scale,
                    "lora_scale": DEFAULT_LORA_SCALE,
                    "palette": palette_name,
                    "postprocessed": True,
                    "is_animation": False,
                },
            }

    def _generate_animation_sync(
        self,
        prompt: str,
        controlnet_type: ControlNetType,
        num_inference_steps: int,
        guidance_scale: float,
        controlnet_conditioning_scale: float,
        palette_name: str,
        frame_count: int,
    ) -> dict:
        with self._generation_lock:
            pipe = self._canny_pipe if controlnet_type == ControlNetType.canny else self._lineart_pipe

            base_seed = torch.randint(0, 2**32, (1,)).item()

            frame_descriptions = [
                f"frame 1 of {frame_count}, beginning pose, start of action, ",
                f"frame 2 of {frame_count}, early motion, slight movement, ",
                f"frame 3 of {frame_count}, mid motion, active pose, peak action, ",
                f"frame 4 of {frame_count}, ending pose, completion of action, ",
            ]

            frames: List[Image.Image] = []
            frame_base64_list: List[str] = []

            blank = Image.new("RGB", (TARGET_SIZE, TARGET_SIZE), (255, 255, 255))
            control_image = self._preprocess_sketch(blank, controlnet_type)

            actual_cn_scale = controlnet_conditioning_scale if controlnet_conditioning_scale > 0 else 0.0

            for i in range(frame_count):
                frame_desc = frame_descriptions[i] if i < len(frame_descriptions) else f"frame {i+1} of {frame_count}, "
                full_prompt = PIXEL_STYLE_PREFIX + frame_desc + prompt
                if palette_name != "none" and palette_name in PALETTE_DISPLAY_NAMES:
                    full_prompt += f", limited color palette, {PALETTE_DISPLAY_NAMES.get(palette_name, '')} color scheme"
                    full_prompt += ", sprite sheet style, consistent character, same character design across frames"

                generator = torch.Generator(device="cpu").manual_seed(base_seed + i)

                logger.info(f"Generating animation frame {i+1}/{frame_count}...")

                generated_frame = self._run_pipe(
                    pipe, full_prompt, PIXEL_STYLE_NEGATIVE,
                    num_inference_steps, guidance_scale,
                    control_image, actual_cn_scale,
                    generator=generator,
                )

                aligned_frame = postprocess_pixel_alignment(generated_frame, palette_name)
                frames.append(aligned_frame)

                frame_buffer = io.BytesIO()
                aligned_frame.save(frame_buffer, format="PNG")
                frame_base64_list.append(base64.b64encode(frame_buffer.getvalue()).decode("utf-8"))

            logger.info("Composing GIF animation...")
            gif_bytes = frames_to_gif(frames)
            gif_base64 = base64.b64encode(gif_bytes).decode("utf-8")

            first_frame_buffer = io.BytesIO()
            frames[0].save(first_frame_buffer, format="PNG")
            first_frame_base64 = base64.b64encode(first_frame_buffer.getvalue()).decode("utf-8")

            return {
                "success": True,
                "image_base64": first_frame_base64,
                "gif_base64": gif_base64,
                "frames_base64": frame_base64_list,
                "prompt": prompt,
                "parameters": {
                    "controlnet_type": controlnet_type.value,
                    "num_inference_steps": num_inference_steps,
                    "guidance_scale": guidance_scale,
                    "controlnet_conditioning_scale": actual_cn_scale,
                    "lora_scale": DEFAULT_LORA_SCALE,
                    "palette": palette_name,
                    "postprocessed": True,
                    "is_animation": True,
                    "frame_count": frame_count,
                    "frame_duration_ms": ANIMATION_FRAME_DURATION_MS,
                },
            }

    async def generate_async(
        self,
        prompt: str,
        sketch: Optional[Image.Image] = None,
        controlnet_type: ControlNetType = ControlNetType.canny,
        num_inference_steps: int = 40,
        guidance_scale: float = 8.0,
        controlnet_conditioning_scale: Optional[float] = None,
        palette_name: str = "none",
        animation_mode: bool = False,
        frame_count: int = ANIMATION_FRAMES,
    ) -> dict:
        if not self._loaded:
            raise RuntimeError("Models not loaded")

        if self._async_lock is None:
            raise RuntimeError("Event loop not set")

        if controlnet_conditioning_scale is None:
            controlnet_conditioning_scale = (
                DEFAULT_CN_SCALE_CANNY
                if controlnet_type == ControlNetType.canny
                else DEFAULT_CN_SCALE_LINEART
            )

        async with self._async_lock:
            loop = asyncio.get_event_loop()

            if animation_mode:
                result = await loop.run_in_executor(
                    None,
                    partial(
                        self._generate_animation_sync,
                        prompt=prompt,
                        controlnet_type=controlnet_type,
                        num_inference_steps=num_inference_steps,
                        guidance_scale=guidance_scale,
                        controlnet_conditioning_scale=controlnet_conditioning_scale,
                        palette_name=palette_name,
                        frame_count=frame_count,
                    ),
                )
            else:
                result = await loop.run_in_executor(
                    None,
                    partial(
                        self._generate_single_sync,
                        prompt=prompt,
                        sketch=sketch,
                        controlnet_type=controlnet_type,
                        num_inference_steps=num_inference_steps,
                        guidance_scale=guidance_scale,
                        controlnet_conditioning_scale=controlnet_conditioning_scale,
                        palette_name=palette_name,
                    ),
                )
            return result


image_service = ImageService()
