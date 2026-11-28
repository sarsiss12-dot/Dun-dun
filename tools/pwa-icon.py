import math
import struct
import zlib
from pathlib import Path

def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

for size in (192, 512):
    pixels = bytearray()
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            px, py = (x + .5) / size - .5, (y + .5) / size - .5
            radius = math.hypot(px, py)
            glow = max(0, 1 - radius * 2)
            base = (int(15 + 21 * glow), int(19 + 14 * glow), int(26 + 14 * glow))
            band = abs(radius - .284) < .012 or abs(abs(px) + abs(py) - .225) < .011
            blade = abs(px) < .015 and -.183 < py < .155 or abs(py - .054) < .014 and abs(px) < .095
            pixels.extend((210, 165, 103) if band or blade else base)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    Path(f'public/abyss-{size}.png').write_bytes(png + chunk(b'IDAT', zlib.compress(pixels)) + chunk(b'IEND', b''))
