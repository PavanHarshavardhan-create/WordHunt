"""Single-server Word Hunt demo. Run python server.py."""

import argparse
import json
import secrets
import sqlite3
import time
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from pathlib import Path
import mimetypes

from game import TOPICS, SIZES, DIFFICULTIES, match, puzzle, schedule

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
DB = ROOT / "output" / "players.sqlite"


def level(player):
    return sum(v["mode"] == "solo" for v in player["records"].values())


def require(condition, message="Invalid choice"):
    if not condition:
        raise ValueError(message)


def whole_number(value, label):
    """Accept an integer or an ASCII digit string without truncating values."""
    if type(value) is int:
        return value
    if isinstance(value, str):
        digits = value.strip()
        if digits.isascii() and digits.isdecimal():
            return int(digits)
    raise ValueError(f"{label} must be a whole number.")


def clean(value, limit):
    require(isinstance(value, str) and len(value) <= limit)
    return value.strip()


def launch(players, ids, mode, boards, now, key="", bot=False):
    game_id = secrets.token_hex(8)
    duration = sum(b["seconds"] for b in boards)
    for uid in ids:
        p = players[uid]
        require(not p["game"], "Finish or leave your current game first.")
        p["waiting"] = None
        p["game"] = dict(
            id=game_id,
            mode=mode,
            key=key,
            boards=boards,
            index=0,
            found={},
            words=[],
            start=now,
            end=None if mode == "solo" else now + duration,
            rival=next((x for x in ids if x != uid), None),
            bot=bot,
            status="playing",
        )


def duel(players, ids, now):
    grades = schedule(min(level(players[i]) for i in ids))
    boards = [
        puzzle(
            4,
            secrets.choice(list(TOPICS)),
            DIFFICULTIES[g],
            secrets.randbits(32),
            anchor=secrets.randbelow(12),
        )
        for g in grades
    ]
    launch(players, ids, "duel", boards, now, bot=len(ids) == 1)


