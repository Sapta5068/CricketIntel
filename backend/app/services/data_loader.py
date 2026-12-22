
import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

import pandas as pd


# ============================================================
# PROJECT PATHS AND DATASET FILES
# ============================================================

_HERE = Path(__file__).resolve().parent


def _find_dataset_dir() -> Path:
    override = os.environ.get("IPL_DATASET_DIR")

    if override:
        return Path(override).expanduser().resolve()

    candidates = [
        _HERE / "dataset" / "ipl_2027",
        _HERE.parent / "dataset" / "ipl_2027",
        _HERE.parent.parent / "dataset" / "ipl_2027",
        _HERE.parent.parent.parent / "dataset" / "ipl_2027",
    ]

    for candidate in candidates:
        if candidate.exists():
            return candidate

    return candidates[0]


DATASET_DIR = _find_dataset_dir()


def _existing_file(*names: str) -> Path:
    """Find a dataset filename without depending on filename case."""

    if DATASET_DIR.exists():
        available = {
            path.name.casefold(): path
            for path in DATASET_DIR.iterdir()
            if path.is_file()
        }

        for name in names:
            found = available.get(name.casefold())

            if found:
                return found

    return DATASET_DIR / names[0]

DATASET_FILES = {
    "teams": _existing_file(
        "Teams.csv",
        "teams.csv",
    ),

    "retained": _existing_file(
        "TATA_IPL_2027_-_Retained_Player_List.csv",
    ),

    "released": _existing_file(
        "TATA_IPL_2027-_Release_Player_List.csv",
    ),

    "auction": _existing_file(
        "ipl_2027_auction_list.csv",
    ),

    "auction_results": _existing_file(
        "ipl_2027_auctioned_players_status.csv",
    ),
}

# ============================================================
# IPL TEAM INFORMATION
# ============================================================

IPL_TEAM_CODES = {
    "CSK",
    "DC",
    "GT",
    "KKR",
    "LSG",
    "MI",
    "PBKS",
    "RR",
    "RCB",
    "SRH",
}


TEAM_NAMES = {
    "CSK": "Chennai Super Kings",
    "DC": "Delhi Capitals",
    "GT": "Gujarat Titans",
    "KKR": "Kolkata Knight Riders",
    "LSG": "Lucknow Super Giants",
    "MI": "Mumbai Indians",
    "PBKS": "Punjab Kings",
    "RR": "Rajasthan Royals",
    "RCB": "Royal Challengers Bengaluru",
    "SRH": "Sunrisers Hyderabad",
}


TEAM_NAME_TO_CODE = {
    name.casefold(): code
    for code, name in TEAM_NAMES.items()
}

TRADE_HISTORY = {
    "jack edwards": ("SRH", "CSK", 300),
    "arshdeep singh": ("PBKS", "MI", 1800),
    "suryansh shedge": ("PBKS", "GT", 100),
    "harshal patel": ("SRH", "GT", 400),
    "rishabh pant": ("LSG", "DC", 1500),
    "zeeshan ansari": ("SRH", "DC", 40),
    "kuldeep yadav": ("DC", "LSG", 1350),
    "sam curran": ("RR", "LSG", 240),
    "hardik pandya": ("MI", "PBKS", 1800),
    "gurnoor brar": ("GT", "PBKS", 130),
    "manimaran siddharth": ("LSG", "RR", 75),
    "mohammed shami": ("LSG", "RR", 800),
    "khaleel ahmed": ("CSK", "SRH", 480),
    "nathan ellis": ("CSK", "SRH", 200),
    "t natarajan": ("DC", "SRH", 500),
}

# ============================================================
# NORMALIZATION HELPERS
# ============================================================

def normalize_column_name(value: Any) -> str:
    value = str(value).strip().lower().replace("&", "and")

    return re.sub(
        r"[^a-z0-9]+",
        "_",
        value,
    ).strip("_")


def normalize_dataframe_columns(
    df: pd.DataFrame,
) -> pd.DataFrame:

    result = df.copy()

    result.columns = [
        normalize_column_name(column)
        for column in result.columns
    ]

    return result


def clean_text(value: Any) -> str:

    if value is None or pd.isna(value):
        return ""

    text = str(value).strip()

    if text.lower() in {
        "nan",
        "none",
        "null",
        "nat",
        "<na>",
    }:
        return ""

    return text


def normalize_player_key(value: Any) -> str:

    text = clean_text(value)

    text = re.sub(
        r"\s*\(t\)\s*$",
        "",
        text,
        flags=re.IGNORECASE,
    )

    return re.sub(
        r"[^a-z0-9]+",
        " ",
        text.lower(),
    ).strip()


