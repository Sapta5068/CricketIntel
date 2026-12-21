import re
import pandas as pd

from app.services.data_loader import get_all_datasets


TEAM_NAMES = [
    "CSK", "DC", "GT", "KKR", "LSG",
    "MI", "PBKS", "RR", "RCB", "SRH"
]

MAX_SQUAD_SIZE = 25
MAX_OVERSEAS_PLAYERS = 8

# Approximate squad-depth requirements.
# These are analytical benchmarks, not official IPL playing XI rules.
ROLE_TARGETS = {
    "Batter": 5,
    "Wicket-Keeper": 2,
    "All-Rounder": 4,
    "Bowler": 6,
}

ROLE_ALIASES = {
    "batsman": "Batter",
    "batter": "Batter",
    "batsmen": "Batter",
    "wicketkeeper": "Wicket-Keeper",
    "wicket keeper": "Wicket-Keeper",
    "wk": "Wicket-Keeper",
    "all-rounder": "All-Rounder",
    "all rounder": "All-Rounder",
    "allrounder": "All-Rounder",
    "bowler": "Bowler",
    "bowling": "Bowler",
}


# ==========================================================
# 1. BASIC DATA NORMALIZATION
# ==========================================================

def normalize_text(value):
    if pd.isna(value):
        return ""

    return re.sub(
        r"\s+",
        " ",
        str(value).strip()
    )


def normalize_role(value):
    role = normalize_text(value).lower()

    return ROLE_ALIASES.get(role, "Other")


def is_overseas(status=None, country=None):
    status_value = normalize_text(status).lower()
    country_value = normalize_text(country).lower()

    if status_value == "overseas":
        return True

    if country_value and country_value not in {
        "india",
        "indian",
        "ind"
    }:
        return True

    return False


def prepare_player(
    player,
    team,
    status=None,
    role=None,
    country=None,
    source="unknown"
):
    return {
        "player_name": normalize_text(player),
        "team": normalize_text(team).upper(),
        "status": normalize_text(status),
        "role": normalize_role(role),
        "country": normalize_text(country),
        "is_overseas": is_overseas(status, country),
        "source": source,
    }


# ==========================================================
# 2. LOAD PLAYER DATA
# ==========================================================

def get_player_records(datasets):

    retained = datasets.get("retained", pd.DataFrame())
    traded = datasets.get("traded", pd.DataFrame())
    auction_results = datasets.get(
        "auction_results",
        pd.DataFrame()
    )

    before_auction = []
    auction_purchases = []

    # ------------------------------------------------------
    # Retained players
    # ------------------------------------------------------

    for _, row in retained.iterrows():

        before_auction.append(
            prepare_player(
                player=row.get("player_name"),
                team=row.get("team"),
                status=row.get("status"),
                role=row.get("role"),
                source="retained"
            )
        )

    # ------------------------------------------------------
    # Incoming traded players
    # ------------------------------------------------------

    for _, row in traded.iterrows():

        before_auction.append(
            prepare_player(
                player=row.get("player_name"),
                team=row.get("team"),
                status=row.get("status"),
                role=row.get("role"),
                source="traded"
            )
        )

    # ------------------------------------------------------
    # Actual sold auction players
    # ------------------------------------------------------

    for _, row in auction_results.iterrows():

        auction_status = normalize_text(
            row.get("status")
        ).lower()

        team = normalize_text(
            row.get("team")
        ).upper()

        if auction_status != "sold":
            continue

        if team not in TEAM_NAMES:
            continue

        auction_purchases.append(
            prepare_player(
                player=row.get("player_name"),
                team=team,
                status=None,
                role=row.get("role"),
                country=row.get("country"),
                source="auction"
            )
        )

    return before_auction, auction_purchases


# ==========================================================
# 3. SQUAD COMPOSITION
# ==========================================================

def calculate_squad_composition(players):

    composition = {
        "total_players": len(players),
        "overseas_players": 0,
        "indian_players": 0,
        "roles": {
            "Batter": 0,
            "Wicket-Keeper": 0,
            "All-Rounder": 0,
            "Bowler": 0,
            "Other": 0,
        }
    }

    for player in players:

        role = player["role"]

        if role not in composition["roles"]:
            role = "Other"

        composition["roles"][role] += 1

        if player["is_overseas"]:
            composition["overseas_players"] += 1
        else:
            composition["indian_players"] += 1

    composition["remaining_squad_slots"] = max(
        0,
        MAX_SQUAD_SIZE - composition["total_players"]
    )

    composition["remaining_overseas_slots"] = max(
        0,
        MAX_OVERSEAS_PLAYERS - composition["overseas_players"]
    )

    composition["squad_limit_exceeded"] = (
        composition["total_players"] > MAX_SQUAD_SIZE
    )

    composition["overseas_limit_exceeded"] = (
        composition["overseas_players"] > MAX_OVERSEAS_PLAYERS
    )

    return composition


