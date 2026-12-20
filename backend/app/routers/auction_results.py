from fastapi import APIRouter

import pandas as pd

from app.services.data_loader import (
    TEAM_NAMES,
    get_auction_players,
    get_auction_results,
    get_financial_data,
)

router = APIRouter(prefix="/api/auction-results", tags=["Auction Results"])


def _crore(lakh):
    return None if lakh is None or pd.isna(lakh) else round(float(lakh) / 100, 2)


def _records():
    results = get_auction_results()
    pool = get_auction_players()[
        ["player_name", "auction_set", "set_no", "reserve_price_lakh"]
    ].copy()
    pool["player_key"] = pool["player_name"].str.casefold().str.replace(
        r"[^a-z0-9]+", "", regex=True
    )
    merged = results.merge(
        pool[["player_key", "auction_set", "set_no"]],
        on="player_key", how="left",
    )
    records = []
    for r in merged.itertuples():
        sold = r.status == "sold"
        records.append({
            "player_name": r.player_name,
            "role": r.role,
            "country": r.country,
            "status": r.status,
            "set_name": r.auction_set if isinstance(r.auction_set, str) else "",
            "set_no": None if pd.isna(r.set_no) else int(r.set_no),
            "base_price_lakh": None if pd.isna(r.base_price_lakh) else float(r.base_price_lakh),
            "base_price_crore": _crore(r.base_price_lakh),
            "final_price_lakh": None if not sold or pd.isna(r.final_price_lakh) else float(r.final_price_lakh),
            "final_price_crore": _crore(r.final_price_lakh) if sold else None,
            "team": r.team if sold else "",
            "team_name": TEAM_NAMES.get(r.team, "") if sold else "",
        })
    return records


@router.get("/players")
def auction_result_players(status: str = "", team: str = ""):
    rows = _records()
    if status:
        rows = [r for r in rows if r["status"] == status.lower()]
    if team:
        rows = [r for r in rows if r["team"] == team.upper()]
    return {"total": len(rows), "players": rows}


@router.get("/summary")
def auction_result_summary():
    rows = _records()
    sold = [r for r in rows if r["status"] == "sold"]
    unsold = [r for r in rows if r["status"] == "unsold"]
    financials = get_financial_data()

    teams = []
    for code, name in TEAM_NAMES.items():
        bought = [r for r in sold if r["team"] == code]
        spent = sum(r["final_price_lakh"] or 0 for r in bought)
        purse = financials.get(code, {}).get("salary cap available", 0)
        teams.append({
            "team": code,
            "team_name": name,
            "players_bought": len(bought),
            "overseas_bought": sum(1 for r in bought if r["country"] and r["country"].lower() != "india"),
            "spent_lakh": spent,
            "spent_crore": round(spent / 100, 2),
            "purse_before_crore": round(float(purse) / 100, 2),
            "purse_remaining_crore": round((float(purse) - spent) / 100, 2),
            "players": sorted(bought, key=lambda r: -(r["final_price_lakh"] or 0)),
        })

    total_spent = sum(r["final_price_lakh"] or 0 for r in sold)
    return {
        "total_players": len(rows),
        "sold_count": len(sold),
        "unsold_count": len(unsold),
        "total_spent_crore": round(total_spent / 100, 2),
        "average_price_crore": round(total_spent / len(sold) / 100, 2) if sold else 0,
        "top_buys": sorted(sold, key=lambda r: -(r["final_price_lakh"] or 0))[:10],
        "teams": sorted(teams, key=lambda t: -t["spent_lakh"]),
        "unsold": unsold,
    }
