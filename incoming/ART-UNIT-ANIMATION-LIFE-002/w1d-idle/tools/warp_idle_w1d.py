#!/usr/bin/env python3
"""Lio, Kael, Wynne and Astrid idle loops (LIFE-001 W1d, Claude, owner 2026-12-03 “ท่ายืนแบบดัดภาพของตัวอื่น”).

Same tool and motion as W1c (incoming/ART-UNIT-ANIMATION-LIFE-001/w1c-trio-idle/tools/warp_idle_trio.py): only the part
masks (seed pixels, drawn from the LIFE-002 seeds) and the folders differ. Faces, eyes, hands and props stay outside every
mask. Rebuild:

  python3 -I incoming/ART-UNIT-ANIMATION-LIFE-002/w1d-idle/tools/warp_idle_w1d.py [lio kael wynne astrid]
"""
import importlib.util, sys
from pathlib import Path

HERE = Path(__file__).resolve()
ROOT = HERE.parents[4]
spec = importlib.util.spec_from_file_location('trio', ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-001/w1c-trio-idle/tools/warp_idle_trio.py')
trio = importlib.util.module_from_spec(spec); spec.loader.exec_module(trio)

SPECS = {
    'lio': {'parts': [
        ('hair', (4.8, -2.2), None, [[(160, 50), (250, 36), (350, 50), (372, 96), (300, 100), (220, 104), (166, 104)],
                                     [(126, 140), (180, 136), (186, 246), (130, 250)]]),
        ('breath', (0, -4.0), None, [[(190, 228), (300, 228), (300, 262), (190, 262)]]),
        ('cape', (-6.0, 0), (310, 410), [[(44, 318), (150, 318), (150, 410), (50, 410)]]),
        ('cape', (6.0, 0), (330, 410), [[(380, 336), (462, 336), (462, 410), (380, 410)]]),
        ('cloth', (4.0, 0), (262, 300), [[(440, 262), (476, 262), (476, 306), (440, 306)]]),
    ]},
    'kael': {'parts': [
        ('hair', (4.8, -2.2), None, [[(176, 40), (250, 34), (350, 70), (356, 104), (280, 104), (190, 108)],
                                     [(326, 110), (356, 110), (356, 172), (330, 172)]]),
        ('breath', (0, -4.0), None, [[(196, 204), (308, 204), (308, 240), (196, 240)]]),
        ('cloth', (4.0, 0), (300, 410), [[(178, 300), (282, 300), (282, 416), (178, 416)]]),
    ]},
    'wynne': {'parts': [
        ('hair', (4.0, -1.5), None, [[(326, 66), (354, 66), (354, 136), (328, 136)]]),
        ('breath', (0, -3.0), None, [[(196, 212), (246, 212), (246, 246), (196, 246)]]),
        ('cloth', (4.0, 0), (150, 290), [[(122, 150), (170, 150), (170, 292), (122, 292)]]),
        ('cloth', (4.0, 0), (160, 310), [[(352, 160), (410, 160), (410, 310), (352, 310)]]),
        ('cape', (-5.0, 0), (350, 424), [[(98, 350), (200, 350), (200, 424), (98, 424)]]),
        ('cape', (5.0, 0), (350, 424), [[(330, 350), (410, 350), (410, 424), (330, 424)]]),
    ]},
    'astrid': {'parts': [
        ('hair', (4.8, -2.2), None, [[(168, 56), (250, 46), (334, 66), (330, 116), (250, 112), (172, 118)],
                                     [(150, 126), (194, 126), (194, 200), (152, 200)],
                                     [(318, 122), (340, 122), (340, 184), (320, 184)]]),
        ('breath', (0, -4.0), None, [[(200, 220), (310, 220), (310, 250), (200, 250)]]),
        ('cape', (-6.0, 0), (300, 440), [[(96, 300), (172, 300), (172, 450), (100, 450)]]),
        ('cape', (6.0, 0), (320, 420), [[(300, 320), (368, 320), (368, 420), (300, 420)]]),
    ]},
}

trio.SPECS = SPECS
trio.PKG = ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-002'
trio.OUT = HERE.parents[1]
FRAMES, FRAME_MS, LAGS, phase_weight = trio.FRAMES, trio.FRAME_MS, trio.LAGS, trio.phase_weight

if __name__ == '__main__':
    for n in sys.argv[1:] or list(SPECS): trio.build(n)