# ==========================================================
# 4. SQUAD BALANCE SCORE
# ==========================================================

def calculate_balance_score(composition):

    roles = composition["roles"]

    # Role coverage: maximum 70 points.
    role_coverage = 0

    for role, target in ROLE_TARGETS.items():

        actual = roles.get(role, 0)

        role_coverage += min(
            actual / target,
            1
        )

    role_score = (
        role_coverage / len(ROLE_TARGETS)
    ) * 70

    # Squad completion: maximum 20 points.
    squad_score = min(
        composition["total_players"] / MAX_SQUAD_SIZE,
        1
    ) * 20

    # Overseas and squad limit compliance: maximum 10 points.
    limit_score = 10

    if composition["squad_limit_exceeded"]:
        limit_score -= 5

    if composition["overseas_limit_exceeded"]:
        limit_score -= 5

    total_score = role_score + squad_score + limit_score

    return round(
        max(0, min(total_score / 10, 10)),
        1
    )


def get_balance_rating(score):

    if score >= 8:
        return "Well Balanced"

    if score >= 6:
        return "Moderately Balanced"

    return "Needs Improvement"


# ==========================================================
# 5. IDENTIFY ROLE STRENGTHS AND WEAKNESSES
# ==========================================================

def analyze_role_depth(composition):

    strengths = []
    weaknesses = []

    roles = composition["roles"]

    for role, target in ROLE_TARGETS.items():

        actual = roles.get(role, 0)

        if actual >= target:
            strengths.append(
                f"Good depth in {role}s ({actual} players)."
            )

        elif actual < target:
            missing = target - actual

            weaknesses.append(
                f"Limited {role} depth ({actual} players; "
                f"approximately {missing} below the squad-depth benchmark)."
            )

    return strengths, weaknesses


# ==========================================================
# 6. GENERATE SWOT ANALYSIS
# ==========================================================

def generate_swot(
    team,
    before,
    after,
    purchases
):

    strengths = []
    weaknesses = []
    opportunities = []
    threats = []

    # ------------------------------------------------------
    # Role analysis
    # ------------------------------------------------------

    role_strengths, role_weaknesses = analyze_role_depth(
        after
    )

    strengths.extend(role_strengths)
    weaknesses.extend(role_weaknesses)

    # ------------------------------------------------------
    # Squad size analysis
    # ------------------------------------------------------

    if after["total_players"] == MAX_SQUAD_SIZE:

        strengths.append(
            "The squad has reached the standard 25-player limit."
        )

    elif after["total_players"] < MAX_SQUAD_SIZE:

        remaining = (
            MAX_SQUAD_SIZE - after["total_players"]
        )

        opportunities.append(
            f"The team has {remaining} remaining squad slot(s) "
            "for future squad adjustments."
        )

    else:

        threats.append(
            "The squad exceeds the standard 25-player limit. "
            "Registration eligibility needs verification."
        )

    # ------------------------------------------------------
    # Overseas analysis
    # ------------------------------------------------------

    overseas_count = after["overseas_players"]

    if overseas_count > MAX_OVERSEAS_PLAYERS:

        threats.append(
            f"The squad has {overseas_count} overseas players, "
            "exceeding the standard limit of 8."
        )

    elif overseas_count == MAX_OVERSEAS_PLAYERS:

        strengths.append(
            "The squad has reached the maximum overseas-player allocation."
        )

    else:

        remaining = (
            MAX_OVERSEAS_PLAYERS - overseas_count
        )

        opportunities.append(
            f"The team has {remaining} overseas slot(s) remaining."
        )

    # ------------------------------------------------------
    # Auction analysis
    # ------------------------------------------------------

    if purchases:

        strengths.append(
            f"The team acquired {len(purchases)} player(s) "
            "through the auction."
        )

    else:

        weaknesses.append(
            "The team did not acquire any players through the auction."
        )

    # ------------------------------------------------------
    # Improvement analysis
    # ------------------------------------------------------

    before_score = calculate_balance_score(before)
    after_score = calculate_balance_score(after)

    improvement = round(
        after_score - before_score,
        1
    )

    if improvement > 0:

        strengths.append(
            f"Squad balance improved by {improvement} points "
            "after the auction."
        )

    elif improvement < 0:

        threats.append(
            f"Squad balance declined by {abs(improvement)} points "
            "after the auction."
        )

    else:

        opportunities.append(
            "The overall squad balance score remained unchanged."
        )

    # ------------------------------------------------------
    # Final SWOT response
    # ------------------------------------------------------

    return {
        "strengths": strengths,
        "weaknesses": weaknesses,
        "opportunities": opportunities,
        "threats": threats,
    }


