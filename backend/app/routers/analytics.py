from fastapi import APIRouter, HTTPException

from app.services.analysis import (
    calculate_ipl_overview,
    calculate_team_player_distribution,
    calculate_financial_summary,
    compare_team_finances,
    calculate_squad_slots,
    validate_team
)

from app.services.data_loader import (
    refresh_datasets,
    get_team_post_auction_financials,
)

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
# 3A. POST-AUCTION FINANCIAL COMPARISON
# ==================================================

@router.get("/post-auction-financial-comparison")
def get_post_auction_financial_comparison():

    try:

        financial_data = get_team_post_auction_financials()

        monetary_fields = [
            "total money spent",
            "retention deduction",
            "salary cap available",
            "auction expenditure",
            "total committed after auction",
            "remaining purse",
            "budget cap",
        ]

        teams = []

        for team, details in financial_data.items():

            team_data = details.copy()

            # Convert INR Lakh into INR Crore.
            for field in monetary_fields:

                team_data[field] = round(
                    float(team_data.get(field, 0)) / 100,
                    2
                )

            teams.append(team_data)

        return {
            "season": 2027,
            "currency": "INR Crore",
            "budget_per_team": 130.0,
            "teams": teams,
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate post-auction financial comparison: {str(error)}"
        )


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
# 4A. INDIVIDUAL POST-AUCTION FINANCIAL ANALYSIS
# ==================================================

@router.get("/post-auction-financials/{team_short}")
def get_team_post_auction_financial_analysis(team_short: str):

    team_short = validate_team(team_short)

    if team_short is None:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    try:

        financial_data = get_team_post_auction_financials()

        team_data = financial_data.get(team_short)

        if team_data is None:

            raise HTTPException(
                status_code=404,
                detail="Financial information not found for this team"
            )

        monetary_fields = [
            "total money spent",
            "retention deduction",
            "salary cap available",
            "auction expenditure",
            "total committed after auction",
            "remaining purse",
            "budget cap",
        ]

        result = team_data.copy()

        # Convert INR Lakh into INR Crore.
        for field in monetary_fields:

            result[field] = round(
                float(result.get(field, 0)) / 100,
                2
            )

        return {
            "season": 2027,
            "currency": "INR Crore",
            "team_short": team_short,
            "financial_summary": result,
        }

    except HTTPException:
        raise

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate post-auction financial analysis: {str(error)}"
        )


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