def find_column(
    df: pd.DataFrame,
    aliases: list[str],
) -> str | None:

    columns = set(df.columns)

    for alias in aliases:

        normalized = normalize_column_name(alias)

        if normalized in columns:
            return normalized

    return None


def to_number(value: Any) -> float | None:

    text = clean_text(value)

    text = text.replace(",", "").replace("₹", "").strip()

    if not text:
        return None

    try:

        lower = text.lower()

        if lower.endswith("cr"):
            number = float(lower[:-2].strip()) * 100

        elif lower.endswith("l"):
            number = float(lower[:-1].strip())

        else:
            number = float(text)

        return number if number >= 0 else None

    except (TypeError, ValueError):

        return None


def parse_price_to_lakh(value: Any) -> float | None:
    """
    Convert auction prices into INR Lakh.

    Supported examples:
    30
    30 L
    30 Lakh
    30 Lakhs
    1.5 Cr
    1.5 Crore
    1.5 Crores
    """

    text = clean_text(value)

    if not text:
        return None

    text = (
        text.replace(",", "")
        .replace("₹", "")
        .strip()
        .lower()
    )

    text = re.sub(r"^rs\.?\s*", "", text)

    match = re.fullmatch(
        r"(\d+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|l)?",
        text,
    )

    if not match:
        return None

    try:
        number = float(match.group(1))
        unit = match.group(2) or ""

        if number < 0:
            return None

        if unit in {"cr", "crore", "crores"}:
            return number * 100

        return number

    except (TypeError, ValueError):
        return None


def parse_ipl_matches(value: Any) -> int | None:

    number = to_number(value)

    if number is None:
        return None

    return int(number)


def normalize_role(value: Any) -> str | None:

    role = clean_text(value).lower()

    role = role.replace("-", " ").replace("_", " ")

    role = " ".join(role.split())

    if not role:
        return None

    if "wicket" in role and "keep" in role:
        return "Wicket-Keeper"

    if role in {"wk", "keeper"}:
        return "Wicket-Keeper"

    if "all round" in role or "allround" in role:
        return "All-Rounder"

    if any(
        word in role
        for word in (
            "bowler",
            "bowling",
            "pace",
            "spinner",
            "spin",
        )
    ):
        return "Bowler"

    if any(
        word in role
        for word in (
            "batter",
            "batsman",
            "batting",
            "opener",
        )
    ):
        return "Batter"

    return clean_text(value)


def normalize_team_code(value: Any) -> str:

    text = clean_text(value)

    upper = text.upper()

    if upper in IPL_TEAM_CODES:
        return upper

    return TEAM_NAME_TO_CODE.get(
        text.casefold(),
        upper,
    )


def read_csv_file(file_path: Path) -> pd.DataFrame:

    if not file_path.exists():

        raise FileNotFoundError(
            f"Dataset file not found: {file_path}"
        )

    last_error = None

    for encoding in (
        "utf-8-sig",
        "utf-8",
        "cp1252",
        "latin1",
    ):

        try:

            return pd.read_csv(
                file_path,
                encoding=encoding,
                header=None,
                dtype=object,
            )

        except UnicodeDecodeError as exc:

            last_error = exc

    raise ValueError(
        f"Unable to read CSV: {file_path}"
    ) from last_error


# ============================================================
# STANDARD CSV READER
# ============================================================

def _read_standard_csv(file_path: Path) -> pd.DataFrame:

    if not file_path.exists():
        return pd.DataFrame()

    for encoding in (
        "utf-8-sig",
        "utf-8",
        "cp1252",
        "latin1",
    ):

        try:

            return pd.read_csv(
                file_path,
                encoding=encoding,
            )

        except UnicodeDecodeError:
            continue

    return pd.DataFrame()


# ============================================================
# TEAMS DATA
# ============================================================

def load_teams(file_path: Path) -> pd.DataFrame:

    if file_path.exists():

        raw = _read_standard_csv(file_path)

        if not raw.empty:

            raw = normalize_dataframe_columns(raw)

            name_col = find_column(
                raw,
                [
                    "team_name",
                    "ipl_teams",
                    "team",
                    "franchise",
                ],
            )

            code_col = find_column(
                raw,
                [
                    "team_short",
                    "team_code",
                    "short_name",
                    "code",
                ],
            )

            if name_col:

                records = []

                for _, row in raw.iterrows():

                    name = clean_text(row.get(name_col))

                    if not name:
                        continue

                    code = (
                        normalize_team_code(row.get(code_col))
                        if code_col
                        else normalize_team_code(name)
                    )

                    if code in IPL_TEAM_CODES:

                        records.append({
                            "team_short": code,
                            "team_name": TEAM_NAMES[code],
                        })

                if records:

                    return (
                        pd.DataFrame(records)
                        .drop_duplicates("team_short")
                        .reset_index(drop=True)
                    )

    return pd.DataFrame([
        {
            "team_short": code,
            "team_name": name,
        }
        for code, name in TEAM_NAMES.items()
    ])


