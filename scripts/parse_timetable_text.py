"""Best-effort parser for the text layer of the DIT teaching timetable PDF.

The text layer loses the grid, so this rebuilds it with a column-filling sweep:
fragments are read top to bottom, left to right; every free slot marker ("---"
or "-x-") closes the cell above it in its column, and session blocks are placed
in the leftmost column that can take them.
"""
import json
import re
import sys
from collections import Counter, defaultdict

SRC = sys.argv[1]
OUT = sys.argv[2]

SLOTS = [f"{h:02d}:00-{h + 1:02d}:00" for h in range(7, 21)]
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]

DEPT = r"(MASTERS-?(?:SE|CS|MM|ETE)|MASTERS|CIVIL|Mech|ETE|GS|CS|EE|LS)"
CODE_RE = re.compile(
    r"\(\s*([A-Z]{2,5})\s*(\d{5})\s*\)\s*(?:-?\s*\(?([LPlp])\)?(?![a-z]))?\s*(?:" + DEPT + r"(?![a-z]))?"
)
DASH_CODE_RE = re.compile(r"\s-\s([A-Z]{2,5})\s?(\d{5})\s+" + DEPT + r"\b")
VENUE_RE = re.compile(
    r"(Rafic-\s*F\d-\d+\s*\((?:[^()]|\([^()]*\))*\)"
    r"|CEITT\d-C\d+|TT\d*-[A-Za-z0-9]+|R\d-\d|RG\d|W\d+-\d|W\d+[A-Z]?|F\d-\d+|L\d+|[A-D]\d{1,2}|LAB\s?\d+)"
    r"(?=\s|$)"
)
GROUPS_RE = re.compile(r"((?:[A-Z]{2,5}\d{2}[A-Z]*(?:-\d)?,\s*)+[A-Z]{2,5}\d{2}[A-Z]*(?:-\d)?)")
TIME_RE = re.compile(r"(\d{2}:00-\d{2}:00)")


def split_pages(text):
    pages = text.split("REVISED FINAL - STARTING")
    return [p for p in pages if "DAR ES SALAAM" in p]


def page_group(lines):
    for i, l in enumerate(lines):
        if l.startswith("DAR ES SALAAM"):
            for c in lines[i + 1:i + 3]:
                if re.fullmatch(r"[A-Z]{2,5}\d{2}[A-Z]*(-\d)?", c.strip()):
                    return c.strip()
    for l in lines:
        if re.fullmatch(r"[A-Z]{2,5}\d{2}[A-Z]*(-\d)?", l.strip()):
            return l.strip()
    return None


def clean_lines(page):
    raw = page.split("\n")
    group = page_group(raw)
    out = []
    buf = ""
    for l in raw[1:]:
        if l.startswith(("Monday Tuesday", "DAR ES SALAAM", "Timetable generated")) or "TEACHING TIMETABLE" in l:
            if buf:
                out.append(buf.strip()); buf = ""
            continue
        if l.strip() == group:
            continue
        if l.endswith(" ") and l.strip():
            buf += l
            continue
        buf += l
        if buf.strip():
            out.append(buf.strip())
        buf = ""
    if buf.strip():
        out.append(buf.strip())
    # repair merged "-x-" glitch and split lines at embedded time labels
    fixed = []
    for l in out:
        l = re.sub(r"-x(?=\d{2}:00-)", "-x- ", l)
        l = re.sub(r"-x$", "-x-", l)
        parts = TIME_RE.split(l)
        head = parts[0].strip()
        if head:
            fixed.append(head)
        for j in range(1, len(parts), 2):
            fixed.append((parts[j] + " " + parts[j + 1]).strip())
    return group, fixed


