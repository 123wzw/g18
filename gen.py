import sys
import os
import argparse
import base64
import asyncio

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "backend"))

from PIL import Image
from models.schemas import ControlNetType, PaletteType
from services.image_service import ImageService


def parse_args():
    parser = argparse.ArgumentParser(description="8-bit Pixel Art Generator - CLI Tool")
    parser.add_argument("--prompt", type=str, required=True, help="Text prompt for image generation")
    parser.add_argument("--sketch", type=str, default=None, help="Path to reference sketch image (PNG/JPG)")
    parser.add_argument("--controlnet", type=str, default="canny", choices=["canny", "lineart"], help="ControlNet type (default: canny)")
    parser.add_argument("--steps", type=int, default=None, help="Number of inference steps (default: 40)")
    parser.add_argument("--cfg", type=float, default=None, help="CFG guidance scale (default: 8.0)")
    parser.add_argument("--cn_scale", type=float, default=None, help="ControlNet conditioning scale (default: 0.7 canny / 0.85 lineart)")
    parser.add_argument("--lora_scale", type=float, default=None, help="LoRA weight scale (default: 0.85)")
    parser.add_argument("--palette", type=str, default="none",
                        choices=["none", "gameboy", "gameboy_pocket", "nes", "pico8", "cga", "c64"],
                        help="Color palette (default: none)")
    parser.add_argument("--animate", action="store_true", help="Generate frame sequence animation (GIF)")
    parser.add_argument("--frames", type=int, default=4, help="Number of animation frames (default: 4)")
    parser.add_argument("--output", type=str, default="output.png", help="Output file path (default: output.png, or output.gif if --animate)")
    parser.add_argument("--no-postprocess", action="store_true", help="Disable pixel alignment post-processing")
    return parser.parse_args()


async def main_async():
    args = parse_args()

    sketch_image = None
    if args.sketch:
        if not os.path.exists(args.sketch):
            print(f"Error: Sketch file not found: {args.sketch}")
            sys.exit(1)
        sketch_image = Image.open(args.sketch)
        print(f"Loaded sketch: {args.sketch}")

    service = ImageService()
    loop = asyncio.get_event_loop()
    service.set_event_loop(loop)

    print("Loading models (this may take a while on first run)...")
    service.load_models()
    print("Models loaded successfully!")

    default_steps = 40 if args.steps is None else args.steps
    default_cfg = 8.0 if args.cfg is None else args.cfg

    cn_type = ControlNetType(args.controlnet)
    default_cn_scale = 0.7 if cn_type == ControlNetType.canny else 0.85
    cn_scale = default_cn_scale if args.cn_scale is None else args.cn_scale

    pal_type = PaletteType(args.palette)

    print(f"Generating pixel art: prompt='{args.prompt}'")
    print(f"  controlnet={args.controlnet}, steps={default_steps}, cfg={default_cfg}")
    print(f"  cn_scale={cn_scale}, palette={args.palette}")
    if args.animate:
        print(f"  animation={args.animate}, frames={args.frames}")

    result = await service.generate_async(
        prompt=args.prompt,
        sketch=sketch_image,
        controlnet_type=cn_type,
        num_inference_steps=default_steps,
        guidance_scale=default_cfg,
        controlnet_conditioning_scale=cn_scale,
        palette_name=pal_type.value,
        animation_mode=args.animate,
        frame_count=args.frames,
    )

    if result["success"]:
        params = result["parameters"]
        is_animation = params.get("is_animation", False)

        if is_animation and result.get("gif_base64"):
            output_path = args.output
            if not output_path.endswith(".gif"):
                base = os.path.splitext(output_path)[0]
                output_path = base + ".gif"
            gif_data = base64.b64decode(result["gif_base64"])
            with open(output_path, "wb") as f:
                f.write(gif_data)
            print(f"\nGIF animation saved to: {output_path}")

            if result.get("frames_base64"):
                frames_dir = os.path.splitext(output_path)[0] + "_frames"
                os.makedirs(frames_dir, exist_ok=True)
                for i, frame_b64 in enumerate(result["frames_base64"]):
                    frame_data = base64.b64decode(frame_b64)
                    frame_path = os.path.join(frames_dir, f"frame_{i+1}.png")
                    with open(frame_path, "wb") as f:
                        f.write(frame_data)
                print(f"Individual frames saved to: {frames_dir}/")
        else:
            img_data = base64.b64decode(result["image_base64"])
            with open(args.output, "wb") as f:
                f.write(img_data)
            print(f"\nImage saved to: {args.output}")

        print("\nParameters used:")
        print(f"  controlnet={params['controlnet_type']}")
        print(f"  steps={params['num_inference_steps']}")
        print(f"  cfg={params['guidance_scale']}")
        print(f"  cn_scale={params['controlnet_conditioning_scale']}")
        print(f"  palette={params.get('palette', 'none')}")
        if params.get("is_animation"):
            print(f"  frames={params.get('frame_count', 'N/A')}")
            print(f"  frame_duration={params.get('frame_duration_ms', 'N/A')}ms")
        if params.get("lora_scale") is not None:
            print(f"  lora_scale={params['lora_scale']}")
        print(f"  postprocessed={params.get('postprocessed', 'N/A')}")
    else:
        print("Generation failed!")
        sys.exit(1)


def main():
    asyncio.run(main_async())


if __name__ == "__main__":
    main()