# ============================================================
# FINANCIAL DATA EXTRACTION
# ============================================================

def load_financial_data(
    file_path: Path,
) -> dict[str, dict[str, float]]:

    """
    Extract team financial summaries from the financial section
    embedded in the retained/released CSV.

    All financial values are returned in INR Lakh.
    """

    if not file_path.exists():
        return {}

    raw = read_csv_file(file_path)

    financial = {}

    for _, row in raw.iterrows():

        values = [
            clean_text(value)
            for value in row.tolist()
        ]

        for index, value in enumerate(values):

            team = normalize_team_code(value)

            if team not in IPL_TEAM_CODES:
                continue

            if index + 3 >= len(values):
                continue

            spent = parse_price_to_lakh(
                values[index + 1]
            )

            deduction = parse_price_to_lakh(
                values[index + 2]
            )

            purse = parse_price_to_lakh(
                values[index + 3]
            )

            if (
                spent is None
                or deduction is None
                or purse is None
            ):
                continue

            financial[team] = {
                "total money spent": spent,
                "retention deduction": deduction,
                "salary cap available": purse,
            }

            break

    return financial


def get_financial_data() -> dict[str, dict[str, float]]:
    """
    Return financial data for all IPL teams.

    The retained CSV is the primary source.
    The released CSV is used as a fallback.
    """

    retained = load_financial_data(
        DATASET_FILES["retained"]
    )

    released = load_financial_data(
        DATASET_FILES["released"]
    )

    return {
        **released,
        **retained,
    }


# ============================================================
# POST-AUCTION FINANCIAL ANALYTICS
# ============================================================

IPL_TEAM_BUDGET_LAKH = 13000.0  # ₹130 Crore


def get_post_auction_financial_data() -> dict[str, dict[str, Any]]:
    """
    Calculate the final financial position of all 10 IPL teams.

    Original financial data is preserved.
    All monetary values are returned in INR Lakh.
    """

    financial = get_financial_data()
    auction_results = get_auction_results()

    # --------------------------------------------------------
    # CALCULATE TEAM-WISE AUCTION EXPENDITURE
    # --------------------------------------------------------

    auction_spending = {
        team: {
            "players_purchased": 0,
            "auction_expenditure": 0.0,
            "missing_price_records": 0,
        }
        for team in IPL_TEAM_CODES
    }

    if auction_results is not None and not auction_results.empty:

        sold_players = auction_results[
            auction_results["status"].astype(str).str.lower().isin(
                ["sold", "purchased"]
            )
        ].copy()

        for _, player in sold_players.iterrows():

            team = normalize_team_code(
                player.get("team")
            )

            if team not in IPL_TEAM_CODES:
                continue

            price = parse_price_to_lakh(
                player.get("final_price_lakh")
            )

            auction_spending[team]["players_purchased"] += 1

            if price is None:
                auction_spending[team]["missing_price_records"] += 1
                continue

            auction_spending[team]["auction_expenditure"] += price

    # --------------------------------------------------------
    # CALCULATE FINAL FINANCIAL POSITION
    # --------------------------------------------------------

    result = {}

    for team in sorted(IPL_TEAM_CODES):

        existing = financial.get(team, {})

        existing_spent = float(
            existing.get("total money spent", 0) or 0
        )

        retention = float(
            existing.get("retention deduction", 0) or 0
        )

        available_purse = float(
            existing.get("salary cap available", 0) or 0
        )

        auction_data = auction_spending[team]

        auction_expenditure = auction_data[
            "auction_expenditure"
        ]

        remaining_purse = (
            available_purse - auction_expenditure
        )

        total_committed = (
            existing_spent
            + retention
            + auction_expenditure
        )

        budget_utilisation = (
            total_committed / IPL_TEAM_BUDGET_LAKH * 100
        )

        budget_exceeded = (
            total_committed > IPL_TEAM_BUDGET_LAKH
        )

        result[team] = {
            "team": team,
            "team_name": TEAM_NAMES[team],

            # Original financial information
            "total money spent": existing_spent,
            "retention deduction": retention,
            "salary cap available": available_purse,

            # Auction expenditure
            "auction expenditure": round(
                auction_expenditure, 2
            ),

            "players purchased": auction_data[
                "players_purchased"
            ],

            "missing auction price records": auction_data[
                "missing_price_records"
            ],

            # Final financial position
            "total committed after auction": round(
                total_committed, 2
            ),

            "remaining purse": round(
                remaining_purse, 2
            ),

            "budget cap": IPL_TEAM_BUDGET_LAKH,

            "budget utilisation percentage": round(
                budget_utilisation, 2
            ),

            "budget exceeded": budget_exceeded,

            "financial status": (
                "Over Budget"
                if budget_exceeded
                else "Within Budget"
            ),
        }

    return result


