import io

from PIL import Image, ImageOps

MAX_INPUT_BYTES = 15_000_000  
MAX_SIDE = 1600               
TARGET_BYTES = 1_500_000      


def _to_rgb(img: Image.Image) -> Image.Image:
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        background = Image.new("RGB", img.size, (255, 255, 255))
        background.paste(img, mask=img.split()[-1])
        return background
    return img.convert("RGB")


def prepare_image(raw: bytes) -> bytes:
    if len(raw) > MAX_INPUT_BYTES:
        raise ValueError("FILE_TOO_LARGE")

    try:
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception as exc:
        raise ValueError("NOT_AN_IMAGE") from exc

    img = ImageOps.exif_transpose(img)
    img = _to_rgb(img)
    img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)

    for quality in (85, 75, 65, 55):
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=quality, optimize=True)
        if len(buf.getvalue()) <= TARGET_BYTES:
            return buf.getvalue()

  
    img.thumbnail((1100, 1100), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=60, optimize=True)
    return buf.getvalue()