from __future__ import annotations

import asyncio
import json
import random
import secrets
import sqlite3
import string
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd

from app.services.data_loader import (
    TEAM_NAMES,
    get_auction_players,
    get_financial_data,
    get_retained_players,
    get_traded_players,
)

# All money is stored as INR lakh (not crore) to avoid floating point errors.
SQUAD_LIMIT = 25
OVERSEAS_LIMIT = 8
PLAYING_XI_SIZE = 11
XI_OVERSEAS_LIMIT = 4
IMPACT_SIZE = 5
IMPACT_OVERSEAS_LIMIT = 1
BID_WINDOW_SECONDS = 5

# Remaining purse at the start of the 2027 auction, in INR lakh.
# Keep this aligned with the financial values used by the frontend/data source.
_FALLBACK_PURSE_LAKH = {
    "CSK": 3405, "DC": 3950, "GT": 905, "KKR": 4165, "LSG": 5085,
    "MI": 3260, "PBKS": 2560, "RR": 2705, "RCB": 1415, "SRH": 4015,
}


def _load_starting_purses() -> dict[str, float]:
    """Salary cap available per team, read from the retained-list CSV."""
    purses = dict(_FALLBACK_PURSE_LAKH)
    try:
        for team, data in get_financial_data().items():
            value = data.get("salary cap available")
            if team in purses and value is not None:
                purses[team] = float(value)
    except Exception:
        pass
    return purses


TEAM_STARTING_PURSE_LAKH = _load_starting_purses()

TEAM_CODE_BY_NAME = {name: code for code, name in TEAM_NAMES.items()}
OVERSEAS_COUNTRIES = {
    "afghanistan", "australia", "bangladesh", "england", "ireland",
    "namibia", "nepal", "netherlands", "new zealand", "pakistan",
    "scotland", "south africa", "sri lanka", "united arab emirates",
    "west indies", "zimbabwe", "usa", "united states",
}

BASE_DIR = Path(__file__).resolve().parents[2]
DB_PATH = BASE_DIR / "data" / "auction_rooms.sqlite3"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def _db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS room_snapshots ("
        "room_code TEXT PRIMARY KEY, state_json TEXT NOT NULL, updated_at REAL NOT NULL)"
    )
    return conn


def _persist(code: str, state: dict[str, Any]) -> None:
    with _db() as conn:
        conn.execute(
            "INSERT INTO room_snapshots(room_code,state_json,updated_at) VALUES(?,?,?) "
            "ON CONFLICT(room_code) DO UPDATE SET state_json=excluded.state_json, updated_at=excluded.updated_at",
            (code, json.dumps(state, default=str), time.time()),
        )


def _money(value: Any) -> int:
    try:
        return max(0, int(round(float(value or 0))))
    except (TypeError, ValueError):
        return 0


def _is_overseas(player: dict[str, Any]) -> bool:
    country = str(player.get("country") or "India").strip().casefold()
    return country not in {"india", "indian", ""}


def _player_role(player: dict[str, Any]) -> str:
    return str(player.get("specialism") or "OTHER").upper()


def _normalise_player(row: dict[str, Any]) -> dict[str, Any]:
    result = dict(row)
    result["player_name"] = str(result.get("player_name") or "Unknown Player").strip()
    result["country"] = str(result.get("country") or "India").strip()
    result["specialism"] = str(result.get("specialism") or result.get("role") or "OTHER").strip().upper()
    result["reserve_price_lakh"] = _money(result.get("reserve_price_lakh"))
    result["is_overseas"] = _is_overseas(result)
    return result


def _clean_records(df: pd.DataFrame) -> list[dict[str, Any]]:
    if df is None or df.empty:
        return []
    clean = df.astype(object).where(pd.notna(df), None)
    return clean.to_dict(orient="records")


