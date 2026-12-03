"""Add build animations and fade transitions to the generated deck.

pptxgenjs cannot write animations, so build-deck.js names shapes "a-01",
"a-02", ... ("a-03-w" wipes in from the left; "a-03-s2" lands two beats into its step). This script turns each
slide's names into one sequence that starts by itself when the slide appears:
every shape in a step appears together, and the steps play in order.
Every slide also gets a short fade transition.

    python3 animate.py ConvoTrainer-FYP-Presentation.pptx
"""

import re
import sys
import zipfile
from collections import OrderedDict

STEP_MS = 450  # gap between steps
LAST_PRESENTED = 11  # slides after this are Q&A backups
BEAT_MS = 140  # gap between beats inside a step (dots popping in one by one)
FADE_MS = 400
WIPE_MS = 550

TRANSITION = '<p:transition spd="med"><p:fade/></p:transition>'


def effect(ctn, spid, wipe, delay):
    """One entrance effect: make visible, then fade or wipe in."""
    ids = [next(ctn) for _ in range(3)]
    dur = WIPE_MS if wipe else FADE_MS
    preset, subtype, flt = ("22", "8", "wipe(left)") if wipe else ("10", "0", "fade")
    return (
        f'<p:par><p:cTn id="{ids[0]}" presetID="{preset}" presetClass="entr" presetSubtype="{subtype}" '
        f'fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
        f'<p:set><p:cBhvr><p:cTn id="{ids[1]}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
        f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
        f'</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
        f'<p:animEffect transition="in" filter="{flt}"><p:cBhvr><p:cTn id="{ids[2]}" dur="{dur}"/>'
        f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>'
        f"</p:childTnLst></p:cTn></p:par>"
    )


def timing(steps):
    """steps: OrderedDict name -> [(spid, wipe, beat)]. A step starts after the
    previous one's last beat; a beat (-sN) offsets a shape within its step."""
    counter = iter(range(5, 10_000))
    effects = []
    start = 0
    for shapes in steps.values():
        for spid, wipe, beat in shapes:
            effects.append(effect(counter, spid, wipe, start + beat * BEAT_MS))
        start += STEP_MS + max(b for _, _, b in shapes) * BEAT_MS
    return (
        '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
        '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
        '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>'
        '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
        '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + "".join(effects)
        + "</p:childTnLst></p:cTn></p:par>"
        "</p:childTnLst></p:cTn></p:par>"
        "</p:childTnLst></p:cTn>"
        '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
        '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
        "</p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>"
    )


def process(xml):
    shapes = re.findall(r'<p:cNvPr id="(\d+)" name="(a-\d\d)(-w)?(?:-s(\d+))?"', xml)
    insert = TRANSITION
    if shapes:
        steps = OrderedDict()
        for spid, name, wipe, beat in sorted(shapes, key=lambda t: (t[1], int(t[3] or 0), int(t[0]))):
            steps.setdefault(name, []).append((spid, bool(wipe), int(beat or 0)))
        insert += timing(steps)
    xml = re.sub(r"<p:transition.*?</p:transition>|<p:timing>.*?</p:timing>", "", xml, flags=re.S)
    return xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + insert, 1), len(shapes)


def main(path):
    with zipfile.ZipFile(path) as z:
        items = [(i, z.read(i.filename)) for i in z.infolist()]
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as out:
        for info, data in items:
            if re.fullmatch(r"ppt/slides/slide\d+\.xml", info.filename):
                xml, n = process(data.decode("utf8"))
                # Backups (after the last presented slide) are hidden: kept for Q&A, skipped in the slideshow.
                if int(re.search(r"(\d+)", info.filename.split("/")[-1]).group(1)) > LAST_PRESENTED:
                    xml = re.sub(r"<p:sld(?![A-Za-z])((?:(?!>).)*?)\s+show=\"0\"", r"<p:sld\1", xml, count=1)
                    xml = xml.replace("<p:sld ", '<p:sld show="0" ', 1)
                if n:
                    print(f"{info.filename}: {n} animated shapes")
                data = xml.encode("utf8")
            out.writestr(info, data)


if __name__ == "__main__":
    main(sys.argv[1])