# ============================================================
# HORIZONTAL TEAM-WISE PLAYER CSV PARSER
# ============================================================

def _is_team_code(value: Any) -> bool:

    return normalize_team_code(value) in IPL_TEAM_CODES


def _find_header_row(raw: pd.DataFrame) -> int:

    for index in range (min(5, len(raw))):

        values = {
            clean_text(value).lower()
            for value in raw.iloc[index].tolist()
        }

        if (
            "team" in values
            and (
                "player name" in values
                or "player" in values
            )
        ):
            return index

    return 0


def parse_horizontal_teamwise_players(
    raw: pd.DataFrame,
    dataset_type: str,
) -> pd.DataFrame:

    """
    Parse repeated team-wise CSV blocks.

    Current layout:
    Team | Player Name | Status | Role | Amount | IPL Matches | Separator

    Also supports older 5- and 6-column layouts.
    """

    columns = [
        "team",
        "player_name",
        "player_status",
        "status",
        "role",
        "role_detail",
        "retention_amount_lakh",
        "release_amount_lakh",
        "amount_lakh",
        "ipl_matches",
        "source",
        "player_key",
    ]

    if raw is None or raw.empty:

        return pd.DataFrame(columns=columns)

    header_row = _find_header_row(raw)

    header_values = [
        clean_text(value).lower()
        for value in raw.iloc[header_row].tolist()
    ]

    group_starts = [
        index
        for index, value in enumerate(header_values)
        if value == "team"
    ]

    if not group_starts:

        first_data = raw.iloc[
            min(header_row + 1, len(raw) - 1)
        ].tolist()

        group_starts = [
            index
            for index, value in enumerate(first_data)
            if _is_team_code(value)
        ]

    if not group_starts:

        return pd.DataFrame(columns=columns)

    gaps = [
        second - first
        for first, second in zip(
            group_starts,
            group_starts[1:],
        )
        if second > first
    ]

    group_width = (
        min(gaps)
        if gaps
        else (
            7
            if dataset_type == "retained"
            else 6
        )
    )

    if group_width not in (5, 6, 7):
        group_width = 7

    records = []

    data = raw.iloc[
        header_row + 1:
    ].reset_index(drop=True)

    for start in group_starts:

        for _, row in data.iterrows():

            team = normalize_team_code(
                row.iloc[start]
                if start < len(row)
                else ""
            )

            player_name = clean_text(
                row.iloc[start + 1]
                if start + 1 < len(row)
                else ""
            )

            if team not in IPL_TEAM_CODES or not player_name:
                continue

            status = clean_text(
                row.iloc[start + 2]
                if start + 2 < len(row)
                else ""
            )

            role_value = ""
            amount = None
            matches = None

            if group_width >= 7:

                role_value = clean_text(
                    row.iloc[start + 3]
                    if start + 3 < len(row)
                    else ""
                )

                amount = (
                    row.iloc[start + 4]
                    if start + 4 < len(row)
                    else None
                )

                matches = (
                    row.iloc[start + 5]
                    if start + 5 < len(row)
                    else None
                )

            elif group_width == 6:

                role_value = clean_text(
                    row.iloc[start + 3]
                    if start + 3 < len(row)
                    else ""
                )

                amount = (
                    row.iloc[start + 4]
                    if start + 4 < len(row)
                    else None
                )

                matches = (
                    row.iloc[start + 5]
                    if start + 5 < len(row)
                    else None
                )

            elif dataset_type == "released":

                amount = (
                row.iloc[start + 3]
                if start + 3 < len(row)
                else None
                )

                matches = (
        row.iloc[start + 4]
        if start + 4 < len(row)
        else None
    )

            else:

                role_value = clean_text(
                    row.iloc[start + 3]
                    if start + 3 < len(row)
                    else ""
                )

                amount = (
                    row.iloc[start + 4]
                    if start + 4 < len(row)
                    else None
                )

            amount_lakh = parse_price_to_lakh(amount)

            record = {
                "team": team,

                # Preserve (T) until traded-player identification.
                "player_name": player_name,

                "player_status": status,
                "status": status,

                "role": normalize_role(role_value),
                "role_detail": role_value,

                "retention_amount_lakh": (
                    amount_lakh
                    if dataset_type == "retained"
                    else None
                ),

                "release_amount_lakh": (
                    amount_lakh
                    if dataset_type == "released"
                    else None
                ),

                "amount_lakh": amount_lakh,

                "ipl_matches": parse_ipl_matches(matches),

                "source": dataset_type.title(),
            }

            record["player_key"] = normalize_player_key(
                player_name
            )

            records.append(record)

    result = pd.DataFrame(
        records,
        columns=columns,
    )

    if result.empty:
        return result

    result = result.drop_duplicates(
        subset=["team", "player_key"],
        keep="first",
    )

    result["ipl_matches"] = pd.array(
        result["ipl_matches"],
        dtype="Int64",
    )

    return result.reset_index(drop=True)


