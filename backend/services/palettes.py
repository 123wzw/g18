import numpy as np
from PIL import Image
from typing import List, Tuple, Optional

GAMEBOY_PALETTE: List[Tuple[int, int, int]] = [
    (15, 56, 15),
    (48, 98, 48),
    (139, 172, 15),
    (155, 188, 15),
]

GAMEBOY_POCKET_PALETTE: List[Tuple[int, int, int]] = [
    (0, 16, 0),
    (50, 82, 50),
    (103, 138, 103),
    (154, 186, 154),
]

NES_PALETTE: List[Tuple[int, int, int]] = [
    (124, 124, 124), (0, 0, 252), (0, 0, 188), (68, 40, 188),
    (148, 0, 132), (168, 0, 32), (168, 16, 0), (136, 20, 0),
    (80, 48, 0), (0, 120, 0), (0, 104, 0), (0, 88, 0),
    (0, 64, 88), (0, 0, 0), (0, 0, 0), (0, 0, 0),
    (188, 188, 188), (0, 120, 248), (0, 88, 248), (104, 68, 252),
    (216, 0, 204), (228, 0, 88), (248, 56, 0), (228, 92, 16),
    (172, 124, 0), (0, 184, 0), (0, 168, 0), (0, 168, 68),
    (0, 136, 136), (0, 0, 0), (0, 0, 0), (0, 0, 0),
    (248, 248, 248), (60, 188, 252), (104, 136, 252), (152, 120, 248),
    (248, 120, 248), (248, 88, 152), (248, 120, 88), (252, 160, 68),
    (248, 184, 0), (184, 248, 24), (88, 216, 84), (88, 248, 152),
    (0, 232, 216), (120, 120, 120), (0, 0, 0), (0, 0, 0),
    (252, 252, 252), (164, 228, 252), (184, 184, 248), (216, 184, 248),
    (248, 184, 248), (248, 164, 192), (240, 208, 176), (252, 224, 168),
    (248, 216, 120), (216, 248, 120), (184, 248, 184), (184, 248, 216),
    (0, 252, 252), (248, 216, 248), (0, 0, 0), (0, 0, 0),
]

PICO8_PALETTE: List[Tuple[int, int, int]] = [
    (0, 0, 0), (29, 43, 83), (126, 37, 83), (0, 135, 81),
    (171, 82, 54), (95, 87, 79), (194, 195, 199), (255, 241, 232),
    (255, 0, 77), (255, 163, 0), (255, 236, 39), (0, 228, 54),
    (41, 173, 255), (131, 118, 156), (255, 119, 168), (255, 204, 170),
]

CGA_PALETTE: List[Tuple[int, int, int]] = [
    (0, 0, 0), (0, 0, 170), (0, 170, 0), (0, 170, 170),
    (170, 0, 0), (170, 0, 170), (170, 85, 0), (170, 170, 170),
    (85, 85, 85), (85, 85, 255), (85, 255, 85), (85, 255, 255),
    (255, 85, 85), (255, 85, 255), (255, 255, 85), (255, 255, 255),
]

COMMODORE64_PALETTE: List[Tuple[int, int, int]] = [
    (0, 0, 0), (255, 255, 255), (136, 0, 0), (170, 255, 238),
    (204, 68, 204), (0, 204, 85), (0, 0, 170), (238, 238, 119),
    (221, 136, 85), (102, 68, 0), (255, 119, 119), (51, 51, 51),
    (119, 119, 119), (170, 255, 102), (0, 136, 255), (187, 187, 187),
]

PALETTES = {
    "none": None,
    "gameboy": GAMEBOY_PALETTE,
    "gameboy_pocket": GAMEBOY_POCKET_PALETTE,
    "nes": NES_PALETTE,
    "pico8": PICO8_PALETTE,
    "cga": CGA_PALETTE,
    "c64": COMMODORE64_PALETTE,
}

PALETTE_DISPLAY_NAMES = {
    "none": "Unlimited",
    "gameboy": "Game Boy (4 colors)",
    "gameboy_pocket": "Game Boy Pocket (4 colors)",
    "nes": "NES (54 colors)",
    "pico8": "PICO-8 (16 colors)",
    "cga": "CGA (16 colors)",
    "c64": "Commodore 64 (16 colors)",
}


def find_nearest_palette_color(
    pixel: np.ndarray, palette: List[Tuple[int, int, int]]
) -> Tuple[int, int, int]:
    palette_arr = np.array(palette, dtype=np.int32)
    distances = np.sqrt(np.sum((palette_arr - pixel) ** 2, axis=1))
    nearest_idx = np.argmin(distances)
    return tuple(palette_arr[nearest_idx].tolist())


def quantize_to_palette(
    image: Image.Image, palette_name: str
) -> Image.Image:
    if palette_name == "none" or palette_name not in PALETTES or PALETTES[palette_name] is None:
        return image

    palette = PALETTES[palette_name]
    palette_arr = np.array(palette, dtype=np.int32)

    arr = np.array(image, dtype=np.int32)
    original_shape = arr.shape
    flat = arr.reshape(-1, 3)

    distances = np.sqrt(
        np.sum((flat[:, np.newaxis, :] - palette_arr[np.newaxis, :, :]) ** 2, axis=2)
    )
    nearest_indices = np.argmin(distances, axis=1)
    quantized = palette_arr[nearest_indices].reshape(original_shape)

    return Image.fromarray(quantized.astype(np.uint8))


def apply_palette_to_grid(
    image: Image.Image, palette_name: str, block_size: int = 8
) -> Image.Image:
    if palette_name == "none" or palette_name not in PALETTES or PALETTES[palette_name] is None:
        return image

    palette = PALETTES[palette_name]
    palette_arr = np.array(palette, dtype=np.int32)

    arr = np.array(image, dtype=np.int32)
    h, w, _ = arr.shape

    for y in range(0, h, block_size):
        for x in range(0, w, block_size):
            block = arr[y:y + block_size, x:x + block_size]
            colors = block.reshape(-1, 3)

            distances = np.sqrt(
                np.sum((colors[:, np.newaxis, :] - palette_arr[np.newaxis, :, :]) ** 2, axis=2)
            )
            votes = np.argmin(distances, axis=1)
            dominant_idx = np.bincount(votes).argmax()
            dominant_color = palette_arr[dominant_idx]

            arr[y:y + block_size, x:x + block_size] = dominant_color

    return Image.fromarray(arr.astype(np.uint8))
