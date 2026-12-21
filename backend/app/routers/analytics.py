from fastapi import APIRouter, HTTPException

from app.services.analysis import (
    calculate_ipl_overview,
    calculate_team_player_distribution,
    calculate_financial_summary,
    compare_team_finances,
    calculate_squad_slots,
    validate_team
)

from app.services.data_loader import refresh_datasets

router = APIRouter(
    prefix="/api/analytics",
    tags=["Analytics"]
)

from app.services.swot_analysis import calculate_swot_analysis
# ==================================================
# 1. IPL OVERVIEW
# ==================================================

@router.get("/overview")
def get_ipl_overview():

    return calculate_ipl_overview()


# ==================================================
# 2. TEAM-WISE PLAYER DISTRIBUTION
# ==================================================

@router.get("/team-distribution")
def get_team_distribution():

    return {
        "season": 2027,
        "teams": calculate_team_player_distribution()
    }


# ==================================================
# 3. TEAM FINANCIAL COMPARISON
# ==================================================

@router.get("/financial-comparison")
def get_financial_comparison():

    return {
        "season": 2027,
        "currency": "INR Crore",
        "teams": compare_team_finances()
    }


# ==================================================
# 4. INDIVIDUAL TEAM FINANCIAL ANALYSIS
# ==================================================

@router.get("/financials/{team_short}")
def get_team_financial_analysis(team_short: str):

    team_short = validate_team(team_short)

    if team_short is None:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    return {
        "team_short": team_short,
        "financial_summary": calculate_financial_summary(
            team_short
        )
    }


# ==================================================
# 5. SQUAD SLOT ANALYSIS
# ==================================================

@router.get("/squad-slots/{team_short}")
def get_squad_slot_analysis(team_short: str):

    team_short = validate_team(team_short)

    if team_short is None:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    return {
        "team_short": team_short,
        "squad_analysis": calculate_squad_slots(
            team_short
        )
    }


# ==================================================
# 6. REFRESH DATASETS
# ==================================================

@router.post("/refresh")
def refresh_analytics_datasets():

    try:

        result = refresh_datasets()

        return {
            "success": True,
            "message": result["message"]
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Dataset refresh failed: {str(error)}"
        )

    # ==================================================
# 7. SWOT ANALYSIS
# ==================================================

@router.get("/swot")
def get_swot_analysis():
    try:
        return calculate_swot_analysis()

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate SWOT analysis: {str(e)}"
        )