# ============================================================
# STANDARDIZE PLAYER DATA
# ============================================================

def standardize_player_dataframe(
    df: pd.DataFrame,
    source: str = "",
) -> pd.DataFrame:

    result = normalize_dataframe_columns(df)

    specialism_col = find_column(
        result,
        [
            "specialism",
            "player_specialism",
        ],
    )

    if specialism_col and specialism_col != "specialism":

        result = result.rename(
            columns={
                specialism_col: "specialism",
            }
        )

    aliases = {
        "player_name": [
            "player_name",
            "player",
            "name",
            "full_name",
        ],

        "team": [
            "team",
            "team_code",
            "current_team",
            "franchise",
            "sold_to",
        ],

        "status": [
            "status",
            "player_status",
            "category",
            "auction_status",
            "result",
        ],

        "ipl_matches": [
            "ipl_matches",
            "total_ipl_matches",
            "ipl_matches_played",
            "matches_played",
        ],
    }

    rename = {}

    for canonical, options in aliases.items():

        found = find_column(
            result,
            options,
        )

        if found and found != canonical:
            rename[found] = canonical

    result = result.rename(columns=rename)

    if "player_name" not in result.columns:
        return result

    result["player_name"] = result[
        "player_name"
    ].map(clean_text)

    if "team" in result:

        result["team"] = result[
            "team"
        ].map(normalize_team_code)

    role_col = find_column(
        result,
        [
            "role",
            "player_role",
        ],
    )

    if role_col:

        result["role_detail"] = result[
            role_col
        ].map(clean_text)

        result["role"] = result[
            role_col
        ].map(normalize_role)

    elif "specialism" in result:

        result["role_detail"] = result[
            "specialism"
        ].map(clean_text)

        result["role"] = result[
            "specialism"
        ].map(normalize_role)

    if "ipl_matches" in result:

        result["ipl_matches"] = pd.array(
            result["ipl_matches"].map(parse_ipl_matches),
            dtype="Int64",
        )

    else:

        result["ipl_matches"] = pd.array(
            [None] * len(result),
            dtype="Int64",
        )

    result["source"] = source

    result["player_key"] = result[
        "player_name"
    ].map(normalize_player_key)

    return (
        result[
            result["player_name"].ne("")
        ]
        .copy()
        .reset_index(drop=True)
    )


# ============================================================
# RETAINED AND RELEASED PLAYERS
# ============================================================

def load_retained_players(
    file_path: Path,
) -> pd.DataFrame:

    raw = read_csv_file(file_path)

    return parse_horizontal_teamwise_players(
        raw,
        "retained",
    )


def load_released_players(
    file_path: Path,
) -> pd.DataFrame:

    raw = read_csv_file(file_path)

    return parse_horizontal_teamwise_players(
        raw,
        "released",
    )


# ============================================================
# AUCTION POOL
# ============================================================


def load_auction_players(
    file_path: Path | None = None
) -> pd.DataFrame:
    """
    Load the IPL 2027 auction player list.

    Supports the current row-wise CSV structure:
    First Name | Surname | Country | Specialism | ...
    """

    if file_path is None:
       file_path = DATASET_FILES.get("auction")

    if not file_path or not file_path.exists():
        return pd.DataFrame()

    raw = read_csv_file(file_path)

    if raw.empty:
       return pd.DataFrame()

# The generic CSV reader uses header=None.
# Promote the first row to actual column headers.
    if all(
        str(column).isdigit()
        for column in raw.columns
    ):
        raw.columns = raw.iloc[0].tolist()
        raw = raw.iloc[1:].reset_index(drop=True)