def bot_words(g, now):
    words = [w for b in g["boards"] for w in b["paths"]]
    return words[: int((now - g["start"]) // 15)]


def finish(players, uid, now, reason):
    p = players[uid]
    g = p["game"]
    if g["mode"] != "duel":
        g["status"] = reason
        if reason == "complete":
            b = g["boards"][0]
            record = dict(
                mode=g["mode"],
                topic=b["topic"],
                difficulty=b["difficulty"],
                n=b["n"],
                count=len(g["words"]),
                at=now,
                seconds=round(now - g["start"], 1),
            )
            p["activity"].append(record)
            if g["key"]:
                old = p["records"].get(g["key"])
                if old is None or old["seconds"] > record["seconds"]:
                    p["records"][g["key"]] = record
        return
    rival = g["rival"]
    other = players[rival]["game"] if rival else None
    words = other["words"] if rival else bot_words(g, now)
    diff = -1 if reason == "left" else len(g["words"]) - len(words)
    for i, score, opp in [(uid, diff, words), (rival, -diff, g["words"])]:
        if not i:
            continue
        player = players[i]
        current = player["game"]
        current.update(
            status="win" if score > 0 else "draw" if score == 0 else "loss",
            opponent=opp,
        )
        if rival:
            player["opponents"][current["rival"]] = True
            player["wins"] += int(score > 0)


def public(uid, p, now):
    tasks = [v for v in p["records"].values() if v["mode"] == "task"]
    points = sum(10 * (1 + DIFFICULTIES.index(t["difficulty"])) for t in tasks)
    return dict(
        id=uid,
        **p["profile"],
        level=level(p),
        tasks=len(tasks),
        words=len(p["words"]),
        seconds=round(sum(t["seconds"] for t in tasks), 1),
        online=now - p["seen"] < 18,
        wins=p["wins"],
        rivals=len(p["opponents"]),
        points=points + 5 * len(p["opponents"]),
        results={k: v for k, v in p["records"].items() if v["mode"] == "task"},
    )


def view(players, uid, now):
    p = players[uid]
    g = p["game"]
    current = None
    if g:
        b = g["boards"][g["index"]]
        current = {k: v for k, v in g.items() if k != "boards"}
        current.update(
            board={k: v for k, v in b.items() if k != "paths"},
            targets=list(b["paths"]),
            rounds=len(g["boards"]),
        )
        if g["status"] == "playing" and g["mode"] == "duel":
            current["opponent"] = (
                players[g["rival"]]["game"]["words"]
                if g["rival"]
                else bot_words(g, now)
            )
    return dict(
        uid=uid,
        now=now,
        game=current,
        topics=TOPICS,
        players={k: public(k, v, now) for k, v in players.items()},
        incoming=[i for i, v in players.items() if uid in v["friends"]],
        invites=[i for i, v in players.items() if v["waiting"] == uid],
        **{
            k: p[k]
            for k in (
                "records",
                "activity",
                "words",
                "friends",
                "notes",
                "chat",
                "waiting",
                "best",
            )
        },
    )


def action(players, uid, data, now):
    p = players[uid]
    for i, v in players.items():
        if now - v["seen"] >= 18:
            v["waiting"] = None
        g = v["game"]
        if g and g["status"] == "playing" and g["end"]:
            if g["bot"] and len(bot_words(g, min(now, g["end"]))) == sum(
                len(b["paths"]) for b in g["boards"]
            ):
                finish(players, i, min(now, g["end"]), "complete")
            elif now >= g["end"]:
                finish(players, i, g["end"], "timeout")
    p["seen"] = now
    op = data["op"]
    g = p["game"]
    if op == "profile":
        info = {
            k: clean(data[k], size)
            for k, size in [
                ("name", 24),
                ("country", 40),
                ("region", 40),
                ("hobbies", 100),
            ]
        }
        avatar = whole_number(data["avatar"], "Avatar")
        require(info["name"] and avatar in range(8))
        p["profile"] = dict(**info, avatar=avatar)
    elif op in ("add", "note", "chat", "invite"):
        i = data["friend"]
        require(i != uid and i in players)
        q = players[i]
        if op == "add":
            p["friends"][i] = True
        else:
            require(i in p["friends"])
            if op == "note":
                p["notes"][i] = clean(data["value"], 300)
            else:
                require(uid in q["friends"], "Wait for them to add you back.")
                if op == "chat":
                    message = clean(data["value"], 300)
                    require(message)
                    for owner, target in [(p, i), (q, uid)]:
                        history = owner["chat"].get(target, [])
                        owner["chat"][target] = history[-49:] + [[uid, message]]
                else:
                    require(
                        not g and not q["game"] and now - q["seen"] < 18,
                        "Player unavailable.",
                    )
                    if q["waiting"] == uid:
                        duel(players, [uid, i], now)
                    else:
                        p["waiting"] = i
    elif op in ("queue", "bot"):
        require(not g)
        rival = next(
            (i for i, v in players.items() if i != uid and v["waiting"] == "any"), None
        )
        if op == "bot":
            duel(players, [uid], now)
        elif rival:
            duel(players, [uid, rival], now)
        else:
            p["waiting"] = "any"
    elif op == "cancel":
        p["waiting"] = None
    elif op in ("solo", "task", "custom"):
        n = whole_number(data["n"], "Board size")
        require(n in SIZES)
        if op == "solo":
            number = whole_number(data["number"], "Level")
            require(
                1 <= number <= len(TOPICS) * 10
                and (number == 1 or f"s-{n}-{number-1}" in p["records"]),
                "Level locked.",
            )
            theme, anchor = divmod(number - 1, 10)
            difficulty = DIFFICULTIES[2 if anchor == 9 else int(anchor >= 4)]
            key = f"s-{n}-{number}"
            b = puzzle(n, list(TOPICS)[theme], difficulty, key, anchor=anchor)
        else:
            theme = whole_number(data["theme"], "Theme")
            difficulty = data["difficulty"]
            require(theme in range(len(TOPICS)) and difficulty in DIFFICULTIES)
            topic = list(TOPICS)[theme]
            if op == "task":
                variant = whole_number(data["variant"], "Hunt")
                require(variant in range(3))
                key = f"t-{n}-{theme}-{difficulty}-{variant}"
                b = puzzle(
                    n,
                    topic,
                    difficulty,
                    key,
                    anchor=variant * 3 + DIFFICULTIES.index(difficulty),
                )
            else:
                key = ""
                count = whole_number(data["count"], "Target count")
                require(2 <= count <= {4: 4, 6: 8, 9: 12}[n])
                b = puzzle(
                    n,
                    topic,
                    difficulty,
                    secrets.randbits(32),
                    count,
                    secrets.randbelow(12),
                )
        launch(players, [uid], op, [b], now, key)
    elif op in ("trace", "leave", "hint"):
        require(g and data["id"] == g["id"], "Game changed.")
        if op == "leave":
            if g["status"] == "playing":
                finish(players, uid, now, "left")
            p["game"] = None
        elif g["status"] == "playing":
            index = whole_number(data["index"], "Round index")
            require(index == g["index"])
            b = g["boards"][g["index"]]
            if op == "hint":
                require(g["mode"] in ("solo", "custom"))
                path = next(
                    path for w, path in b["paths"].items() if w not in g["found"]
                )
                return dict(view(players, uid, now), hint=path)
            word = match(b, g["found"], data["path"])
            g["found"][word] = data["path"]
            g["words"].append(word)
            p["words"][word] = b["topic"]
            if g["mode"] == "task":
                p["best"][g["key"]] = max(len(g["words"]), p["best"].get(g["key"], 0))
            if len(g["found"]) == len(b["paths"]):
                if g["index"] + 1 == len(g["boards"]):
                    finish(players, uid, now, "complete")
                else:
                    g["index"] += 1
                    g["found"] = {}
    else:
        require(op == "state")
    return view(players, uid, now)


def new_player(token, number):
    return dict(
        token=token,
        profile=dict(
            name=f"Explorer {number}", country="", region="", hobbies="", avatar=0
        ),
        game=None,
        waiting=None,
        seen=0,
        records={},
        words={},
        friends={},
        notes={},
        chat={},
        activity=[],
        wins=0,
        opponents={},
        best={},
    )


def request(token, data):
    # A single transaction prevents two requests from claiming the same opponent.
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        players = json.loads(db.execute("SELECT data FROM world").fetchone()[0])
        uid = next((i for i, p in players.items() if p["token"] == token), None)
        if not uid:
            uid = secrets.token_hex(6)
            token = secrets.token_urlsafe(32)
            players[uid] = new_player(token, len(players) + 1)
        result = action(players, uid, data, time.time())
        db.execute("UPDATE world SET data=?", (json.dumps(players),))
        return token, result


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path.split("?")[0][1:] or "index.html"
        # Serve only direct children of web/ or web/images/. Never expose player data.
        folder = WEB
        if name.startswith("images/"):
            folder = WEB / "images"
            name = name.removeprefix("images/")
        if name not in {p.name for p in folder.iterdir() if p.is_file()}:
            return self.send_error(404)
        body = (folder / name).read_bytes()
        self.send_response(200)
        self.send_header(
            "Content-Type",
            (
                "text/javascript"
                if name.endswith(".js")
                else mimetypes.guess_type(name)[0] or "application/octet-stream"
            ),
        )
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api" or self.headers.get_content_type() != "application/json":
            return self.send_error(400)
        try:
            length = int(self.headers.get("Content-Length", 0))
            require(0 < length <= 4096)
            cookie = SimpleCookie(self.headers.get("Cookie", "")).get("hunt")
            token, result = request(
                cookie.value if cookie else None, json.loads(self.rfile.read(length))
            )
            self.send_response(200)
            if not cookie or cookie.value != token:
                self.send_header(
                    "Set-Cookie",
                    f"hunt={token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000",
                )
        except (ValueError, KeyError, TypeError, OverflowError) as error:
            self.send_response(400)
            result = {"error": str(error)}
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--db", type=Path, default=DB)
    args = parser.parse_args()
    DB = args.db
    DB.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB) as db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY, data TEXT)"
        )
        db.execute("INSERT OR IGNORE INTO world VALUES (1,'{}')")
    print(f"Word Hunt at http://{args.host}:{args.port}", flush=True)
    ThreadingHTTPServer((args.host, args.port), Handler).serve_forever()
