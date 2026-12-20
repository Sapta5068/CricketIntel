from fastapi import APIRouter, HTTPException

from app.services.data_loader import (
    TEAM_NAMES,
    get_teams_data,
    get_retained_players,
    get_released_players,
    get_traded_players,
    get_financial_data,
    refresh_datasets
)

router = APIRouter(
    prefix="/api/teams",
    tags=["Teams"]
)


# ==================================================
# HELPER FUNCTIONS
# ==================================================

def lakh_to_crore(value):
    return round(float(value or 0) / 100, 2)


def get_team_financial_summary(team_short):

    financial_data = get_financial_data()

    data = financial_data.get(team_short, {})

    return {
        "total_money_spent": lakh_to_crore(
            data.get("total money spent", 0)
        ),

        "retention_deduction": lakh_to_crore(
            data.get("retention deduction", 0)
        ),

        "salary_cap_available": lakh_to_crore(
            data.get("salary cap available", 0)
        ),

        "total_budget": lakh_to_crore(
            data.get("total money spent", 0)
            + data.get("retention deduction", 0)
            + data.get("salary cap available", 0)
        )
    }


# ==================================================
# HELPER: GET COMPLETE RETAINED LIST
# ==================================================

def get_complete_retained_players():

    retained_df = get_retained_players()

    traded_df = get_traded_players()

    import pandas as pd

    if traded_df.empty:
        return retained_df

    if retained_df.empty:
        return traded_df

    complete_df = pd.concat(
        [retained_df, traded_df],
        ignore_index=True
    )

    return complete_df


# ==================================================
# 1. GET ALL IPL TEAMS
# ==================================================

@router.get("/")
def get_all_teams():

    teams_df = get_teams_data()

    retained_df = get_retained_players()

    traded_df = get_traded_players()

    released_df = get_released_players()

    teams = []

    for _, row in teams_df.iterrows():

        team_short = row["team_short"]

        normal_retained_count = len(
            retained_df[
                retained_df["team"] == team_short
            ]
        )

        traded_count = len(
            traded_df[
                traded_df["team"] == team_short
            ]
        )

        retained_count = (
            normal_retained_count + traded_count
        )

        released_count = len(
            released_df[
                released_df["team"] == team_short
            ]
        )

        teams.append({

            "team_short": team_short,

            "team_name": row["team_name"],

            "retained_players": retained_count,

            "released_players": released_count,

            "financial_summary": get_team_financial_summary(
                team_short
            )

        })

    return {
        "season": 2027,
        "total_teams": len(teams),
        "teams": teams
    }


# ==================================================
# 2. GET INDIVIDUAL TEAM DETAILS
# ==================================================

@router.get("/{team_short}")
def get_team_details(team_short: str):

    team_short = team_short.strip().upper()

    if team_short not in TEAM_NAMES:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    retained_df = get_retained_players()

    traded_df = get_traded_players()

    released_df = get_released_players()

    retained = retained_df[
        retained_df["team"] == team_short
    ]

    traded = traded_df[
        traded_df["team"] == team_short
    ]

    released = released_df[
        released_df["team"] == team_short
    ]

    complete_retained = get_complete_retained_players()

    complete_retained = complete_retained[
        complete_retained["team"] == team_short
    ]

    overseas_count = len(
        complete_retained[
            complete_retained["status"]
            .astype(str)
            .str.strip()
            .str.lower() == "overseas"
        ]
    )

    financial_summary = get_team_financial_summary(
        team_short
    )

    return {

        "team_short": team_short,

        "team_name": TEAM_NAMES[team_short],

        "retained_players": (
            len(retained) + len(traded)
        ),

        "released_players": len(released),

        "overseas_retained_players": overseas_count,

        "financial_summary": financial_summary

    }


# ==================================================
# 3. GET TEAM FINANCIAL INFORMATION
# ==================================================

@router.get("/{team_short}/financials")
def get_team_financials(team_short: str):

    team_short = team_short.strip().upper()

    if team_short not in TEAM_NAMES:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    return {

        "team_short": team_short,

        "team_name": TEAM_NAMES[team_short],

        "currency_unit": "INR Crore",

        "financial_summary": get_team_financial_summary(
            team_short
        )

    }


# ==================================================
# 4. REFRESH ALL DATASETS
# ==================================================

@router.post("/refresh")
def refresh_all_datasets():

    try:

        refresh_datasets()

        return {
            "success": True,
            "message": "All datasets refreshed successfully"
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Dataset refresh failed: {str(e)}"
        )