# Normalize source column names.
    raw.columns = [
        normalize_column_name(column)
        for column in raw.columns
    ]

    # Build player_name from First Name + Surname.
    if "first_name" in raw.columns and "surname" in raw.columns:
        raw["player_name"] = (
            raw["first_name"].fillna("").astype(str).str.strip()
            + " "
            + raw["surname"].fillna("").astype(str).str.strip()
        ).str.strip()

    # Standardize the remaining player information.
    df = standardize_player_dataframe(raw)

    if df.empty:
        return df

    # Ensure expected columns exist.
    defaults = {
        "player_name": "",
        "country": "",
        "specialism": "",
        "player_category": "",
        "reserve_price_lakh": None,
        "ipl_matches": None,
    }

    for column, default in defaults.items():
        if column not in df.columns:
            df[column] = default

    # Map the actual auction-list reserve price column.
    if "reserve_price_rs_lakh" in df.columns:
        df["reserve_price_lakh"] = df[
            "reserve_price_rs_lakh"
        ].apply(parse_price_to_lakh)

    elif "reserve_price" in df.columns:
        df["reserve_price_lakh"] = df[
            "reserve_price"
        ].apply(parse_price_to_lakh)

    # Map player specialism to the standard role field.
    if "specialism" in df.columns:
        df["specialism"] = df["specialism"].apply(
            normalize_role
        )

    # The auction list's IPL column represents IPL appearances.
    if "ipl" in df.columns:
        df["ipl_matches"] = df["ipl"].apply(
            parse_ipl_matches
        )

    # Remove rows without valid player names.
    df = df[
        df["player_name"].astype(str).str.strip().ne("")
    ].copy()

    return df.reset_index(drop=True)


# ============================================================
# AUCTION RESULTS
# ============================================================

def load_auction_results(
    file_path: Path,
) -> pd.DataFrame:
    """
    Load IPL 2027 auction results.

    Expected columns:
    Player, Role, Status, Base Price,
    Final Price, Team, IPL Matches.

    All prices are converted into INR Lakh.
    """

    df = _read_standard_csv(file_path)

    if df.empty:
        return pd.DataFrame()

    df = normalize_dataframe_columns(df)

    df = standardize_player_dataframe(
        df,
        "Auction Result",
    )

    # Normalize auction status.
    if "status" not in df.columns:
        df["status"] = ""

    df["status"] = df["status"].map(
        lambda value: clean_text(value).lower()
    )

    # Normalize team information.
    if "team" not in df.columns:
        df["team"] = ""

    df["team"] = df["team"].map(
        lambda value: (
            normalize_team_code(value)
            if clean_text(value) not in {"", "--", "-"}
            else ""
        )
    )

    # Convert base prices into INR Lakh.
    if "base_price_lakh" not in df.columns:
        df["base_price_lakh"] = pd.NA

    base_column = find_column(
        df,
        [
            "base_price",
            "base_price_lakh",
        ],
    )

    if base_column:
        df["base_price_lakh"] = df[
            base_column
        ].map(parse_price_to_lakh)

    # Convert final prices into INR Lakh.
    if "final_price_lakh" not in df.columns:
        df["final_price_lakh"] = pd.NA

    final_column = find_column(
        df,
        [
            "final_price",
            "final_price_lakh",
            "sold_price",
            "price",
        ],
    )

    if final_column:
        df["final_price_lakh"] = df[
            final_column
        ].map(parse_price_to_lakh)

    # Unsold players must not have a sold price or team.
    unsold_mask = df["status"].isin(
        ["unsold", "not sold"]
    )

    df.loc[
        unsold_mask,
        "final_price_lakh",
    ] = pd.NA

    df.loc[
        unsold_mask,
        "team",
    ] = ""

    # Remove invalid player records.
    df = df[
        df["player_name"].ne("")
    ].copy()

    return df.reset_index(drop=True)

# ============================================================
# AUCTION RESULTS ENRICHMENT
# ============================================================

def attach_auction_results(
    auction_df: pd.DataFrame,
    results_df: pd.DataFrame,
) -> pd.DataFrame:

    if auction_df is None or auction_df.empty:
        return auction_df

    result = auction_df.copy()

    result["player_key"] = result[
        "player_name"
    ].map(normalize_player_key)

    result["auction_status"] = ""
    result["final_price_lakh"] = pd.NA
    result["base_price_lakh"] = pd.NA
    result["sold_to"] = ""

    if results_df is None or results_df.empty:
        return result

    results = results_df.copy()

    if "player_key" not in results.columns:
        results["player_key"] = results[
            "player_name"
        ].map(normalize_player_key)

    lookup = (
        results
        .drop_duplicates(
            "player_key",
            keep="last",
        )
        .set_index("player_key")
    )

    for index, row in result.iterrows():

        key = row["player_key"]

        if key not in lookup.index:
            continue

        auction_result = lookup.loc[key]

        status = clean_text(
            auction_result.get("status")
        ).lower()

        result.at[index, "auction_status"] = status

        if status in {"sold", "purchased"}:

            result.at[index, "final_price_lakh"] = (
                parse_price_to_lakh(
                    auction_result.get("final_price_lakh")
                )
            )

            result.at[index, "base_price_lakh"] = (
                parse_price_to_lakh(
                    auction_result.get("base_price_lakh")
                )
            )

            result.at[index, "sold_to"] = clean_text(
                auction_result.get("team")
            )

        else:

            result.at[index, "final_price_lakh"] = pd.NA
            result.at[index, "sold_to"] = ""

    return result

