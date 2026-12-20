import pandas as pd

from app.services.data_loader import (
    TEAM_NAMES,
    get_retained_players,
    get_released_players,
    get_financial_data
)


# ==================================================
# TEAM VALIDATION
# ==================================================

def validate_team(team_short):

    team_short = team_short.strip().upper()

    if team_short not in TEAM_NAMES:
        return None

    return team_short


# ==================================================
# PLAYER FILTERING
# ==================================================

def filter_players_by_team(df, team_short):

    team_short = validate_team(team_short)

    if team_short is None:
        return pd.DataFrame()

    return df[
        df["team"].str.upper() == team_short
    ].copy()


# ==================================================
# PLAYER COUNTS
# ==================================================

def calculate_player_counts():

    retained = get_retained_players()

    released = get_released_players()

    return {

        "total_retained": len(retained),

        "total_released": len(released),

        "total_player_records": (
            len(retained) + len(released)
        )

    }


# ==================================================
# STATUS DISTRIBUTION
# ==================================================

def calculate_status_distribution(df):

    distribution = (
        df["status"]
        .value_counts()
        .to_dict()
    )

    return {
        "capped": distribution.get("Capped", 0),
        "uncapped": distribution.get("Uncapped", 0),
        "overseas": distribution.get("Overseas", 0)
    }


# ==================================================
# OVERSEAS PLAYER COUNT
# ==================================================

def calculate_overseas_count(df):

    return int(
        (df["status"].str.lower() == "overseas").sum()
    )


# ==================================================
# TEAM-WISE PLAYER DISTRIBUTION
# ==================================================

def calculate_team_player_distribution():

    retained = get_retained_players()

    released = get_released_players()

    result = []

    for team_short, team_name in TEAM_NAMES.items():

        retained_team = filter_players_by_team(
            retained,
            team_short
        )

        released_team = filter_players_by_team(
            released,
            team_short
        )

        result.append({

            "team_short": team_short,

            "team_name": team_name,

            "retained_players": len(retained_team),

            "released_players": len(released_team),

            "overseas_retained": calculate_overseas_count(
                retained_team
            )

        })

    return result


# ==================================================
# FINANCIAL SUMMARY
# ==================================================

def calculate_financial_summary(team_short):

    team_short = validate_team(team_short)

    if team_short is None:
        return None

    financial_data = get_financial_data()

    data = financial_data.get(team_short, {})

    total_spent = data.get(
        "total money spent", 0
    )

    retention_deduction = data.get(
        "retention deduction", 0
    )

    remaining_purse = data.get(
        "salary cap available", 0
    )

    total_budget = (
        total_spent
        + retention_deduction
        + remaining_purse
    )

    return {

        "total_money_spent": round(
            total_spent / 100, 2
        ),

        "retention_deduction": round(
            retention_deduction / 100, 2
        ),

        "remaining_purse": round(
            remaining_purse / 100, 2
        ),

        "total_budget": round(
            total_budget / 100, 2
        )

    }


# ==================================================
# ALL TEAM FINANCIAL COMPARISON
# ==================================================

def compare_team_finances():

    result = []

    for team_short, team_name in TEAM_NAMES.items():

        financials = calculate_financial_summary(
            team_short
        )

        if financials is None:
            continue

        result.append({

            "team_short": team_short,

            "team_name": team_name,

            **financials

        })

    return result


# ==================================================
# AVAILABLE SQUAD SLOTS
# ==================================================

def calculate_squad_slots(team_short):

    team_short = validate_team(team_short)

    if team_short is None:
        return None

    retained = get_retained_players()

    team_players = filter_players_by_team(
        retained,
        team_short
    )

    total_retained = len(team_players)

    overseas_retained = calculate_overseas_count(
        team_players
    )

    max_squad_size = 25

    max_overseas_players = 8

    return {

        "retained_players": total_retained,

        "available_squad_slots": max(
            0,
            max_squad_size - total_retained
        ),

        "overseas_retained": overseas_retained,

        "available_overseas_slots": max(
            0,
            max_overseas_players - overseas_retained
        )

    }


# ==================================================
# IPL OVERVIEW
# ==================================================

def calculate_ipl_overview():

    player_counts = calculate_player_counts()

    retained = get_retained_players()

    status_distribution = calculate_status_distribution(
        retained
    )

    return {

        "season": 2027,

        "total_teams": len(TEAM_NAMES),

        **player_counts,

        "retained_status_distribution": status_distribution

    }