def tokenize(line, names):
    """Split a line into ordered fragments."""
    frags = []
    m = TIME_RE.match(line)
    if m:
        frags.append(("time", m.group(1)))
        line = line[m.end():]
    pos = 0
    pending = ""

    def flush_text(t):
        t = t.strip(" ,")
        if t:
            frags.append(("text", t))

    matches = []
    for cm in CODE_RE.finditer(line):
        matches.append((cm.start(), cm.end(), "code", cm))
    for cm in DASH_CODE_RE.finditer(line):
        matches.append((cm.start(), cm.end(), "dcode", cm))
    matches.sort(key=lambda x: x[0])
    cursor = 0
    for s, e, kind, cm in matches:
        if s < cursor:
            continue
        before = line[cursor:s]
        if kind == "code":
            code = f"{cm.group(1)} {cm.group(2)}"
            typ = (cm.group(3) or "").upper()
            dept = cm.group(4) or ""
        else:
            code = f"{cm.group(1)} {cm.group(2)}"
            typ = ""
            dept = cm.group(3)
        # split "before" into leading fragments + course name
        frags.extend(simple_frags(before, code, names))
        name = frags.pop()[1] if frags and frags[-1][0] == "text" else ""
        if frags and frags[-1][0] == "groupsx":
            pass
        frags.append(("course", {"name": name.strip(" -"), "code": code, "type": typ, "dept": dept.replace("MASTERS", "MASTERS ").replace("  ", " ").replace("- ", "").strip()}))
        cursor = e
    frags.extend(simple_frags(line[cursor:], None, names))
    return frags


def simple_frags(seg, code, names):
    """Fragments for text without a course code. If code is given, the trailing text is the course name."""
    out = []
    seg = seg.strip()
    if not seg:
        return out
    tokens = []
    i = 0
    pattern = re.compile(r"(-x-|---|" + VENUE_RE.pattern + r"|" + GROUPS_RE.pattern + r")")
    last = 0
    for m in pattern.finditer(seg):
        # require token boundaries
        if m.start() > 0 and seg[m.start() - 1] not in " ,":
            continue
        txt = seg[last:m.start()]
        if txt.strip():
            tokens.append(("text", txt.strip()))
        t = m.group(0)
        if t == "---":
            tokens.append(("free", t))
        elif t == "-x-":
            tokens.append(("blocked", t))
        elif "," in t and re.match(r"[A-Z]{2,5}\d{2}", t):
            tokens.append(("groups", t))
        else:
            tokens.append(("venue", t))
        last = m.end()
    txt = seg[last:]
    if txt.strip():
        tokens.append(("text", txt.strip()))
    if code and tokens and tokens[-1][0] == "text":
        # trailing text = (lecturer names) + course name
        t = tokens[-1][1]
        known = names.get(code)
        if known and t.endswith(known) and len(t) > len(known):
            pre = t[: -len(known)].strip()
            tokens[-1] = ("text", pre)
            tokens.append(("text", known))
    elif code and (not tokens or tokens[-1][0] != "text"):
        tokens.append(("text", ""))
    return tokens


def learn_names(pages):
    cnt = defaultdict(Counter)
    for page in pages:
        group, lines = clean_lines(page)
        for l in lines:
            for cm in CODE_RE.finditer(l):
                before = l[: cm.start()]
                # name is clean only if the course starts the line or follows a token
                m = re.search(r"(?:^|---|-x-|\s[A-Z]{1,6}\d[\w-]*)\s*([A-Z][A-Za-z&,'/ \-]+?)\s*$", before)
                if m:
                    cnt[f"{cm.group(1)} {cm.group(2)}"][m.group(1).strip()] += 1
    names = {}
    for code, c in cnt.items():
        # prefer the shortest name among the frequent ones (longest ones may carry a lecturer prefix)
        best = sorted(c.items(), key=lambda kv: (-kv[1], len(kv[0])))
        names[code] = best[0][0]
        short = min(c, key=len)
        if c[short] >= 1 and best[0][0].endswith(short):
            names[code] = short
    return names


class Col:
    def __init__(self):
        self.next = 0  # next unassigned slot
        self.open = None  # session index currently open