# ============================================================
# IPL EXPERIENCE ENRICHMENT
# ============================================================

def build_experience_lookup(
    auction_df: pd.DataFrame,
    auction_results_df: pd.DataFrame,
) -> dict[str, dict]:

    lookup: dict[str, dict] = {}

    for frame in (
        auction_df,
        auction_results_df,
    ):

        if (
            frame is None
            or frame.empty
            or "player_name" not in frame
        ):
            continue

        for _, row in frame.iterrows():

            key = normalize_player_key(
                row.get("player_name")
            )

            if not key:
                continue

            item = lookup.setdefault(
                key,
                {},
            )

            matches = parse_ipl_matches(
                row.get("ipl_matches")
            )

            role = normalize_role(
                row.get(
                    "role",
                    row.get("specialism"),
                )
            )

            if matches is not None:
                item["ipl_matches"] = matches

            if role:

                item["role"] = role

                item["role_detail"] = clean_text(
                    row.get(
                        "role_detail",
                        row.get("specialism", role),
                    )
                )

            country = clean_text(
                row.get("country")
            )

            if country:
                item["country"] = country

    return lookup


def attach_ipl_experience(
    players_df: pd.DataFrame,
    experience_lookup: dict[str, dict],
) -> pd.DataFrame:

    if players_df is None or players_df.empty:
        return players_df

    result = players_df.copy()

    if "country" not in result:
        result["country"] = ""

    for index, row in result.iterrows():

        key = normalize_player_key(
            row.get("player_name")
        )

        extra = experience_lookup.get(
            key,
            {},
        )

        if (
            parse_ipl_matches(row.get("ipl_matches")) is None
            and extra.get("ipl_matches") is not None
        ):

            result.at[index, "ipl_matches"] = int(
                extra["ipl_matches"]
            )

        if (
            not clean_text(row.get("role"))
            and extra.get("role")
        ):

            result.at[index, "role"] = extra["role"]

        if (
            not clean_text(row.get("role_detail"))
            and extra.get("role_detail")
        ):

            result.at[index, "role_detail"] = extra[
                "role_detail"
            ]

        if (
            not clean_text(row.get("country"))
            and extra.get("country")
        ):

            result.at[index, "country"] = extra["country"]

    result["ipl_matches"] = pd.array(
        result["ipl_matches"].map(parse_ipl_matches),
        dtype="Int64",
    )

    return result


# ============================================================
# TRADED PLAYERS
# ============================================================

def load_traded_players(
    retained_df: pd.DataFrame,
    released_df: pd.DataFrame,
) -> pd.DataFrame:

    if retained_df is None or retained_df.empty:
        return pd.DataFrame()

    marker = retained_df[
        "player_name"
    ].astype(str).str.contains(
        r"\(T\)\s*$",
        case=False,
        regex=True,
        na=False,
    )

    traded = retained_df[
        marker
    ].copy()

    if traded.empty:

        return pd.DataFrame(
            columns=list(retained_df.columns)
            + [
                "previous_team",
                "new_team",
                "trade_amount_lakh",
            ]
        )

    # --------------------------------------------------------
    # PREVIOUS TEAM LOOKUP FROM RELEASED PLAYER DATA
    # --------------------------------------------------------

    previous_lookup = {}

    if (
        released_df is not None
        and not released_df.empty
    ):

        for _, row in released_df.iterrows():

            key = normalize_player_key(
                row.get("player_name")
            )

            if key:

                previous_lookup[key] = normalize_team_code(
                    row.get("team")
                )

    # --------------------------------------------------------
    # IDENTIFY PREVIOUS TEAM, NEW TEAM AND TRADE AMOUNT
    # --------------------------------------------------------
    previous_teams = []
    new_teams = []
    trade_amounts = []

    for _, row in traded.iterrows():

        player_key = normalize_player_key(
            row.get("player_name")
        )

        current_team = normalize_team_code(
            row.get("team")
        )

        trade_info = TRADE_HISTORY.get(
            player_key
        )

        if trade_info:

            previous_team, mapped_new_team, amount = trade_info

        else:

            previous_team = previous_lookup.get(
                player_key,
                "",
            )

            mapped_new_team = current_team
            amount = None

        # Retained dataset determines the current team.
        new_team = current_team or mapped_new_team

        previous_teams.append(previous_team)
        new_teams.append(new_team)
        trade_amounts.append(amount)

    traded["previous_team"] = previous_teams
    traded["new_team"] = new_teams

    traded["trade_amount_lakh"] = pd.array(
        trade_amounts,
        dtype="Int64",
    )

    # --------------------------------------------------------
    # REMOVE (T) FROM DISPLAYED PLAYER NAMES
    # --------------------------------------------------------

    traded["player_name"] = traded[
        "player_name"
    ].map(
        lambda value: re.sub(
            r"\s*\(T\)\s*$",
            "",
            clean_text(value),
            flags=re.IGNORECASE,
        )
    )

    traded["source"] = "Traded"

    return traded.drop_duplicates(
        subset=[
            "player_key",
            "team",
        ]
    ).reset_index(drop=True)