# ==========================================================
# 7. GENERATE TEAM-WISE ANALYSIS
# ==========================================================

def calculate_team_swot(
    team,
    before_players,
    auction_purchases
):

    before_team = [
        player for player in before_players
        if player["team"] == team
    ]

    purchases = [
        player for player in auction_purchases
        if player["team"] == team
    ]

    after_team = before_team + purchases

    before = calculate_squad_composition(
        before_team
    )

    after = calculate_squad_composition(
        after_team
    )

    before_score = calculate_balance_score(
        before
    )

    after_score = calculate_balance_score(
        after
    )

    swot = generate_swot(
        team,
        before,
        after,
        purchases
    )

    return {
        "team": team,

        "before_auction": {
            **before,
            "balance_score": before_score,
            "balance_rating": get_balance_rating(before_score),
        },

        "after_auction": {
            **after,
            "balance_score": after_score,
            "balance_rating": get_balance_rating(after_score),
        },

        "auction_purchases": len(purchases),

        "balance_improvement": round(
            after_score - before_score,
            1
        ),

        "swot": swot,

        "acquisitions": [
            {
                "player_name": player["player_name"],
                "role": player["role"],
                "overseas": player["is_overseas"],
            }
            for player in purchases
        ],
    }


# ==========================================================
# 8. MAIN SWOT ANALYSIS FUNCTION
# ==========================================================

def calculate_swot_analysis():

    datasets = get_all_datasets()

    before_players, auction_purchases = get_player_records(
        datasets
    )

    teams_analysis = []

    for team in TEAM_NAMES:

        team_analysis = calculate_team_swot(
            team,
            before_players,
            auction_purchases
        )

        teams_analysis.append(team_analysis)

    # ------------------------------------------------------
    # Overall summary
    # ------------------------------------------------------

    total_before = sum(
        item["before_auction"]["total_players"]
        for item in teams_analysis
    )

    total_after = sum(
        item["after_auction"]["total_players"]
        for item in teams_analysis
    )

    total_purchases = sum(
        item["auction_purchases"]
        for item in teams_analysis
    )

    rankings = sorted(
        teams_analysis,
        key=lambda item: item["after_auction"]["balance_score"],
        reverse=True
    )

    improvements = sorted(
        teams_analysis,
        key=lambda item: item["balance_improvement"],
        reverse=True
    )

    return {
        "season": 2027,

        "methodology": {
            "before_auction": (
                "Retained players plus incoming traded players."
            ),
            "after_auction": (
                "Before-auction squad plus players marked sold "
                "in the auction results."
            ),
            "excluded_players": [
                "Released players",
                "Unsold auction players"
            ],
            "max_squad_size": MAX_SQUAD_SIZE,
            "max_overseas_players": MAX_OVERSEAS_PLAYERS,
            "role_targets": ROLE_TARGETS,
            "rating_note": (
                "Balance scores are rule-based structural indicators, "
                "not predictions of match performance."
            ),
        },

        "overview": {
            "total_teams": len(TEAM_NAMES),
            "total_players_before": total_before,
            "total_auction_purchases": total_purchases,
            "total_players_after": total_after,
        },

        "rankings": [
            {
                "rank": index + 1,
                "team": item["team"],
                "balance_score": item["after_auction"]["balance_score"],
                "balance_rating": item["after_auction"]["balance_rating"],
                "improvement": item["balance_improvement"],
            }
            for index, item in enumerate(rankings)
        ],

        "biggest_improvements": [
            {
                "team": item["team"],
                "improvement": item["balance_improvement"],
            }
            for item in improvements
        ],

        "teams": teams_analysis,
    }