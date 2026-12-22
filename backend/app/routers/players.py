from fastapi import APIRouter, HTTPException, Query
import pandas as pd

from app.services.data_loader import (
    TEAM_NAMES,
    get_retained_players,
    get_released_players,
    get_traded_players,
    get_auction_players
)

router = APIRouter(
    prefix="/api/players",
    tags=["Players"]
)


# ==================================================
# HELPER FUNCTIONS
# ==================================================

def clean_dataframe(df):

    if df.empty:
        return []

    df = df.copy()

    df = df.astype(object).where(
        pd.notna(df),
        None
    )

    return df.to_dict(orient="records")


def filter_text_column(df, column, value):
    """
    Apply a case-insensitive partial match safely.
    Missing columns and null values should never crash an API filter.
    """
    if not value:
        return df

    if column not in df.columns:
        return df.iloc[0:0]

    mask = (
        df[column]
        .fillna("")
        .astype(str)
        .str.contains(value.strip(), case=False, na=False, regex=False)
    )

    return df[mask]


def filter_players(
    df,
    team=None,
    status=None,
    search=None
):

    df = df.copy()

    if team:
        df = df[
            df["team"].str.upper()
            == team.strip().upper()
        ]

    if status:
        df = df[
            df["status"].str.lower()
            == status.strip().lower()
        ]

    if search:
        df = df[
            df["player_name"].str.contains(
                search.strip(),
                case=False,
                na=False
            )
        ]

    return df


def prepare_traded_players(df):
    """Add a Crore-denominated display value without losing raw Lakh data."""
    if df is None:
        return pd.DataFrame()

    df = df.copy()

    if "trade_amount_lakh" not in df.columns:
        df["trade_amount_lakh"] = pd.NA

    df["trade_amount_lakh"] = pd.to_numeric(
        df["trade_amount_lakh"], errors="coerce"
    ).astype("Float64")

    df["trade_amount_cr"] = (
        df["trade_amount_lakh"] / 100
    ).round(2)

    return df


# ==================================================
# 1. GET RETAINED PLAYERS
# ==================================================

@router.get("/retained")
def get_all_retained_players(

    team: str = None,

    status: str = None,

    search: str = None

):

    df = get_retained_players()

    df = filter_players(
        df,
        team,
        status,
        search
    )

    return {

        "season": 2027,

        "player_type": "Retained",

        "total_players": len(df),

        "salary_unit": "INR Lakh",

        "players": clean_dataframe(df)

    }


# ==================================================
# 2. GET RELEASED PLAYERS
# ==================================================

@router.get("/released")
def get_all_released_players(

    team: str = None,

    status: str = None,

    search: str = None

):

    df = get_released_players()

    df = filter_players(
        df,
        team,
        status,
        search
    )

    return {

        "season": 2027,

        "player_type": "Released",

        "total_players": len(df),

        "salary_unit": "INR Lakh",

        "salary_note": (
            "Listed salary represents previous contract value, "
            "not 2027 auction expenditure."
        ),

        "players": clean_dataframe(df)

    }


# ==================================================
# 3. GET TRADED PLAYERS
# ==================================================

@router.get("/traded")
def get_all_traded_players(
    team: str = None,
    status: str = None,
    search: str = None,
):
    df = prepare_traded_players(get_traded_players())

    df = filter_players(
        df,
        team=team,
        status=status,
        search=search,
    )

    return {
        "season": 2027,
        "player_type": "Traded",
        "total_players": len(df),
        "trade_amount_unit": "INR Crore",
        "trade_amount_source_unit": "INR Lakh",
        "trade_amount_note": (
            "Amounts are listed contract values associated with the trade; "
            "verify reported figures before treating them as confirmed transfer fees."
        ),
        "players": clean_dataframe(df),
    }


# ==================================================
# 4. GET TEAM-WISE PLAYERS
# ==================================================

@router.get("/team/{team_short}")
def get_team_players(team_short: str):

    team_short = team_short.strip().upper()

    if team_short not in TEAM_NAMES:

        raise HTTPException(
            status_code=404,
            detail="Invalid IPL team code"
        )

    retained_df = get_retained_players()

    released_df = get_released_players()

    traded_df = prepare_traded_players(get_traded_players())

    retained = retained_df[
        retained_df["team"] == team_short
    ].copy()

    released = released_df[
        released_df["team"] == team_short
    ].copy()

    traded = traded_df[
        traded_df["team"] == team_short
    ].copy()

    retained["player_type"] = "Retained"

    released["player_type"] = "Released"

    traded["player_type"] = "Traded"

    combined = pd.concat(
        [retained, released, traded],
        ignore_index=True
    )

    return {

        "team_short": team_short,

        "team_name": TEAM_NAMES[team_short],

        "total_players": len(combined),

        "retained_players": len(retained),

        "released_players": len(released),

        "traded_players": len(traded),

        "salary_unit": "INR Lakh",

        "players": clean_dataframe(combined)

    }


# ==================================================
# 5. SEARCH PLAYERS
# ==================================================