def parse_page(group, lines, names, lect_names):
    # locate time labels; reinsert displaced ones
    labelled = []
    seen_max = -1
    main, displaced = [], []
    for idx, l in enumerate(lines):
        m = TIME_RE.match(l)
        if m:
            k = SLOTS.index(m.group(1))
            if k > seen_max:
                seen_max = k
                main.append((idx, k))
            else:
                displaced.append((idx, k))
    # move displaced label lines to just before the next main label with a larger slot
    order = list(range(len(lines)))
    disp_idx = {i for i, _ in displaced}
    body = [i for i in order if i not in disp_idx]
    for i, k in sorted(displaced, key=lambda x: x[1]):
        # insert before first main label line with slot > k
        target = None
        for j, (li, kk) in enumerate(main):
            if kk > k:
                target = li
                break
        if target is None:
            body.append(i)
        else:
            # place midway between previous label and target
            pos = body.index(target)
            prev_pos = 0
            for li, kk in main:
                if kk < k and li in body:
                    prev_pos = body.index(li) + 1
            ins = (prev_pos + pos + 1) // 2
            body.insert(min(ins, pos), i)
        main.append((i, k))
        main.sort(key=lambda x: body.index(x[0]) if x[0] in body else 10**6)
    # current slot estimate per line
    cols = [Col() for _ in DAYS]
    sessions = []
    cur_slot = 0
    label_pos = {li: k for li, k in main}

    def place_session(after, start_slot, frag):
        for c in range(after + 1, 5):
            col = cols[c]
            if col.open is None or sessions[col.open]["complete"]:
                if col.next <= start_slot + 1:
                    if col.open is not None:
                        sessions[col.open]["end"] = max(col.next, start_slot)
                        col.next = sessions[col.open]["end"]
                        col.open = None
                    s = {"day": c, "start": col.next, "end": None, **frag, "lecturers": [], "venue": None,
                         "need_lect": True, "need_venue": True, "complete": False, "groups": []}
                    sessions.append(s)
                    col.open = len(sessions) - 1
                    return c
        return None

    next_label_slot = lambda pos: next((label_pos[body[j]] for j in range(pos, len(body)) if body[j] in label_pos), 14)
    for p, li in enumerate(body):
        line = lines[li]
        frags = tokenize(line, names)
        slot_here = next_label_slot(p)
        prev_col = -1
        # split text fragments into lecturer names using counts of waiting sessions
        expanded = []
        for kind, val in frags:
            if kind == "text":
                expanded.extend(("lect", n) for n in split_lecturers(val, lect_names))
            else:
                expanded.append((kind, val))
        pending_groups = None
        for kind, val in expanded:
            if kind == "time":
                cur_slot = SLOTS.index(val)
                continue
            if kind in ("free", "blocked"):
                k = slot_here if not TIME_RE.match(line) else SLOTS.index(TIME_RE.match(line).group(1))
                for c in range(prev_col + 1, 5):
                    col = cols[c]
                    if col.open is not None and col.next <= k:
                        sessions[col.open]["end"] = k
                        col.next = k + 1
                        col.open = None
                        prev_col = c
                        break
                    if col.open is None and col.next == k:
                        col.next = k + 1
                        prev_col = c
                        break
                else:
                    pass
                continue
            if kind == "groups":
                pending_groups = val
                continue
            if kind == "course":
                # sessions are centred on their rows: start roughly one slot above the next label
                start_guess = max(0, slot_here - 1)
                c = place_session(prev_col, start_guess, {"name": val["name"], "code": val["code"], "type": val["type"], "dept": val["dept"]})
                if c is not None:
                    if pending_groups:
                        sessions[cols[c].open]["groups"] = [g.strip() for g in pending_groups.split(",")]
                        pending_groups = None
                    prev_col = c
                continue
            if kind == "lect":
                for c in range(prev_col + 1, 5):
                    o = cols[c].open
                    if o is not None and sessions[o]["need_lect"]:
                        sessions[o]["lecturers"] = [x.strip() for x in val.split(",") if x.strip()]
                        sessions[o]["need_lect"] = False
                        prev_col = c
                        break
                continue
            if kind == "venue":
                for c in range(prev_col + 1, 5):
                    o = cols[c].open
                    if o is not None and sessions[o]["need_venue"]:
                        sessions[o]["venue"] = val
                        sessions[o]["need_venue"] = False
                        sessions[o]["need_lect"] = False
                        sessions[o]["complete"] = True
                        prev_col = c
                        break
                continue
    for col in cols:
        if col.open is not None:
            sessions[col.open]["end"] = max(col.next + 1, 14 if sessions[col.open]["start"] >= 12 else col.next + 2)
            col.open = None
    out = []
    for s in sessions:
        end = s["end"] if s["end"] is not None else s["start"] + 2
        end = min(max(end, s["start"] + 1), 14)
        if end - s["start"] > 4:
            end = s["start"] + 2
        out.append({
            "group": group,
            "groups": sorted(set([group] + s["groups"])),
            "day": DAYS[s["day"]],
            "start": f"{7 + s['start']:02d}:00",
            "end": f"{7 + end:02d}:00",
            "code": s["code"],
            "course": s["name"],
            "type": {"L": "Lecture", "P": "Practical"}.get(s["type"], ""),
            "dept": s["dept"],
            "lecturers": s["lecturers"],
            "venue": s["venue"] or "",
        })
    return out


