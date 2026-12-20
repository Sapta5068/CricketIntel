from __future__ import annotations

import asyncio
from typing import Any

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

from app.services.auction_room_manager import TEAM_NAMES, manager

router = APIRouter(prefix="/api/auction-rooms", tags=["Public Auction Rooms"])


class CreateRoomRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=32)


class JoinRoomRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=32)


class SelectTeamRequest(BaseModel):
    participant_token: str
    team: str


class ParticipantRequest(BaseModel):
    participant_token: str


class LineupRequest(BaseModel):
    participant_token: str
    playing_xi: list[str]
    impact_players: list[str]


def _room(code: str):
    try:
        return manager.get_room(code)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def _participant(room, token: str):
    try:
        return manager.authenticate(room, token)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


def _handle_value_error(exc: Exception):
    message = str(exc)
    status = 403 if "Only the" in message else 400
    raise HTTPException(status_code=status, detail=message) from exc


@router.post("/create")
def create_room(payload: CreateRoomRequest):
    room, host = manager.create_room(payload.display_name)
    return {
        "message": "Public auction room created.",
        "room_code": room.code,
        "participant_id": host.participant_id,
        "participant_token": host.token,
        "is_host": True,
        "state": room.public_state(),
    }


@router.post("/{code}/join")
def join_room(code: str, payload: JoinRoomRequest):
    room = _room(code)
    try:
        participant = manager.join_room(room, payload.display_name)
    except ValueError as exc:
        _handle_value_error(exc)
    return {
        "message": "Joined auction room.",
        "room_code": room.code,
        "participant_id": participant.participant_id,
        "participant_token": participant.token,
        "is_host": False,
        "state": room.public_state(),
    }


@router.get("/{code}")
def get_room_state(code: str):
    room = _room(code)
    return room.public_state()


@router.post("/{code}/select-team")
def select_team(code: str, payload: SelectTeamRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        manager.select_team(room, participant, payload.team)
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Franchise selected.", "state": room.public_state()}


@router.post("/{code}/start")
async def start_auction(code: str, payload: ParticipantRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        await manager.start(room, participant)
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Auction started.", "state": room.public_state()}


@router.post("/{code}/bid")
async def place_bid(code: str, payload: ParticipantRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        await manager.place_human_bid(room, participant)
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Bid accepted.", "state": room.public_state()}


@router.post("/{code}/pause")
async def pause_auction(code: str, payload: ParticipantRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        await manager.pause(room, participant)
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Auction paused.", "state": room.public_state()}


@router.post("/{code}/resume")
async def resume_auction(code: str, payload: ParticipantRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        await manager.resume(room, participant)
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Auction resumed.", "state": room.public_state()}


@router.post("/{code}/lineup")
async def save_lineup(code: str, payload: LineupRequest):
    room = _room(code)
    participant = _participant(room, payload.participant_token)
    try:
        result = await manager.validate_lineups(
            room, participant, payload.playing_xi, payload.impact_players
        )
    except ValueError as exc:
        _handle_value_error(exc)
    return {"message": "Playing XI and Impact Players saved.", "lineup": result}


@router.websocket("/ws/{code}")
async def auction_room_socket(websocket: WebSocket, code: str, token: str):
    try:
        room = manager.get_room(code)
        participant = manager.authenticate(room, token)
    except (KeyError, PermissionError):
        await websocket.close(code=4401, reason="Invalid room or participant token")
        return

    await websocket.accept()
    room.sockets.add(websocket)
    participant.connected = True
    await websocket.send_json({"event": "connected", "state": room.public_state()})
    await manager._broadcast(room, "participant_status")

    try:
        while True:
            # The server remains authoritative. Clients send only lightweight pings;
            # bids and host actions use the authenticated HTTP endpoints above.
            message: dict[str, Any] = await websocket.receive_json()
            if message.get("type") == "ping":
                await websocket.send_json({"event": "pong", "server_time": asyncio.get_running_loop().time()})
            elif message.get("type") == "refresh":
                await websocket.send_json({"event": "state", "state": room.public_state()})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        room.sockets.discard(websocket)
        participant.connected = False
        await manager._broadcast(room, "participant_status")
