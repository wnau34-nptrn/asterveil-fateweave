#!/usr/bin/env python3
"""Mira, Garran, Brann, Sefa, Toma, Corin and Cerise idle loops (LIFE-001 W1e, Claude, owner 2026-12-03
“ทำท่ายืนอีก 7 ตัวที่เหลือต่อเลย”).

Same tool and motion as W1c/W1d (incoming/ART-UNIT-ANIMATION-LIFE-001/w1c-trio-idle/tools/warp_idle_trio.py): only the
part masks (seed pixels of the LIFE-002 seeds) and the folders differ. Faces, eyes, hands, weapons and held props stay
outside every mask. Rebuild:

  python3 -I incoming/ART-UNIT-ANIMATION-LIFE-002/w1e-idle/tools/warp_idle_w1e.py [mira garran brann sefa toma corin cerise]
"""
import importlib.util, sys
from pathlib import Path

HERE = Path(__file__).resolve()
ROOT = HERE.parents[4]
spec = importlib.util.spec_from_file_location('trio', ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-001/w1c-trio-idle/tools/warp_idle_trio.py')
trio = importlib.util.module_from_spec(spec); spec.loader.exec_module(trio)

SPECS = {
    'mira': {'parts': [
        ('hair', (4.0, -1.0), None, [[(140, 204), (184, 204), (184, 300), (142, 300)]]),
        ('breath', (0, -4.0), None, [[(200, 212), (296, 212), (296, 244), (200, 244)]]),
        ('cape', (-6.0, 0), (260, 380), [[(44, 262), (140, 262), (140, 380), (48, 380)]]),
    ]},
    'garran': {'parts': [
        ('hair', (4.8, -2.2), None, [[(176, 68), (260, 54), (366, 74), (368, 110), (280, 106), (190, 112)]]),
        ('breath', (0, -4.0), None, [[(224, 226), (328, 226), (328, 256), (224, 256)]]),
        ('cloth', (5.0, 0), (170, 280), [[(36, 168), (86, 168), (86, 282), (40, 282)]]),
    ]},
    'brann': {'parts': [
        ('hair', (4.0, -2.2), None, [[(110, 46), (200, 36), (262, 52), (256, 88), (180, 86), (116, 92)]]),
        ('hair', (-3.0, -1.0), None, [[(52, 124), (108, 124), (108, 216), (54, 216)]]),
        ('breath', (0, -4.0), None, [[(44, 204), (140, 204), (140, 258), (44, 258)]]),
        ('cloth', (3.0, 0), (310, 420), [[(212, 302), (280, 302), (280, 420), (212, 420)]]),
    ]},
    'sefa': {'parts': [
        ('hair', (4.8, -2.2), None, [[(256, 50), (340, 40), (418, 60), (412, 106), (340, 104), (262, 110)]]),
        ('breath', (0, -4.0), None, [[(296, 204), (380, 204), (380, 238), (296, 238)]]),
        ('cloth', (-5.0, -1.0), None, [[(74, 112), (230, 112), (230, 194), (80, 194)]]),
        ('cloth', (3.0, 0), (282, 330), [[(222, 282), (280, 282), (280, 332), (222, 332)]]),
    ]},
    'toma': {'parts': [
        ('hair', (4.0, -2.2), None, [[(146, 44), (230, 34), (318, 50), (316, 90), (230, 86), (150, 92)]]),
        ('breath', (0, -4.0), None, [[(172, 192), (258, 192), (258, 228), (172, 228)]]),
        ('cloth', (4.0, 0), (320, 400), [[(244, 322), (356, 322), (356, 402), (244, 402)]]),
    ]},
    'corin': {'parts': [
        ('hair', (4.8, -2.2), None, [[(196, 62), (290, 48), (378, 66), (376, 106), (290, 100), (200, 108)]]),
        ('breath', (0, -4.0), None, [[(244, 216), (330, 216), (330, 246), (244, 246)]]),
        ('cloth', (4.0, 0), (300, 440), [[(234, 302), (326, 302), (326, 440), (234, 440)]]),
        ('cloth', (-5.0, 0), (340, 420), [[(84, 342), (200, 342), (200, 420), (88, 420)]]),
        ('cloth', (3.0, 0), (300, 400), [[(392, 300), (446, 300), (446, 400), (392, 400)]]),
    ]},
    'cerise': {'parts': [
        ('hair', (4.8, -2.2), None, [[(206, 44), (290, 36), (368, 54), (366, 100), (290, 96), (210, 102)]]),
        ('hair', (-4.0, 0), (200, 290), [[(150, 200), (200, 200), (200, 292), (152, 292)]]),
        ('breath', (0, -4.0), None, [[(242, 196), (338, 196), (338, 230), (242, 230)]]),
        ('cape', (-6.0, 0), (210, 430), [[(34, 204), (120, 204), (120, 432), (38, 432)]]),
        ('cape', (6.0, 0), (350, 430), [[(420, 352), (470, 352), (470, 432), (420, 432)]]),
        ('cloth', (4.0, 0), (320, 390), [[(134, 322), (398, 322), (398, 390), (138, 390)]]),
    ]},
}

trio.SPECS = SPECS
trio.PKG = ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-002'
trio.OUT = HERE.parents[1]
FRAMES, FRAME_MS, LAGS, phase_weight = trio.FRAMES, trio.FRAME_MS, trio.LAGS, trio.phase_weight

if __name__ == '__main__':
    for n in sys.argv[1:] or list(SPECS): trio.build(n)