def split_lecturers(text, lect_names):
    text = text.strip(" ,")
    if not text:
        return []
    # co-lecturers joined by commas stay in one cell
    text = re.sub(r",\s+", ",", text)
    words = text.split()
    n = len(words)
    import functools

    @functools.lru_cache(None)
    def best(i):
        if i == n:
            return (0, ())
        res = None
        for j in range(i + 1, min(n, i + 6) + 1):
            piece = " ".join(words[i:j])
            if j < n and words[j - 1].endswith(","):
                continue
            if j < n and re.match(r"(Dr|Prof|Eng)\.?$", words[j - 1]):
                continue
            parts = piece.split(",")
            score = 0
            for part in parts:
                if part in lect_names:
                    score += 10 * len(part.split())
                else:
                    w = len(part.split())
                    score += {1: -6, 2: 1, 3: 0, 4: -3}.get(w, -10)
            if any(re.match(r"(Dr|Prof|Eng)\.", w) for w in words[i + 1:j]):
                score -= 20
            sub = best(j)
            tot = score + sub[0]
            if res is None or tot > res[0]:
                res = (tot, (piece,) + sub[1])
        return res
    return [x.replace(",", ", ") for x in best(0)[1]]


def learn_lecturers(pages, names):
    cnt = Counter()
    for page in pages:
        group, lines = clean_lines(page)
        for l in lines:
            for kind, val in tokenize(l, names):
                if kind == "text":
                    cnt[val.strip(" ,")] += 1
    # a segment that occurs several times and has 1-4 words is taken as a name
    known = {t for t, c in cnt.items() if c >= 2 and 1 <= len(t.split()) <= 4}
    # remove segments that are concatenations of two known names
    final = set(known)
    for t in known:
        w = t.split()
        for k in range(1, len(w)):
            if " ".join(w[:k]) in known and " ".join(w[k:]) in known:
                final.discard(t)
    return final


def main():
    text = open(SRC, encoding="utf-8").read()
    pages = split_pages(text)
    names = learn_names(pages)
    lect = learn_lecturers(pages, names)
    all_sessions = []
    groups = []
    for page in pages:
        group, lines = clean_lines(page)
        if not group:
            continue
        groups.append(group)
        all_sessions.extend(parse_page(group, lines, names, lect))
    bad = re.compile(r"^([LP]\s+\S+|\S{1,2}|[LP])$")
    for s in all_sessions:
        s["lecturers"] = [l for l in s["lecturers"] if not bad.match(l)]
        if not s["course"]:
            s["course"] = names.get(s["code"], s["code"])
    json.dump({"groups": groups, "sessions": all_sessions}, open(OUT, "w"), separators=(",", ":"))
    print(len(pages), "pages", len(groups), "groups", len(all_sessions), "sessions")


main()