def _initial_squads() -> dict[str, list[dict[str, Any]]]:
    squads = {code: [] for code in TEAM_NAMES}
    frames = []
    for getter in (get_retained_players, get_traded_players):
        try:
            frame = getter()
            if frame is not None and not frame.empty:
                frames.append(frame.copy())
        except Exception:
            # The room can still be created if one optional squad dataset is unavailable.
            continue
    if not frames:
        return squads
    combined = pd.concat(frames, ignore_index=True).drop_duplicates(
        subset=[c for c in ("team", "player_name") if c in pd.concat(frames, ignore_index=True).columns]
    )
    for row in _clean_records(combined):
        team = str(row.get("team") or "").strip().upper()
        if team not in squads:
            continue
        status_text = str(row.get("status") or "").strip().casefold()
        inferred_country = row.get("country") or ("Overseas" if "overseas" in status_text else "India")
        player = {
            "player_name": str(row.get("player_name") or "").strip(),
            "country": str(inferred_country).strip(),
            "specialism": str(row.get("specialism") or row.get("role") or "OTHER").upper(),
            "is_overseas": False,
            "acquisition_type": "existing_squad",
            "price_lakh": _money(row.get("salary")),
        }
        player["is_overseas"] = _is_overseas(player)
        if player["player_name"]:
            squads[team].append(player)
    return squads


def _bid_increment(current_lakh: int) -> int:
    if current_lakh < 100:
        return 5
    if current_lakh < 200:
        return 10
    if current_lakh < 500:
        return 20
    return 25


def _room_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(6))


@dataclass
class Participant:
    participant_id: str
    token: str
    display_name: str
    team: str | None = None
    connected: bool = False


@dataclass
class Room:
    code: str
    host_token: str
    host_participant_id: str
    status: str = "lobby"
    participants: dict[str, Participant] = field(default_factory=dict)
    squads: dict[str, list[dict[str, Any]]] = field(default_factory=dict)
    purses: dict[str, int] = field(default_factory=dict)
    auction_queue: list[dict[str, Any]] = field(default_factory=list)
    current_index: int = -1
    active_lot: dict[str, Any] | None = None
    results: list[dict[str, Any]] = field(default_factory=list)
    playing_xi: dict[str, list[str]] = field(default_factory=dict)
    impact_players: dict[str, list[str]] = field(default_factory=dict)
    deadline: float | None = None
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    timer_task: asyncio.Task | None = None
    ai_task: asyncio.Task | None = None
    sockets: set[Any] = field(default_factory=set)

    def team_controller(self, team: str) -> str:
        for participant in self.participants.values():
            if participant.team == team:
                return participant.display_name
        return "AI"

    def public_state(self) -> dict[str, Any]:
        active = None
        if self.active_lot:
            active = dict(self.active_lot)
            active["seconds_remaining"] = max(0, int((self.deadline or time.time()) - time.time() + 0.999))
        return {
            "room_code": self.code,
            "status": self.status,
            "host_participant_id": self.host_participant_id,
            "participants": [
                {"participant_id": p.participant_id, "display_name": p.display_name,
                 "team": p.team, "connected": p.connected,
                 "is_host": p.participant_id == self.host_participant_id}
                for p in self.participants.values()
            ],
            "teams": [
                {"team": code, "team_name": TEAM_NAMES[code],
                 "controller": self.team_controller(code),
                 "is_human": any(p.team == code for p in self.participants.values()),
                 "purse_lakh": self.purses.get(code, 0),
                 "squad_count": len(self.squads.get(code, [])),
                 "overseas_count": sum(1 for x in self.squads.get(code, []) if x.get("is_overseas"))}
                for code in TEAM_NAMES
            ],
            "active_lot": active,
            "auction_progress": {"current": max(0, self.current_index + 1), "total": len(self.auction_queue)},
            "results": self.results,
            "squads": self.squads,
            "purses": self.purses,
            "playing_xi": self.playing_xi,
            "impact_players": self.impact_players,
        }