# ============================================================
# LOAD ALL DATASETS
# ============================================================

@lru_cache(maxsize=1)
def _load_all_datasets_cached() -> dict[str, pd.DataFrame]:

    teams = load_teams(
        DATASET_FILES["teams"]
    )

    retained = load_retained_players(
        DATASET_FILES["retained"]
    )

    released = load_released_players(
        DATASET_FILES["released"]
    )

    auction = load_auction_players(
        DATASET_FILES["auction"]
    )

    auction_results = load_auction_results(
        DATASET_FILES["auction_results"]
    )

    auction = attach_auction_results(
    auction,
    auction_results,
    )

    experience_lookup = build_experience_lookup(
        auction,
        auction_results,
    )

    retained = attach_ipl_experience(
        retained,
        experience_lookup,
    )

    released = attach_ipl_experience(
        released,
        experience_lookup,
    )

    traded = load_traded_players(
        retained,
        released,
    )

    return {
        "teams": teams,
        "retained": retained,
        "released": released,
        "traded": traded,
        "auction": auction,
        "auction_results": auction_results,
    }


# ============================================================
# PUBLIC DATA ACCESSORS
# ============================================================

def get_all_datasets() -> dict[str, pd.DataFrame]:

    return _load_all_datasets_cached()


def get_teams() -> pd.DataFrame:

    return get_all_datasets()["teams"].copy()


def get_teams_data() -> pd.DataFrame:

    return get_teams()


def get_retained_players() -> pd.DataFrame:

    return get_all_datasets()["retained"].copy()


def get_released_players() -> pd.DataFrame:

    return get_all_datasets()["released"].copy()


def get_traded_players() -> pd.DataFrame:

    return get_all_datasets()["traded"].copy()


def get_auction_players() -> pd.DataFrame:

    return get_all_datasets()["auction"].copy()


def get_auction_results() -> pd.DataFrame:

    return get_all_datasets()["auction_results"].copy()

def get_team_post_auction_financials() -> dict[str, dict[str, Any]]:
    """Backward-friendly accessor for post-auction team finances."""

    return get_post_auction_financial_data()


# ============================================================
# DATASET INFORMATION
# ============================================================

def get_dataset_info() -> dict:

    datasets = get_all_datasets()

    return {
        "dataset_directory": str(DATASET_DIR),

        "total_teams": len(
            datasets["teams"]
        ),

        "total_retained_players": len(
            datasets["retained"]
        ),

        "total_released_players": len(
            datasets["released"]
        ),

        "total_traded_players": len(
            datasets["traded"]
        ),

        "total_auction_players": len(
            datasets["auction"]
        ),

        "total_auction_results": len(
            datasets["auction_results"]
        ),

        "retained_players_with_ipl_matches": int(
            datasets["retained"]["ipl_matches"]
            .notna()
            .sum()
        ),

        "released_players_with_ipl_matches": int(
            datasets["released"]["ipl_matches"]
            .notna()
            .sum()
        ),
    }


# ============================================================
# CACHE REFRESH
# ============================================================

def refresh_dataset_cache() -> dict:

    _load_all_datasets_cached.cache_clear()

    return {
        "message": "Datasets refreshed successfully",
        "info": get_dataset_info(),
    }


def refresh_datasets() -> dict:

    """Backward-compatible refresh function for API routers."""

    return refresh_dataset_cache()


# ============================================================
# DATASET VALIDATION
# ============================================================

def validate_dataset_files() -> dict:

    return {
        key: {
            "path": str(path),
            "exists": path.exists(),
        }
        for key, path in DATASET_FILES.items()
    }