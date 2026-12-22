from collections import Counter
from typing import Any

from app.services.data_loader import get_all_datasets

TEAM_NAMES = ["CSK", "DC", "GT", "KKR", "LSG", "MI", "PBKS", "RR", "RCB", "SRH"]

# ============================================================
# MANUAL AUCTION PURCHASES FOR SWOT DISPLAY
# ============================================================

MANUAL_AUCTION_PURCHASES = {
    "CSK": [
        {"player_name": "Samant Jakhar", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹5.20 Cr"},
        {"player_name": "Avesh Khan", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹3.20 Cr"},
        {"player_name": "Tushar Deshpande", "role": "Bowler", "base_price": "₹1 Cr", "sold_price": "₹3.20 Cr"},
        {"player_name": "Nathan Smith", "role": "All-Rounder", "base_price": "₹1 Cr", "sold_price": "₹2 Cr"},
        {"player_name": "Nitish Rana", "role": "Batter", "base_price": "₹50 L", "sold_price": "₹50 L"},
        {"player_name": "Prashant Veer", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Daksh Kamra", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "DC": [
        {"player_name": "Sonny Baker", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹24 Cr"},
        {"player_name": "Paul Walter", "role": "Batter", "base_price": "₹50 L", "sold_price": "₹5.20 Cr"},
        {"player_name": "Mahli Beardman", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹4.40 Cr"},
        {"player_name": "Jaydev Unadkat", "role": "Bowler", "base_price": "₹1 Cr", "sold_price": "₹1 Cr"},
        {"player_name": "Sukhdeep Singh Bajwa", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹1 Cr"},
        {"player_name": "Ashwin Hebbar", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Sahil Parakh", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Vivek Shelar", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Aryaman Singh", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "GT": [
        {"player_name": "Anrich Nortje", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹3.20 Cr"},
        {"player_name": "Md. Kounain Qureshi", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Yash Rathod", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "KKR": [
        {"player_name": "Ben Stokes", "role": "All-Rounder", "base_price": "₹2 Cr", "sold_price": "₹14 Cr"},
        {"player_name": "Dan Lawrence", "role": "All-Rounder", "base_price": "₹2 Cr", "sold_price": "₹9 Cr"},
        {"player_name": "Nehal Wadhera", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹6 Cr"},
        {"player_name": "Shamar Joseph", "role": "Bowler", "base_price": "₹75 L", "sold_price": "₹75 L"},
        {"player_name": "Rahul Tripathi", "role": "Wicket-Keeper", "base_price": "₹75 L", "sold_price": "₹75 L"},
        {"player_name": "Onkar Tarmale", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Yudhvir Singh", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Sairaj Patil", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "LSG": [
        {"player_name": "Siddharth Joon", "role": "Wicket-Keeper", "base_price": "₹30 L", "sold_price": "₹19.75 Cr"},
        {"player_name": "Uday Saharan", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹6.40 Cr"},
        {"player_name": "Deepak Chahar", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹4 Cr"},
        {"player_name": "Spencer Johnson", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹2 Cr"},
        {"player_name": "Dushmantha Chameera", "role": "Bowler", "base_price": "₹1 Cr", "sold_price": "₹1 Cr"},
        {"player_name": "Raj Limbani", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Rohan Rana", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Emanjot Singh Chahal", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "MI": [
        {"player_name": "Matheesha Pathirana", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹28 Cr"},
        {"player_name": "Jhathavedh Subramanyan", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Navpreet Singh", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Rahul Kumar", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "SDNV Prasad", "role": "Wicket-Keeper", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Divyansh Joshi", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Krish Bhagat", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Kartik Yadav", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "PBKS": [
        {"player_name": "Trent Boult", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹5.20 Cr"},
        {"player_name": "Akash Deep", "role": "Bowler", "base_price": "₹1 Cr", "sold_price": "₹3.20 Cr"},
        {"player_name": "Richard Gleeson", "role": "Bowler", "base_price": "₹1.50 Cr", "sold_price": "₹1.50 Cr"},
        {"player_name": "Nikhil Chaudhary", "role": "All-Rounder", "base_price": "₹1 Cr", "sold_price": "₹1 Cr"},
        {"player_name": "Tejasvi Dahiya", "role": "Wicket-Keeper", "base_price": "₹30 L", "sold_price": "₹80 L"},
        {"player_name": "Kartik Chadha", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹65 L"},
        {"player_name": "Aman Khan", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "RR": [
        {"player_name": "Nahid Rana", "role": "Bowler", "base_price": "₹2 Cr", "sold_price": "₹15 Cr"},
        {"player_name": "James Coles", "role": "All-Rounder", "base_price": "₹75 L", "sold_price": "₹7.20 Cr"},
        {"player_name": "Vikalp Tiwari", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹2.60 Cr"},
        {"player_name": "Pukhraj Mann", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Kodimela Himateja", "role": "Batter", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "JJ Basson", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "RCB": [
        {"player_name": "Tom Curran", "role": "All-Rounder", "base_price": "₹2 Cr", "sold_price": "₹2 Cr"},
        {"player_name": "Shahrukh Khan", "role": "Batter", "base_price": "₹1 Cr", "sold_price": "₹1.60 Cr"},
        {"player_name": "Manvanth Kumar", "role": "All-Rounder", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Pratyush Kumar", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
        {"player_name": "Badal Rawat", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],

    "SRH": [
        {"player_name": "Bailapudi Yeswanth", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹15.25 Cr"},
        {"player_name": "Shai Hope", "role": "Wicket-Keeper", "base_price": "₹2 Cr", "sold_price": "₹3.80 Cr"},
        {"player_name": "Ravi Singh", "role": "Wicket-Keeper", "base_price": "₹30 L", "sold_price": "₹3.20 Cr"},
        {"player_name": "Abishek Porel", "role": "Wicket-Keeper", "base_price": "₹30 L", "sold_price": "₹3 Cr"},
        {"player_name": "Shimron Hetmyer", "role": "Batter", "base_price": "₹2 Cr", "sold_price": "₹2 Cr"},
        {"player_name": "Rachin Ravindra", "role": "All-Rounder", "base_price": "₹2 Cr", "sold_price": "₹2 Cr"},
        {"player_name": "Abhilash Shetty", "role": "Bowler", "base_price": "₹30 L", "sold_price": "₹30 L"},
    ],
}

# ============================================================
# MANUAL STRONGEST AND WEAKEST DEPARTMENTS
# ============================================================

MANUAL_DEPARTMENT_ASSESSMENTS = {
    "MI": {
        "strongest_department": "Pace Bowling",
        "key_strength_players": "Jasprit Bumrah, Arshdeep Singh, Matheesha Pathirana",
        "weakest_department": "Lower-Middle Order / Finishing",
        "key_vulnerability": "Trading away Hardik Pandya left a finishing gap reliant on uncapped domestic all-rounders.",
    },
    "SRH": {
        "strongest_department": "Top-Order Batting & Spin",
        "key_strength_players": "Abhishek Sharma, Ishan Kishan, Heinrich Klaasen, Bailapudi Yeswanth",
        "weakest_department": "Indian Pace Depth",
        "key_vulnerability": "Heavy reliance on Pat Cummins, Nathan Ellis, and injury-prone T. Natarajan and Khaleel Ahmed.",
    },
    "RCB": {
        "strongest_department": "Batting Core & New-Ball Pace",
        "key_strength_players": "Virat Kohli, Rajat Patidar, Phil Salt, Tim David, Josh Hazlewood, Bhuvneshwar Kumar",
        "weakest_department": "Frontline Spin",
        "key_vulnerability": "Spin attack leans heavily on Krunal Pandya and Suyash Sharma without a proven international wrist-spinner.",
    },
    "GT": {
        "strongest_department": "Top-Order & All-Round Bowling",
        "key_strength_players": "Shubman Gill, Sai Sudharsan, Jos Buttler, Rashid Khan, Kagiso Rabada, Mohammed Siraj",
        "weakest_department": "Middle-Order Power Hitting",
        "key_vulnerability": "Missing a proven Indian middle-order enforcer behind the top three and Rahul Tewatia.",
    },
    "PBKS": {
        "strongest_department": "All-Rounders",
        "key_strength_players": "Hardik Pandya, Marcus Stoinis, Azmatullah Omarzai, Cooper Connolly, Shashank Singh",
        "weakest_department": "Death Bowling",
        "key_vulnerability": "Missing out on Matheesha Pathirana left them reliant on Trent Boult and domestic pacers at the death.",
    },
    "DC": {
        "strongest_department": "Wicketkeeper-Batters & Middle Order",
        "key_strength_players": "KL Rahul, Rishabh Pant, Tristan Stubbs, David Miller, Axar Patel",
        "weakest_department": "Frontline Spin & Proven Death Pace",
        "key_vulnerability": "No direct replacement for traded Kuldeep Yadav; expensive recruit Sonny Baker is unproven in IPL death overs.",
    },
    "RR": {
        "strongest_department": "Opening Batting & Strike Pace",
        "key_strength_players": "Yashasvi Jaiswal, Vaibhav Sooryavanshi, Jofra Archer, Mohammed Shami, Nahid Rana",
        "weakest_department": "Lower-Order Finishing",
        "key_vulnerability": "Releasing Shimron Hetmyer leaves finishing duties heavily on Ravindra Jadeja and Donovan Ferreira.",
    },
    "KKR": {
        "strongest_department": "Spin & Power All-Rounders",
        "key_strength_players": "Sunil Narine, Varun Chakaravarthy, Ben Stokes, Cameron Green, Rinku Singh",
        "weakest_department": "Indian Pace Attack",
        "key_vulnerability": "Release of Matheesha Pathirana leaves pace duties on Harshit Rana, Vaibhav Arora, and injury-prone all-rounders.",
    },
    "LSG": {
        "strongest_department": "Overseas Batting & Spin",
        "key_strength_players": "Nicholas Pooran, Aiden Markram, Josh Inglis, Kuldeep Yadav, Digvesh Rathi",
        "weakest_department": "Pace Fitness & Lower-Order Depth",
        "key_vulnerability": "Mayank Yadav and Mohsin Khan carry recurring injury histories; heavily reliant on uncapped ₹19.75 Cr buy Siddharth Joon.",
    },
    "CSK": {
        "strongest_department": "Top-Order Batting & Spin",
        "key_strength_players": "Ruturaj Gaikwad, Sanju Samson, Shivam Dube, Noor Ahmad, Rahul Chahar, Akeal Hosein",
        "weakest_department": "Death Bowling & Finishing",
        "key_vulnerability": "Post-MS Dhoni retirement and Liam Livingstone's IPL exit, finishing and death overs (Avesh Khan, Tushar Deshpande) look thin.",
    },
}

# ============================================================
# ROLE-BY-ROLE LEADERS AND LAGGARDS
# ============================================================

ROLE_BY_ROLE_ASSESSMENTS = [
    {
        "category": "Best Batting Unit",
        "leaders": ["SRH", "RCB"],
        "description": "Sunrisers Hyderabad and Royal Challengers Bengaluru combine explosive Indian cores with proven overseas power hitters.",
    },
    {
        "category": "Best Pace Attack",
        "leaders": ["MI", "GT"],
        "description": "Mumbai Indians edge out Gujarat Titans with an elite three-phase seam trio of Jasprit Bumrah, Arshdeep Singh and Matheesha Pathirana.",
    },
    {
        "category": "Best Spin Attack",
        "leaders": ["KKR", "CSK"],
        "description": "Kolkata Knight Riders, with Sunil Narine and Varun Chakaravarthy, and Chennai Super Kings, with Noor Ahmad, Rahul Chahar and Akeal Hosein, hold the deepest spin arsenals.",
    },
    {
        "category": "Best All-Rounder Core",
        "leaders": ["PBKS"],
        "description": "Punjab Kings lead the league after pairing traded-in Hardik Pandya with Marcus Stoinis, Azmatullah Omarzai and Cooper Connolly.",
    },
]

MAX_SQUAD_SIZE = 25
MAX_OVERSEAS_PLAYERS = 8
ROLE_TARGETS = {"Batter": 5, "Wicket-Keeper": 2, "All-Rounder": 4, "Bowler": 6}
CAPABILITY_TARGETS = {"batting_depth": 10, "wicketkeeping_depth": 2, "bowling_depth": 10}
ROLE_BALANCE_RANGES = {"Batter": (4, 7), "Wicket-Keeper": (2, 4), "All-Rounder": (3, 6), "Bowler": (7, 11)}
SPECIALIST_BALANCE_RANGES = {"specialist_batters": (4, 7), "specialist_bowlers": (7, 10), "all_rounders": (3, 6)}
CAPABILITY_BALANCE_RANGES = {"batting_depth": (11, 15), "wicketkeeping_depth": (2, 4), "bowling_depth": (14, 18)}
SCORING_WEIGHTS = {"primary_role_distribution": 25, "specialist_composition": 20, "capability_balance": 25, "squad_completion": 15, "overseas_balance": 15}
OVERSEAS_MIN_SHARE = 0.15
OVERSEAS_MAX_SHARE = 0.32
OVERSEAS_IDEAL_SHARE = 0.235
ROLE_ALIASES = {
    "batsman": "Batter", "batter": "Batter", "bat": "Batter",
    "wicketkeeper": "Wicket-Keeper", "wicket keeper": "Wicket-Keeper",
    "wicket keeper batter": "Wicket-Keeper", "wicketkeeper batter": "Wicket-Keeper",
    "wicket keeper batsman": "Wicket-Keeper", "wicketkeeper batsman": "Wicket-Keeper", "wk": "Wicket-Keeper",
    "allrounder": "All-Rounder", "all rounder": "All-Rounder",
    "bowler": "Bowler", "bowling": "Bowler",
}
ROLE_ORDER = ["Batter", "Wicket-Keeper", "All-Rounder", "Bowler"]
EXPERIENCE_DEPARTMENTS = {role: role for role in ROLE_ORDER}


def clean_text(value: Any) -> str:
    if value is None:
        return ""
    try:
        import pandas as pd
        if pd.isna(value):
            return ""
    except (TypeError, ValueError):
        pass
    text = str(value).strip()
    return "" if text.lower() in {"nan", "none", "null", "nat", "<na>"} else text


def normalize_role(value: Any) -> str:
    role = clean_text(value).lower().replace("-", " ").replace("_", " ")
    role = " ".join(role.split())
    if role in ROLE_ALIASES:
        return ROLE_ALIASES[role]
    if "wicketkeeper" in role or "wicket keeper" in role:
        return "Wicket-Keeper"
    if "allrounder" in role or "all rounder" in role:
        return "All-Rounder"
    if "batter" in role or "batsman" in role or "batting" in role:
        return "Batter"
    if "bowler" in role or "bowling" in role:
        return "Bowler"
    return "Unknown"


def normalize_team(value: Any) -> str:
    return clean_text(value).upper()


def to_number(value: Any) -> float | None:
    try:
        if value is None:
            return None
        text = str(value).strip().replace(",", "").replace("₹", "")
        if not text or text.lower() in {"nan", "none", "null", "<na>"}:
            return None
        if text.lower().endswith("cr"):
            return float(text[:-2].strip())
        if text.lower().endswith("l"):
            return float(text[:-1].strip()) / 100
        number = float(text)
        return number if number >= 0 else None
    except (ValueError, TypeError):
        return None


def get_value(row: dict, *keys, default=None):
    normalized = {str(key).strip().lower().replace("_", " "): value for key, value in row.items()}
    for key in keys:
        lookup = key.strip().lower().replace("_", " ")
        if lookup in normalized and clean_text(normalized[lookup]):
            return normalized[lookup]
    return default


def dataframe_records(dataset: Any) -> list[dict]:
    if dataset is None:
        return []
    if hasattr(dataset, "to_dict"):
        try:
            return dataset.to_dict(orient="records")
        except TypeError:
            pass
    if isinstance(dataset, list):
        return [item if isinstance(item, dict) else {} for item in dataset]
    if isinstance(dataset, dict):
        return [dataset]
    return []


def is_overseas(status=None, country=None) -> bool:
    status_text = clean_text(status).lower()
    country_text = clean_text(country).lower()
    if status_text in {"overseas", "foreign", "international"}:
        return True
    if country_text:
        return country_text not in {"india", "indian", "ind"}
    return False


def prepare_player(row: dict, team: str, source: str, previous_team: str | None = None) -> dict | None:
    player_name = clean_text(get_value(row, "player_name", "player", "name", "player name"))
    if not player_name:
        return None
    status = clean_text(get_value(row, "status", "player_status"))
    country = clean_text(get_value(row, "country", "nationality"))
    original_role = clean_text(get_value(row, "role_detail", "role", "player_role", "specialism"))
    role_value = get_value(row, "role", "player_role", "specialism", default=original_role)
    role = normalize_role(role_value)
    price = to_number(get_value(row, "final_price_lakh", "final_price", "price", "sold_price", "salary", "amount_lakh", "amount"))
    matches = to_number(get_value(row, "ipl_matches", "total_ipl_matches", "ipl_matches_played", "matches_played", "ipl matches", "matches"))
    return {
        "player_name": player_name,
        "team": normalize_team(team),
        "previous_team": normalize_team(previous_team) if previous_team else None,
        "status": status,
        "role": role,
        "role_detail": original_role or role,
        "country": country,
        "is_overseas": is_overseas(status, country),
        "source": source,
        "price": price,
        "ipl_matches": int(matches) if matches is not None and float(matches).is_integer() else (int(matches) if matches is not None else None),
    }


def unique_players(players: list[dict]) -> list[dict]:
    """Deduplicate by player name while retaining the richest record.

    Trade records are preferred over retained-list duplicates because they
    carry previous-team information. Missing role, country and IPL-match
    values are filled from the duplicate record rather than discarded.
    """
    unique = {}
    for player in players:
        key = clean_text(player.get("player_name")).casefold()
        if not key:
            continue
        current = unique.get(key)
        if current is None:
            unique[key] = dict(player)
            continue

        incoming_is_trade = player.get("source") == "Trade"
        current_is_trade = current.get("source") == "Trade"
        merged = dict(current)
        for field in ("role", "role_detail", "country", "ipl_matches", "status", "price"):
            if merged.get(field) in (None, "", "Unknown") and player.get(field) not in (None, "", "Unknown"):
                merged[field] = player[field]
        if incoming_is_trade and not current_is_trade:
            merged.update({k: v for k, v in player.items() if v not in (None, "", "Unknown")})
        elif current_is_trade and not incoming_is_trade:
            for field, value in player.items():
                if merged.get(field) in (None, "", "Unknown") and value not in (None, "", "Unknown"):
                    merged[field] = value
        unique[key] = merged
    return list(unique.values())


def get_player_capabilities(player: dict) -> dict:
    role = player.get("role", "Unknown")
    detail = clean_text(player.get("role_detail", "")).lower().replace("-", " ").replace("_", " ")
    detail = " ".join(detail.split())
    wk_batter = role == "Wicket-Keeper" and ("batter" in detail or "batsman" in detail)
    wk = role == "Wicket-Keeper"
    all_rounder = role == "All-Rounder"
    specialist_batter = role == "Batter"
    specialist_bowler = role == "Bowler"
    return {
        "batting": specialist_batter or wk_batter or all_rounder,
        "wicketkeeping": wk,
        "bowling": specialist_bowler or all_rounder,
        "specialist_batter": specialist_batter,
        "wicketkeeper_batter": wk_batter,
        "all_rounder": all_rounder,
        "specialist_bowler": specialist_bowler,
    }


def calculate_capability_composition(players: list[dict]) -> dict:
    keys = ["batting_depth", "wicketkeeping_depth", "bowling_depth", "specialist_batters", "wicketkeeper_batters", "all_rounders", "specialist_bowlers"]
    counts = {key: 0 for key in keys}
    names = {key: [] for key in keys}
    mapping = {"batting": "batting_depth", "wicketkeeping": "wicketkeeping_depth", "bowling": "bowling_depth", "specialist_batter": "specialist_batters", "wicketkeeper_batter": "wicketkeeper_batters", "all_rounder": "all_rounders", "specialist_bowler": "specialist_bowlers"}
    for player in players:
        caps = get_player_capabilities(player)
        for cap, output in mapping.items():
            if caps[cap]:
                counts[output] += 1
                names[output].append(player["player_name"])
    return {"counts": counts, "players": names}


def get_player_records(datasets: dict):
    retained_records = dataframe_records(datasets.get("retained"))
    traded_records = dataframe_records(datasets.get("traded"))
    auction_records = dataframe_records(datasets.get("auction_results"))
    before_players, auction_purchases = [], []
    for row in retained_records:
        team = normalize_team(get_value(row, "team", "current_team"))
        if team in TEAM_NAMES:
            player = prepare_player(row, team, "Retained")
            if player:
                before_players.append(player)
    for row in traded_records:
        team = normalize_team(get_value(row, "team", "new_team", "destination_team", "current_team"))
        previous = normalize_team(get_value(row, "previous_team", "old_team", "from_team", "previous franchise"))
        if team in TEAM_NAMES:
            player = prepare_player(row, team, "Trade", previous or None)
            if player:
                before_players.append(player)
    for row in auction_records:
        status = clean_text(get_value(row, "status", "auction_status")).lower()
        team = normalize_team(get_value(row, "team", "sold_to", "franchise"))
        if status not in {"sold", "purchased"} or team not in TEAM_NAMES:
            continue
        player = prepare_player(row, team, "Auction")
        if player:
            auction_purchases.append(player)
    return unique_players(before_players), unique_players(auction_purchases)


def calculate_squad_composition(players: list[dict]) -> dict:
    role_counts = Counter(player["role"] for player in players)
    overseas = sum(1 for player in players if player["is_overseas"])
    total = len(players)
    roles = {role: role_counts.get(role, 0) for role in ROLE_ORDER}
    capabilities = calculate_capability_composition(players)
    return {
        "total_players": total, "overseas_players": overseas,
        "indian_players": total - overseas, "roles": roles,
        "capabilities": capabilities,
        "remaining_squad_slots": max(0, MAX_SQUAD_SIZE - total),
        "remaining_overseas_slots": max(0, MAX_OVERSEAS_PLAYERS - overseas),
        "squad_limit_exceeded": total > MAX_SQUAD_SIZE,
        "overseas_limit_exceeded": overseas > MAX_OVERSEAS_PLAYERS,
    }


def calculate_range_score(count: float, minimum: int, maximum: int) -> float:
    if minimum <= count <= maximum:
        ideal = (minimum + maximum) / 2
        distance = abs(count - ideal)
        return max(0.0, 1.0 - 0.10 * distance / max((maximum - minimum) / 2, 1))
    if count < minimum:
        return max(0.0, 1.0 - 0.50 * (minimum - count) / max(minimum, 1))
    return max(0.0, 1.0 - 0.50 * (count - maximum) / max(maximum, 1))


def calculate_category_score(counts: dict, reference_ranges: dict, weight: float) -> float:
    scores = [calculate_range_score(counts.get(category, 0), low, high) for category, (low, high) in reference_ranges.items()]
    return (sum(scores) / len(scores)) * weight if scores else 0.0


def calculate_primary_role_score(composition: dict) -> float:
    roles = composition.get("roles", {})
    caps = composition.get("capabilities", {}).get("counts", {})
    effective = dict(roles)
    effective["Batter"] = roles.get("Batter", 0) + caps.get("wicketkeeper_batters", 0)
    return calculate_category_score(effective, ROLE_BALANCE_RANGES, SCORING_WEIGHTS["primary_role_distribution"])


def calculate_specialist_composition_score(composition: dict) -> float:
    caps = composition.get("capabilities", {}).get("counts", {})
    values = {key: caps.get(key, 0) for key in SPECIALIST_BALANCE_RANGES}
    return calculate_category_score(values, SPECIALIST_BALANCE_RANGES, SCORING_WEIGHTS["specialist_composition"])


def calculate_capability_score(composition: dict) -> float:
    caps = composition.get("capabilities", {}).get("counts", {})
    values = {key: caps.get(key, 0) for key in CAPABILITY_BALANCE_RANGES}
    return calculate_category_score(values, CAPABILITY_BALANCE_RANGES, SCORING_WEIGHTS["capability_balance"])


def calculate_squad_completion_score(composition: dict) -> float:
    total = composition["total_players"]
    return 0.0 if total > MAX_SQUAD_SIZE else min(total / MAX_SQUAD_SIZE, 1.0) * SCORING_WEIGHTS["squad_completion"]


def calculate_nationality_balance_score(composition: dict) -> float:
    total, overseas = composition["total_players"], composition["overseas_players"]
    if total == 0 or overseas > MAX_OVERSEAS_PLAYERS:
        return 0.0
    share = overseas / total
    if OVERSEAS_MIN_SHARE <= share <= OVERSEAS_MAX_SHARE:
        max_dist = max(OVERSEAS_IDEAL_SHARE - OVERSEAS_MIN_SHARE, OVERSEAS_MAX_SHARE - OVERSEAS_IDEAL_SHARE)
        ratio = 1.0 - 0.10 * abs(share - OVERSEAS_IDEAL_SHARE) / max_dist
    elif share < OVERSEAS_MIN_SHARE:
        ratio = max(0.0, 1.0 - 0.50 * (OVERSEAS_MIN_SHARE - share) / OVERSEAS_MIN_SHARE)
    else:
        ratio = max(0.0, 1.0 - 0.50 * (share - OVERSEAS_MAX_SHARE) / (1.0 - OVERSEAS_MAX_SHARE))
    return ratio * SCORING_WEIGHTS["overseas_balance"]


def calculate_balance_breakdown(composition: dict) -> dict:
    result = {
        "primary_role_distribution": round(calculate_primary_role_score(composition), 2),
        "specialist_composition": round(calculate_specialist_composition_score(composition), 2),
        "capability_balance": round(calculate_capability_score(composition), 2),
        "squad_completion": round(calculate_squad_completion_score(composition), 2),
        "overseas_balance": round(calculate_nationality_balance_score(composition), 2),
    }
    total = sum(result.values())
    result["total_score"] = round(total, 2)
    result["score_out_of_10"] = round(total / 10, 2)
    return result


def calculate_balance_score(composition: dict) -> float:
    return calculate_balance_breakdown(composition)["score_out_of_10"]


def get_balance_rating(score: float) -> str:
    if score >= 9: return "Excellent"
    if score >= 8: return "Very Good"
    if score >= 7: return "Good"
    if score >= 6: return "Moderate"
    return "Needs Improvement"


def analyze_role_depth(composition: dict) -> dict:
    strengths, weaknesses, departments = [], [], {}
    for role, target in ROLE_TARGETS.items():
        count = composition["roles"].get(role, 0)
        shortage, excess = max(0, target - count), max(0, count - target)
        coverage = min(count / target, 1.0) * 100
        if count >= target:
            status = "Adequate"
            strengths.append(f"{role} department has {count} players against a reference target of {target}.")
        elif count:
            status = "Below Target"
            weaknesses.append(f"{role} department has {count} players and is short by {shortage} against the reference target.")
        else:
            status = "Missing"
            weaknesses.append(f"No players are currently listed in the {role} department.")
        departments[role] = {"count": count, "target": target, "shortage": shortage, "excess": excess, "coverage": round(coverage, 1), "status": status}
    return {"strengths": strengths, "weaknesses": weaknesses, "departments": departments}


def calculate_department_experience(players: list[dict]) -> list[dict]:
    ratings = []
    for role in ROLE_ORDER:
        department = [p for p in players if p.get("role") == role]
        matches = [to_number(p.get("ipl_matches")) for p in department]
        available = [m for m in matches if m is not None]
        count = len(department)
        avg = sum(available) / len(available) if available else None
        ratings.append({
            "department": role, "total_players": count,
            "players_with_experience": len(available),
            "players_without_experience": count - len(available),
            "experience_coverage": round(len(available) / count * 100, 1) if count else 0,
            "average_ipl_matches": round(avg, 1) if avg is not None else None,
            "experience_status": "Available" if available else "Insufficient Data",
        })
    return ratings


def get_experience_department_ratings(players: list[dict]) -> list[dict]:
    experience = calculate_department_experience(players)
    analysis = analyze_role_depth(calculate_squad_composition(players))
    result = []
    for item in experience:
        role = item["department"]
        structural = analysis["departments"][role]
        result.append({
            "department": role, "players": item["total_players"], "target": structural["target"],
            "score": structural["coverage"], "role_coverage": structural["coverage"],
            "average_ipl_matches": item["average_ipl_matches"],
            "players_with_experience": item["players_with_experience"],
            "players_without_experience": item["players_without_experience"],
            "experience_coverage": item["experience_coverage"],
            "experience_status": item["experience_status"], "status": item["experience_status"],
        })
    return result


def get_strongest_and_weakest_departments(department_ratings: list[dict]) -> dict:
    """
    Strongest department is based on squad size.
    Weakest department is based on the lowest available average IPL matches.

    Missing match records are excluded from the experience average. They are
    never silently converted to zero.
    """
    departments_with_players = [
        item for item in department_ratings
        if int(item.get("players", 0) or 0) > 0
    ]

    if not departments_with_players:
        return {
            "strongest_department": "Insufficient Data",
            "weakest_department": "Insufficient Data",
            "strongest_department_player_count": 0,
            "strongest_average_ipl_matches": None,
            "weakest_average_ipl_matches": None,
        }

    strongest = max(
        departments_with_players,
        key=lambda item: int(item.get("players", 0) or 0),
    )

    departments_with_experience = [
        item for item in departments_with_players
        if item.get("average_ipl_matches") is not None
    ]

    weakest = (
        min(
            departments_with_experience,
            key=lambda item: float(item["average_ipl_matches"]),
        )
        if departments_with_experience
        else None
    )

    return {
        "strongest_department": strongest["department"],
        "weakest_department": weakest["department"] if weakest else "Insufficient Data",
        "strongest_department_player_count": int(strongest.get("players", 0) or 0),
        # Kept for response compatibility; strongest is no longer ranked by experience.
        "strongest_average_ipl_matches": strongest.get("average_ipl_matches"),
        "weakest_average_ipl_matches": (
            round(float(weakest["average_ipl_matches"]), 1) if weakest else None
        ),
    }


def get_player_summary(players: list[dict]) -> dict:
    experienced = [p for p in players if p.get("ipl_matches") is not None]
    return {
        "total_players": len(players),
        "indian_players": sum(not p["is_overseas"] for p in players),
        "overseas_players": sum(p["is_overseas"] for p in players),
        "players_with_ipl_experience": len(experienced),
        "players_without_ipl_experience": len(players) - len(experienced),
        "average_ipl_matches": round(sum(p["ipl_matches"] for p in experienced) / len(experienced), 1) if experienced else None,
        "roles": dict(Counter(p["role"] for p in players)),
        "capabilities": calculate_capability_composition(players),
    }


def get_players_by_role(players: list[dict]) -> dict:
    return {role: [p for p in players if p["role"] == role] for role in ROLE_ORDER}


def analyze_acquisition_impact(before_composition: dict, after_composition: dict, purchases: list[dict]) -> list[dict]:
    before_roles, after_roles = before_composition["roles"], after_composition["roles"]
    result = []
    for player in purchases:
        role = player["role"]
        before_count, after_count = before_roles.get(role, 0), after_roles.get(role, 0)
        target = ROLE_TARGETS.get(role)
        if target is None:
            addressed, contribution = False, "Unclassified role"
        elif before_count < target:
            addressed, contribution = True, "Addresses an existing role shortage"
        elif after_count > target:
            addressed, contribution = False, "Adds depth beyond the reference target"
        else:
            addressed, contribution = False, "Adds depth to the department"
        caps = get_player_capabilities(player)
        added = [label for label, key in [("Batting", "batting"), ("Wicketkeeping", "wicketkeeping"), ("Bowling", "bowling")] if caps[key]]
        result.append({
            "player_name": player["player_name"], "role": role, "role_detail": player.get("role_detail", role),
            "country": player["country"], "is_overseas": player["is_overseas"],
            "previous_team": player["previous_team"], "ipl_matches": player.get("ipl_matches"),
            "contribution": contribution, "addresses_gap": addressed,
            "before_role_count": before_count, "after_role_count": after_count, "capabilities_added": added,
        })
    return result


def get_role_changes(before_composition: dict, after_composition: dict) -> list[dict]:
    result = []
    for role in ROLE_ORDER:
        before, after = before_composition["roles"].get(role, 0), after_composition["roles"].get(role, 0)
        result.append({"role": role, "before": before, "after": after, "change": after - before, "target": ROLE_TARGETS[role], "before_shortage": max(0, ROLE_TARGETS[role] - before), "after_shortage": max(0, ROLE_TARGETS[role] - after)})
    return result


def get_capability_changes(before_composition: dict, after_composition: dict) -> list[dict]:
    before, after = before_composition["capabilities"]["counts"], after_composition["capabilities"]["counts"]
    labels = {"batting_depth": "Batting Depth", "wicketkeeping_depth": "Wicketkeeping Depth", "bowling_depth": "Bowling Depth", "specialist_batters": "Specialist Batters", "wicketkeeper_batters": "Wicketkeeper-Batters", "all_rounders": "All-Rounders", "specialist_bowlers": "Specialist Bowlers"}
    return [{"capability": key, "label": label, "before": before.get(key, 0), "after": after.get(key, 0), "change": after.get(key, 0) - before.get(key, 0)} for key, label in labels.items()]


def generate_swot(before_composition: dict, after_composition: dict, before_score: float, after_score: float, purchases: list[dict], department_ratings: list[dict] | None = None) -> dict:
    before_analysis, after_analysis = analyze_role_depth(before_composition), analyze_role_depth(after_composition)
    strengths, weaknesses, opportunities, threats = [], [], [], []
    department_ratings = department_ratings or []
    exp = get_strongest_and_weakest_departments(department_ratings)
    for role, department in after_analysis["departments"].items():
        if department["status"] == "Adequate":
            strengths.append(f"{role} department meets the reference squad target with {department['count']} players.")
    if after_composition["indian_players"] > 0:
        strengths.append(f"The squad contains {after_composition['indian_players']} Indian players.")
    if after_score > before_score:
        strengths.append(f"Structural balance improved by {round(after_score - before_score, 1)} points after the auction.")
    if exp["strongest_department"] != "Insufficient Data":
        strengths.append(
            f"{exp['strongest_department']} is the largest department with "
            f"{exp['strongest_department_player_count']} players."
        )
    caps = after_composition["capabilities"]["counts"]
    for key, label in [("batting_depth", "batting capability"), ("wicketkeeping_depth", "wicketkeeping options"), ("bowling_depth", "bowling capability")]:
        if caps[key] > 0:
            strengths.append(f"The squad has {caps[key]} players classified with {label}.")
    weaknesses.extend(after_analysis["weaknesses"])
    if exp["weakest_department"] != "Insufficient Data":
        weak = next(x for x in department_ratings if x["department"] == exp["weakest_department"])
        weaknesses.append(f"{exp['weakest_department']} has the lowest average IPL career experience at {exp['weakest_average_ipl_matches']} matches per player, based on {weak['players_with_experience']} player records.")
    if after_composition["remaining_squad_slots"] > 0:
        weaknesses.append(f"The squad has {after_composition['remaining_squad_slots']} unfilled squad positions.")
    if after_composition["overseas_limit_exceeded"]:
        weaknesses.append("The overseas-player count exceeds the configured squad limit.")
    if after_composition["total_players"] > MAX_SQUAD_SIZE:
        weaknesses.append("The squad exceeds the configured maximum squad size.")
    for role, department in after_analysis["departments"].items():
        if department["shortage"] > 0:
            opportunities.append(f"Future squad planning can prioritize {role}, where the current squad is short by {department['shortage']} against the reference target.")
    if exp["weakest_department"] != "Insufficient Data":
        opportunities.append(f"Future recruitment and development can focus on increasing IPL experience in the {exp['weakest_department']} department.")
    if after_composition["remaining_squad_slots"] > 0:
        opportunities.append("Remaining squad positions can be used to address identified role shortages and experience gaps.")
    addressed = [p for p in purchases if p["addresses_gap"]]
    if addressed:
        opportunities.append(f"{len(addressed)} auction purchase(s) addressed a department that was below its reference target before the auction.")
    if after_score < 6:
        threats.append("The squad has significant structural gaps against the configured role targets.")
    if after_composition["overseas_players"] >= MAX_OVERSEAS_PLAYERS:
        threats.append("The configured overseas-player limit has been reached.")
    if after_composition["remaining_squad_slots"] == 0:
        threats.append("The squad has no remaining positions under the configured squad-size limit.")
    if not threats:
        threats.append("Player availability, form, fitness and match-specific suitability are not evaluated by the current dataset.")
    if not strengths:
        strengths.append("No department currently meets the configured reference target.")
    if not weaknesses:
        weaknesses.append("No role-count shortage or experience weakness was identified from the available data.")
    if not opportunities:
        opportunities.append("No additional structural opportunity was identified from the available squad data.")
    return {"strengths": strengths, "weaknesses": weaknesses, "opportunities": opportunities, "threats": threats}


def calculate_team_swot(team: str, all_before_players: list[dict], all_purchases: list[dict]) -> dict:
    before_players = unique_players([p for p in all_before_players if p["team"] == team])
    purchases = unique_players([p for p in all_purchases if p["team"] == team])
    after_players = unique_players(before_players + purchases)
    before_comp = calculate_squad_composition(before_players)
    after_comp = calculate_squad_composition(after_players)
    before_breakdown, after_breakdown = calculate_balance_breakdown(before_comp), calculate_balance_breakdown(after_comp)
    before_score, after_score = before_breakdown["score_out_of_10"], after_breakdown["score_out_of_10"]
    before_analysis, after_analysis = analyze_role_depth(before_comp), analyze_role_depth(after_comp)
    role_changes = get_role_changes(before_comp, after_comp)
    capability_changes = get_capability_changes(before_comp, after_comp)
    impact = analyze_acquisition_impact(before_comp, after_comp, purchases)
    # Remove dynamically sourced prices from SWOT purchase records.
    display_purchases = [
    {key: value for key, value in player.items() if key != "price"}
    for player in purchases
]
    before_ratings = get_experience_department_ratings(before_players)
    after_ratings = get_experience_department_ratings(after_players)
    before_exp = get_strongest_and_weakest_departments(before_ratings)
    after_exp = get_strongest_and_weakest_departments(after_ratings)
    swot = generate_swot(before_comp, after_comp, before_score, after_score, impact, after_ratings)
    improved = [x["role"] for x in role_changes if x["change"] > 0]
    gaps = [x for x in role_changes if x["after_shortage"] > 0]
    addressed = [x for x in impact if x["addresses_gap"]]
    before_map = {x["department"]: x for x in before_ratings}
    after_map = {x["department"]: x for x in after_ratings}
    experience_changes = []
    for role in ROLE_ORDER:
        b, a = before_map[role], after_map[role]
        bv, av = b["average_ipl_matches"], a["average_ipl_matches"]
        experience_changes.append({"department": role, "before_average_ipl_matches": bv, "after_average_ipl_matches": av, "change": round(av - bv, 1) if bv is not None and av is not None else None, "before_players_with_experience": b["players_with_experience"], "after_players_with_experience": a["players_with_experience"]})
    executive = {
        "team": team, "before_balance_score": before_score, "after_balance_score": after_score,
        "balance_improvement": round(after_score - before_score, 1),
        "before_rating": get_balance_rating(before_score), "after_rating": get_balance_rating(after_score),
        "total_purchases": len(purchases), "strongest_department": after_exp["strongest_department"],
        "weakest_department": after_exp["weakest_department"],
        "strongest_department_player_count": after_exp["strongest_department_player_count"],
        "strongest_department_average_ipl_matches": after_exp["strongest_average_ipl_matches"],
        "weakest_department_average_ipl_matches": after_exp["weakest_average_ipl_matches"],
        "departments_improved": improved, "remaining_role_gaps": len(gaps),
    }
    report = {
        "executive_summary": executive,
        "before_auction_assessment": {"players": before_players, "player_summary": get_player_summary(before_players), "players_by_role": get_players_by_role(before_players), "department_ratings": before_ratings, "experience_analysis": before_exp, "strengths": before_analysis["strengths"], "weaknesses": before_analysis["weaknesses"]},
        "auction_assessment": {
    "total_purchases": len(purchases),
    "players": display_purchases,
    "acquisition_impact": impact,
    "gaps_addressed": addressed,
},
        "after_auction_assessment": {"players": after_players, "player_summary": get_player_summary(after_players), "players_by_role": get_players_by_role(after_players), "department_ratings": after_ratings, "experience_analysis": after_exp, "strengths": after_analysis["strengths"], "weaknesses": after_analysis["weaknesses"], "remaining_gaps": gaps},
        "role_changes": role_changes, "capability_changes": capability_changes, "experience_changes": experience_changes,
        "visualizations": {
            "role_comparison": [{"role": x["role"], "before": x["before"], "after": x["after"], "target": x["target"]} for x in role_changes],
            "capability_comparison": capability_changes,
            "department_comparison": [{"department": role, "before": before_map[role]["average_ipl_matches"], "after": after_map[role]["average_ipl_matches"]} for role in ROLE_ORDER],
            "nationality_comparison": {"before": {"indian": before_comp["indian_players"], "overseas": before_comp["overseas_players"]}, "after": {"indian": after_comp["indian_players"], "overseas": after_comp["overseas_players"]}},
            "balance_comparison": {"before": before_score, "after": after_score},
        },
    }
    return {
        "team": team,

        "before_auction": {
            "composition": before_comp,
            "balance_score": before_score,
            "balance_rating": get_balance_rating(before_score),
            "players": before_players,
        },

        "after_auction": {
            "composition": after_comp,
            "balance_score": after_score,
            "balance_rating": get_balance_rating(after_score),
            "players": after_players,
        },

        "balance_improvement": round(after_score - before_score, 1),

        "scoring_breakdown": {
            "before": before_breakdown,
            "after": after_breakdown,
        },

        "auction_purchases": display_purchases,

        "manual_auction_purchases": MANUAL_AUCTION_PURCHASES.get(team, []),

        "manual_department_assessment": MANUAL_DEPARTMENT_ASSESSMENTS.get(team, {}),

        "acquisitions": [
            {
                "player_name": p["player_name"],
                "role": p["role"],
                "role_detail": p.get("role_detail", p["role"]),
                "overseas": p["is_overseas"],
                "ipl_matches": p.get("ipl_matches"),
                "capabilities": [
                    label
                    for label, key in [
                        ("Batting", "batting"),
                        ("Wicketkeeping", "wicketkeeping"),
                        ("Bowling", "bowling"),
                    ]
                    if get_player_capabilities(p)[key]
                ],
            }
            for p in purchases
        ],

        "report": report,
    }


def calculate_swot_analysis() -> dict:
    datasets = get_all_datasets()
    before_players, purchases = get_player_records(datasets)
    teams = [calculate_team_swot(team, before_players, purchases) for team in TEAM_NAMES]
    rankings = []
    for data in teams:
        comp = data["after_auction"]["composition"]
        summary = data["report"]["executive_summary"]
        rankings.append({
            "team": data["team"], "balance_score": data["after_auction"]["balance_score"],
            "balance_rating": data["after_auction"]["balance_rating"], "balance_improvement": data["balance_improvement"],
            "total_players": comp["total_players"], "indian_players": comp["indian_players"], "overseas_players": comp["overseas_players"],
            "batting_depth": comp["capabilities"]["counts"]["batting_depth"], "wicketkeeping_depth": comp["capabilities"]["counts"]["wicketkeeping_depth"],
            "bowling_depth": comp["capabilities"]["counts"]["bowling_depth"], "strongest_department": summary["strongest_department"], "strongest_department_player_count": summary["strongest_department_player_count"], "weakest_department": summary["weakest_department"],
        })
    rankings.sort(key=lambda x: (x["balance_score"], x["balance_improvement"], x["total_players"]), reverse=True)
    for i, item in enumerate(rankings, 1): item["rank"] = i
    improvements = sorted(rankings, key=lambda x: x["balance_improvement"], reverse=True)[:5]
    total_before = sum(x["before_auction"]["composition"]["total_players"] for x in teams)
    total_after = sum(x["after_auction"]["composition"]["total_players"] for x in teams)
    total_purchases = sum(len(x["auction_purchases"]) for x in teams)
    avg_before = round(sum(x["before_auction"]["balance_score"] for x in teams) / len(teams), 1)
    avg_after = round(sum(x["after_auction"]["balance_score"] for x in teams) / len(teams), 1)
    overview = {
        "total_teams": len(teams), "total_players_before_auction": total_before, "total_auction_purchases": total_purchases,
        "total_players_after_auction": total_after, "average_balance_before": avg_before, "average_balance_after": avg_after,
        "average_balance_improvement": round(avg_after - avg_before, 1),
        "best_balanced_team": rankings[0]["team"] if rankings else None,
        "most_improved_team": improvements[0]["team"] if improvements else None,
    }
    methodology = {
        "before_auction": "Retained players and incoming traded players are included in the pre-auction squad.",
        "after_auction": "Pre-auction players plus players marked Sold/Purchased in the auction dataset.",
        "excluded_players": "Released players and unsold auction players are excluded from the final squad.",
        "max_squad_size": MAX_SQUAD_SIZE, "max_overseas_players": MAX_OVERSEAS_PLAYERS, "role_targets": ROLE_TARGETS,
        "dual_role_analysis": "Primary role composition is kept separate from capability counts. Wicketkeeper-batters contribute to batting and wicketkeeping depth. All-rounders contribute to batting and bowling depth.",
        "department_strength_method": "The strongest department is the role with the highest number of players. The weakest department is the role with the lowest average IPL career matches per player among players with available match data.",
        "experience_calculation": "Average IPL matches = sum of available IPL career matches divided by the number of players with available IPL match data in that department. Missing IPL match values are excluded rather than treated as zero.",
        "experience_data_coverage": "Each department reports its total player count, number of players with available IPL match records, number of missing records and experience-data coverage percentage.",
        "experience_limitation": "IPL matches are used as a proxy for IPL career exposure. They do not directly measure overall cricket experience, player quality, performance, consistency or ability.",
        "capability_limitations": "Capability counts represent role-based classifications, not verified batting or bowling performance. They do not establish batting position, bowling phase suitability or actual match effectiveness.",
        "rating_note": "Scores represent structural squad balance across primary roles, specialist composition, functional capability depth, squad completion and overseas composition. They do not predict actual IPL match performance.",
        "overseas_reference": "An overseas representation band of 15% to 32% is used as an analytical reference. It is not an official team-selection requirement.",
        "data_limitations": "The current dataset does not contain comprehensive historical batting, bowling or fielding statistics. Therefore, the analysis cannot reliably measure player quality, batting positions, powerplay ability, death bowling ability or match-winning performance.",
        "scoring_weights": SCORING_WEIGHTS, "capability_targets": CAPABILITY_TARGETS, "specialist_targets": SPECIALIST_BALANCE_RANGES,
        "role_balance_ranges": ROLE_BALANCE_RANGES, "capability_balance_ranges": CAPABILITY_BALANCE_RANGES,
        "scoring_model": "Structural Squad Balance Model evaluates five dimensions: primary role distribution (25 points), specialist composition (20 points), functional capability depth (25 points), squad completion (15 points) and overseas composition (15 points). Shortages and excessive concentration reduce scores.",
        "scoring_limitations": "Reference ranges are analytical benchmarks, not official IPL requirements. The model does not measure individual player quality, form, fitness, batting positions, bowling-phase suitability or match-winning ability.",
    }
    return {
    "season": 2027,
    "methodology": methodology,
    "overview": overview,
    "rankings": rankings,
    "biggest_improvements": improvements,
    "teams": teams,
    "role_by_role_assessments": ROLE_BY_ROLE_ASSESSMENTS,
}