@router.get("/search")
def search_players(

    q: str = Query(..., min_length=1),

    player_type: str = Query(
        "all",
        description="all, retained, released or traded"
    )

):

    player_type = player_type.strip().lower()

    valid_types = [
        "all",
        "retained",
        "released",
        "traded"
    ]

    if player_type not in valid_types:

        raise HTTPException(
            status_code=400,
            detail="Invalid player_type"
        )

    retained_df = get_retained_players().copy()

    released_df = get_released_players().copy()

    traded_df = prepare_traded_players(get_traded_players())

    if player_type == "retained":

        df = retained_df

        df["player_type"] = "Retained"

    elif player_type == "released":

        df = released_df

        df["player_type"] = "Released"

    elif player_type == "traded":

        df = traded_df

        df["player_type"] = "Traded"

    else:

        retained_df["player_type"] = "Retained"

        released_df["player_type"] = "Released"

        traded_df["player_type"] = "Traded"

        df = pd.concat(
            [
                retained_df,
                released_df,
                traded_df
            ],
            ignore_index=True
        )

    df = df[
        df["player_name"].str.contains(
            q.strip(),
            case=False,
            na=False
        )
    ]

    return {

        "search_query": q,

        "player_type": player_type,

        "trade_amount_unit": "INR Crore",

        "trade_amount_source_unit": "INR Lakh",

        "total_results": len(df),

        "players": clean_dataframe(df)

    }


# ==================================================
# 6. PLAYER SUMMARY
# ==================================================

@router.get("/summary")
def get_player_summary():

    retained_df = get_retained_players()

    released_df = get_released_players()

    traded_df = get_traded_players()

    return {

        "season": 2027,

        "total_retained_players": len(retained_df),

        "total_released_players": len(released_df),

        "total_traded_players": len(traded_df),

        "total_player_records": (
            len(retained_df)
            + len(released_df)
            + len(traded_df)
        ),

        "retained_status_distribution": (
            retained_df["status"]
            .value_counts()
            .to_dict()
        ),

        "released_status_distribution": (
            released_df["status"]
            .value_counts()
            .to_dict()
        ),

        "traded_status_distribution": (
            traded_df["status"]
            .value_counts()
            .to_dict()
        )

    }


# ==================================================
# 7. GET AUCTION PLAYERS
# ==================================================

@router.get("/auction")
def get_all_auction_players(

    search: str = None,

    country: str = None,

    specialism: str = None,

    category: str = None,

    min_price: float = Query(
        None,
        ge=0,
        description="Minimum reserve price in INR Lakh"
    ),

    max_price: float = Query(
        None,
        ge=0,
        description="Maximum reserve price in INR Lakh"
    )

):

    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        raise HTTPException(
            status_code=400,
            detail="min_price cannot be greater than max_price"
        )

    # The data loader converts the uploaded auction CSV into the
    # standard API field names used by the frontend.
    df = get_auction_players()

    if df is None:
        df = pd.DataFrame()

    df = df.copy()

    # Keep the API response predictable even if an optional field is
    # absent from a particular auction-list version.
    required_columns = {
    "player_name": "",
    "country": "",
    "specialism": "",
    "player_category": "",
    "reserve_price_lakh": None,
    "base_price_lakh": None,
    "final_price_lakh": None,
    "auction_status": "",
    "sold_to": "",
}

    for column, default_value in required_columns.items():
        if column not in df.columns:
            df[column] = default_value

    if df.empty:
        return {
            "season": 2027,
            "player_type": "Auction Pool",
            "total_players": 0,
            "price_unit": "INR Lakh",
            "filters": {
                "search": search,
                "country": country,
                "specialism": specialism,
                "category": category,
                "min_price": min_price,
                "max_price": max_price,
            },
            "players": [],
        }

    # Ensure text columns can safely be searched and filtered.
    for column in [
        "player_name",
        "country",
        "specialism",
        "player_category",
    ]:
        df[column] = df[column].fillna("").astype(str).str.strip()

    # SEARCH BY PLAYER NAME
    df = filter_text_column(df, "player_name", search)

    # FILTER BY COUNTRY
    df = filter_text_column(df, "country", country)

    # FILTER BY SPECIALISM
    df = filter_text_column(df, "specialism", specialism)

    # FILTER BY PLAYER CATEGORY
    df = filter_text_column(df, "player_category", category)

    # FILTER BY RESERVE PRICE (INR LAKH)
    df["reserve_price_lakh"] = pd.to_numeric(
        df["reserve_price_lakh"],
        errors="coerce",
    )

    if min_price is not None:
        df = df[df["reserve_price_lakh"] >= min_price]

    if max_price is not None:
        df = df[df["reserve_price_lakh"] <= max_price]

    # Return the filtered count and records in the response shape
    # already expected by AuctionPool.tsx.
    return {
        "season": 2027,
        "player_type": "Auction Pool",
        "total_players": len(df),
        "price_unit": "INR Lakh",
        "price_note": (
            "Reserve price is the player's listed base price, "
            "not the final auction selling price."
        ),
        "filters": {
            "search": search,
            "country": country,
            "specialism": specialism,
            "category": category,
            "min_price": min_price,
            "max_price": max_price,
        },
        "players": clean_dataframe(df),
    }


# ==================================================


# ==================================================
# 8. AUCTION POOL SUMMARY
# ==================================================

@router.get("/auction/summary")
def get_auction_summary():

    df = get_auction_players()

    if df.empty:

        return {

            "season": 2027,

            "total_auction_players": 0,

            "country_distribution": {},

            "specialism_distribution": {},

            "category_distribution": {},

            "reserve_price_unit": "INR Lakh"

        }

    return {

        "season": 2027,

        "total_auction_players": len(df),

        "country_distribution": (
            df["country"]
            .fillna("Not listed")
            .astype(str)
            .value_counts()
            .to_dict()
        ),

        "specialism_distribution": (
            df["specialism"]
            .fillna("Not specified")
            .astype(str)
            .value_counts()
            .to_dict()
        ),

        "category_distribution": (
            df["player_category"]
            .fillna("Not listed")
            .astype(str)
            .value_counts()
            .to_dict()
        ),

        "reserve_price_unit": "INR Lakh"

    }