class AuctionRoomManager:
    def __init__(self) -> None:
        self.rooms: dict[str, Room] = {}

    def create_room(self, display_name: str) -> tuple[Room, Participant]:
        code = _room_code()
        while code in self.rooms:
            code = _room_code()
        participant_id = secrets.token_urlsafe(8)
        token = secrets.token_urlsafe(32)
        participant = Participant(participant_id, token, display_name.strip()[:32] or "Host")
        room = Room(
            code=code,
            host_token=token,
            host_participant_id=participant_id,
            participants={participant_id: participant},
            squads=_initial_squads(),
            purses=dict(TEAM_STARTING_PURSE_LAKH),
        )
        self.rooms[code] = room
        self._save(room)
        return room, participant

    def get_room(self, code: str) -> Room:
        room = self.rooms.get(code.upper())
        if not room:
            raise KeyError("Room not found. Check the room code or create a new room.")
        return room

    def authenticate(self, room: Room, token: str) -> Participant:
        for participant in room.participants.values():
            if secrets.compare_digest(participant.token, token):
                return participant
        raise PermissionError("Invalid participant token")

    def join_room(self, room: Room, display_name: str) -> Participant:
        if room.status != "lobby":
            raise ValueError("This auction has already started; new participants cannot join.")
        if len(room.participants) >= 10:
            raise ValueError("The room already has 10 participants.")
        participant_id = secrets.token_urlsafe(8)
        participant = Participant(
            participant_id=participant_id,
            token=secrets.token_urlsafe(32),
            display_name=display_name.strip()[:32] or "Guest",
        )
        room.participants[participant_id] = participant
        self._save(room)
        return participant

    def select_team(self, room: Room, participant: Participant, team: str) -> None:
        team = team.strip().upper()
        if team not in TEAM_NAMES:
            raise ValueError("Select a valid IPL franchise.")
        if room.status != "lobby":
            raise ValueError("Franchise selection is closed after the auction starts.")
        if any(p.team == team and p.participant_id != participant.participant_id for p in room.participants.values()):
            raise ValueError("That franchise has already been selected by another participant.")
        participant.team = team
        self._save(room)

    async def start(self, room: Room, participant: Participant) -> None:
        if participant.participant_id != room.host_participant_id:
            raise PermissionError("Only the room host can start the auction.")
        if room.status != "lobby":
            raise ValueError("The auction has already started.")
        # Host must choose a franchise to avoid a room with no human-controlled team.
        if not participant.team:
            raise ValueError("The host must select a franchise before starting.")
        df = get_auction_players().copy()
        if df.empty:
            raise ValueError("The IPL auction pool is empty. Check the auction CSV path.")
        records = _clean_records(df)
        for item in records:
            item["reserve_price_lakh"] = _money(item.get("reserve_price_lakh"))
            item["set_no"] = _money(item.get("set_no"))
            item["list_sr_no"] = _money(item.get("list_sr_no"))
        # Keep auction sets sequential; randomise only players inside each set.
        grouped: dict[tuple[int, str], list[dict[str, Any]]] = {}
        for item in records:
            key = (item["set_no"], str(item.get("auction_set") or ""))
            grouped.setdefault(key, []).append(item)
        queue: list[dict[str, Any]] = []
        for key in sorted(grouped, key=lambda x: (x[0], x[1])):
            batch = grouped[key]
            random.shuffle(batch)
            queue.extend(batch)
        room.auction_queue = queue
        room.status = "running"
        room.current_index = -1
        await self._open_next_lot(room)
        self._save(room)

    async def _open_next_lot(self, room: Room) -> None:
        room.current_index += 1
        if room.current_index >= len(room.auction_queue):
            room.active_lot = None
            room.deadline = None
            room.status = "completed"
            await self._broadcast(room, "auction_completed")
            return
        player = _normalise_player(room.auction_queue[room.current_index])
        base = player["reserve_price_lakh"]
        room.active_lot = {
            "player": player,
            "base_price_lakh": base,
            "current_bid_lakh": base,
            "highest_bidder": None,
            "highest_bidder_name": None,
            "history": [],
            "lot_status": "open",
        }
        room.deadline = time.time() + BID_WINDOW_SECONDS
        self._schedule_timer(room)
        self._schedule_ai(room)
        await self._broadcast(room, "lot_opened")

    def _schedule_timer(self, room: Room) -> None:
        if room.timer_task and not room.timer_task.done():
            room.timer_task.cancel()
        room.timer_task = asyncio.create_task(self._timer_loop(room))

    def _schedule_ai(self, room: Room) -> None:
        if room.ai_task and not room.ai_task.done():
            room.ai_task.cancel()
        room.ai_task = asyncio.create_task(self._ai_loop(room))

    async def _timer_loop(self, room: Room) -> None:
        try:
            while room.status == "running" and room.active_lot:
                await asyncio.sleep(0.15)
                if room.deadline is not None and time.time() >= room.deadline:
                    async with room.lock:
                        if room.status == "running" and room.active_lot and room.deadline and time.time() >= room.deadline:
                            await self._close_lot(room)
                    return
        except asyncio.CancelledError:
            return

    def _ai_max_price(self, room: Room, team: str, player: dict[str, Any]) -> int:
        purse = room.purses[team]
        squad = room.squads[team]
        if len(squad) >= SQUAD_LIMIT or purse <= 0:
            return 0
        overseas_count = sum(1 for p in squad if p.get("is_overseas"))
        if player.get("is_overseas") and overseas_count >= OVERSEAS_LIMIT:
            return 0
        role = _player_role(player)
        role_count = sum(1 for p in squad if _player_role(p) == role)
        role_need = max(0, 4 - role_count)
        experience = _money(player.get("ipl_matches"))
        base = _money(player.get("reserve_price_lakh"))
        # Rule-based bidding ceiling: base price plus a need/experience premium.
        premium_pct = min(1.25, 0.15 + role_need * 0.12 + min(experience, 100) / 250)
        max_price = int(base * (1 + premium_pct))
        # Reserve enough purse to fill the remaining squad places at the minimum base price.
        empty_slots = SQUAD_LIMIT - len(squad) - 1
        reserve_buffer = empty_slots * 20
        affordable = max(0, purse - reserve_buffer)
        if purse < base:
            return 0
        return min(max_price, affordable)

    async def _ai_loop(self, room: Room) -> None:
        try:
            while room.status == "running" and room.active_lot:
                await asyncio.sleep(random.uniform(0.65, 1.25))
                async with room.lock:
                    if room.status != "running" or not room.active_lot:
                        return
                    lot = room.active_lot
                    player = lot["player"]
                    current = _money(lot["current_bid_lakh"])
                    next_bid = current if lot["highest_bidder"] is None else current + _bid_increment(current)
                    eligible: list[tuple[float, str, int]] = []
                    for team in TEAM_NAMES:
                        if any(p.team == team for p in room.participants.values()):
                            continue
                        ceiling = self._ai_max_price(room, team, player)
                        if ceiling < next_bid:
                            continue
                        # Bid probability decreases as price approaches the team's ceiling.
                        urgency = max(0.05, (ceiling - next_bid + 1) / max(ceiling, 1))
                        role = _player_role(player)
                        role_count = sum(1 for p in room.squads[team] if _player_role(p) == role)
                        need_bonus = 0.22 if role_count < 2 else 0
                        score = urgency + need_bonus + random.random() * 0.35
                        eligible.append((score, team, ceiling))
                    if eligible:
                        eligible.sort(reverse=True)
                        _, team, _ = eligible[0]
                        # AI does not bid every cycle; it makes selective, sometimes aggressive offers.
                        if random.random() < 0.62:
                            self._place_bid_locked(room, team, next_bid, "AI")
                            await self._broadcast(room, "bid_placed")
                            self._save(room)
        except asyncio.CancelledError:
            return

    def _place_bid_locked(self, room: Room, team: str, amount: int, bidder_name: str) -> None:
        lot = room.active_lot
        if not lot or lot["lot_status"] != "open":
            raise ValueError("There is no open player lot.")
        if len(room.squads[team]) >= SQUAD_LIMIT:
            raise ValueError(f"{team} has already reached the {SQUAD_LIMIT}-player squad limit.")
        player = lot["player"]
        overseas_count = sum(1 for p in room.squads[team] if p.get("is_overseas"))
        if player.get("is_overseas") and overseas_count >= OVERSEAS_LIMIT:
            raise ValueError(f"{team} has reached the {OVERSEAS_LIMIT}-player overseas limit.")
        current = _money(lot["current_bid_lakh"])
        expected = current if lot["highest_bidder"] is None else current + _bid_increment(current)
        if amount != expected:
            raise ValueError(f"Invalid bid. The next valid bid is ₹{expected / 100:.2f} Cr.")
        if room.purses[team] < amount:
            raise ValueError(f"{team} does not have enough purse for this bid.")
        lot["current_bid_lakh"] = amount
        lot["highest_bidder"] = team
        lot["highest_bidder_name"] = bidder_name
        lot["history"].append({
            "team": team, "bidder": bidder_name, "amount_lakh": amount,
            "amount_crore": round(amount / 100, 2), "timestamp": time.time(),
        })
        room.deadline = time.time() + BID_WINDOW_SECONDS
        self._schedule_timer(room)

    async def place_human_bid(self, room: Room, participant: Participant) -> None:
        if room.status != "running":
            raise ValueError("The auction is not running.")
        if not participant.team:
            raise ValueError("Choose a franchise before bidding.")
        async with room.lock:
            if not room.active_lot:
                raise ValueError("There is no active player.")
            lot = room.active_lot
            current = _money(lot["current_bid_lakh"])
            amount = current if lot["highest_bidder"] is None else current + _bid_increment(current)
            self._place_bid_locked(room, participant.team, amount, participant.display_name)
            await self._broadcast(room, "bid_placed")
            self._save(room)

    async def _close_lot(self, room: Room) -> None:
        lot = room.active_lot
        if not lot:
            return
        player = lot["player"]
        winner = lot["highest_bidder"]
        if winner:
            price = _money(lot["current_bid_lakh"])
            room.purses[winner] -= price
            room.squads[winner].append({
                "player_name": player["player_name"], "country": player.get("country", "India"),
                "specialism": player.get("specialism", "OTHER"),
                "is_overseas": bool(player.get("is_overseas")),
                "acquisition_type": "auction", "price_lakh": price,
            })
            result = {"player": player, "status": "SOLD", "team": winner,
                      "price_lakh": price, "price_crore": round(price / 100, 2)}
        else:
            result = {"player": player, "status": "UNSOLD", "team": None,
                      "price_lakh": None, "price_crore": None}
        room.results.append(result)
        lot["lot_status"] = result["status"].lower()
        room.deadline = None
        await self._broadcast(room, "lot_closed")
        await asyncio.sleep(0.65)
        if room.status == "running":
            await self._open_next_lot(room)
        self._save(room)

    async def pause(self, room: Room, participant: Participant) -> None:
        if participant.participant_id != room.host_participant_id:
            raise PermissionError("Only the host can pause the auction.")
        if room.status != "running":
            raise ValueError("Only a running auction can be paused.")
        room.status = "paused"
        if room.timer_task:
            room.timer_task.cancel()
        if room.ai_task:
            room.ai_task.cancel()
        await self._broadcast(room, "auction_paused")
        self._save(room)

    async def resume(self, room: Room, participant: Participant) -> None:
        if participant.participant_id != room.host_participant_id:
            raise PermissionError("Only the host can resume the auction.")
        if room.status != "paused":
            raise ValueError("The auction is not paused.")
        room.status = "running"
        room.deadline = time.time() + BID_WINDOW_SECONDS
        self._schedule_timer(room)
        self._schedule_ai(room)
        await self._broadcast(room, "auction_resumed")
        self._save(room)

    async def _broadcast(self, room: Room, event: str) -> None:
        message = json.dumps({"event": event, "state": room.public_state()}, default=str)
        stale = []
        for socket in list(room.sockets):
            try:
                await socket.send_text(message)
            except Exception:
                stale.append(socket)
        for socket in stale:
            room.sockets.discard(socket)

    def _save(self, room: Room) -> None:
        state = room.public_state()
        # Participant tokens are intentionally not included in the public snapshot.
        state["participant_auth"] = [
            {"participant_id": p.participant_id, "token": p.token,
             "display_name": p.display_name, "team": p.team}
            for p in room.participants.values()
        ]
        state["host_token"] = room.host_token
        _persist(room.code, state)

    async def validate_lineups(self, room: Room, participant: Participant,
                               playing_xi: list[str], impact_players: list[str]) -> dict[str, Any]:
        if room.status != "completed":
            raise ValueError("Playing XI and Impact Players can be selected after the auction is completed.")
        if not participant.team:
            raise ValueError("You must have a selected franchise.")
        team = participant.team
        squad = room.squads[team]
        names = [p["player_name"] for p in squad]
        if len(playing_xi) != PLAYING_XI_SIZE or len(set(playing_xi)) != PLAYING_XI_SIZE:
            raise ValueError("Select exactly 11 different players for the Playing XI.")
        if len(impact_players) != IMPACT_SIZE or len(set(impact_players)) != IMPACT_SIZE:
            raise ValueError("Select exactly 5 different Impact Players.")
        if set(playing_xi + impact_players) - set(names):
            raise ValueError("Every selected player must belong to your completed squad.")
        if set(playing_xi) & set(impact_players):
            raise ValueError("Impact Players must be different from the selected Playing XI.")
        by_name = {p["player_name"]: p for p in squad}
        if sum(1 for name in playing_xi if by_name[name].get("is_overseas")) > XI_OVERSEAS_LIMIT:
            raise ValueError("The Playing XI can contain a maximum of 4 overseas players.")
        if sum(1 for name in impact_players if by_name[name].get("is_overseas")) > IMPACT_OVERSEAS_LIMIT:
            raise ValueError("Impact Players can contain a maximum of 1 overseas player.")
        room.playing_xi[team] = playing_xi
        room.impact_players[team] = impact_players
        self._save(room)
        return {"team": team, "playing_xi": playing_xi, "impact_players": impact_players}


manager = AuctionRoomManager()
