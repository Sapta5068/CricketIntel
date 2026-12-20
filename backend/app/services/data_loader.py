import pandas as pd

from pathlib import Path
from functools import lru_cache


# ==================================================
# PROJECT PATHS
# ==================================================

import os

_HERE = Path(__file__).resolve().parent


def _find_dataset_dir():
    """Locate dataset/ipl_2027 (env override, then walk up from this file)."""
    override = os.environ.get("IPL_DATASET_DIR")
    if override:
        return Path(override)
    for parent in [_HERE, *_HERE.parents]:
        candidate = parent / "dataset" / "ipl_2027"
        if candidate.is_dir():
            return candidate
    return _HERE / "dataset" / "ipl_2027"


DATASET_DIR = _find_dataset_dir()
BASE_DIR = DATASET_DIR.parent.parent

DATASET_FILES = {
    "teams": DATASET_DIR / "Teams.csv",

    "retained": DATASET_DIR / "TATA_IPL_2027_-_Retained_Player_List.csv",

    "released": DATASET_DIR / "TATA_IPL_2027-_Release_Player_List.csv",

    "auction": DATASET_DIR / "ipl_2027_auction_list.csv",

    "auction_results": DATASET_DIR / "ipl_2027_auctioned_players_status.csv",
}


# ==================================================
# IPL TEAM INFORMATION
# ==================================================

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
    "SRH": "Sunrisers Hyderabad"
}


# ==================================================
# FINANCIAL SUMMARY LABELS
# ==================================================

SUMMARY_LABELS = [
    "no of players",
    "no of overseas players",
    "total money spent",
    "retention deduction",
    "salary cap available"
]


# ==================================================
# READ CSV FILE
# ==================================================

def read_csv_file(file_path):

    if not file_path.exists():

        raise FileNotFoundError(
            f"Dataset file not found: {file_path}"
        )

    encodings = [
        "utf-8-sig",
        "utf-8",
        "cp1252",
        "latin1"
    ]

    for encoding in encodings:

        try:

            return pd.read_csv(
                file_path,
                header=None,
                encoding=encoding
            )

        except UnicodeDecodeError:
            continue

    raise ValueError(
        f"Unable to read CSV file: {file_path}"
    )


# ==================================================
# NORMALIZE RETAINED / RELEASED PLAYER FILES
# ==================================================

def normalize_player_file(file_path):

    raw_df = read_csv_file(file_path)

    player_tables = []
    traded_tables = []

    financial_summary = {}

    valid_team_codes = set(TEAM_NAMES.keys())

    team_columns = []

    # --------------------------------------------------
    # DETECT TEAM COLUMNS
    # --------------------------------------------------

    for column in range(raw_df.shape[1]):

        values = (
            raw_df.iloc[:, column]
            .dropna()
            .astype(str)
            .str.strip()
            .str.upper()
        )

        matching_teams = values[
            values.isin(valid_team_codes)
        ]

        if not matching_teams.empty:
            team_columns.append(column)

    # --------------------------------------------------
    # DETECT CSV BLOCK WIDTH
    # --------------------------------------------------

    if len(team_columns) > 1:

        differences = [
            team_columns[i + 1] - team_columns[i]
            for i in range(len(team_columns) - 1)
        ]

        block_width = max(
            4,
            min(5, int(pd.Series(differences).mode().iloc[0]) - 1)
        )

    else:
        block_width = 5

    # --------------------------------------------------
    # PROCESS EACH TEAM BLOCK
    # --------------------------------------------------

    for start in team_columns:

        if start + block_width > raw_df.shape[1]:
            continue

        block = raw_df.iloc[
            :,
            start:start + block_width
        ].copy()

        # Retained CSV: 5 columns
        # Released CSV: 4 columns

        if block_width == 5:

            block.columns = [
                "team",
                "player_name",
                "status",
                "role",
                "salary"
            ]

        else:

            block.columns = [
                "team",
                "player_name",
                "status",
                "salary"
            ]

            block["role"] = ""

            block = block[
                [
                    "team",
                    "player_name",
                    "status",
                    "role",
                    "salary"
                ]
            ]

        # --------------------------------------------------
        # IDENTIFY TEAM
        # --------------------------------------------------

        team_values = (
            block["team"]
            .dropna()
            .astype(str)
            .str.strip()
            .str.upper()
        )

        team_values = team_values[
            team_values.isin(valid_team_codes)
        ]

        if team_values.empty:
            continue

        team_short = team_values.iloc[0]

        # --------------------------------------------------
        # EXTRACT FINANCIAL SUMMARY
        # --------------------------------------------------

        summary_rows = block[
            block["player_name"]
            .astype(str)
            .str.strip()
            .str.lower()
            .isin(SUMMARY_LABELS)
        ]

        for _, row in summary_rows.iterrows():

            label = (
                str(row["player_name"])
                .strip()
                .lower()
            )

            value = pd.to_numeric(
                row["salary"],
                errors="coerce"
            )

            if pd.notna(value):

                if team_short not in financial_summary:
                    financial_summary[team_short] = {}

                financial_summary[team_short][label] = float(value)

        # --------------------------------------------------
        # REMOVE SUMMARY ROWS
        # --------------------------------------------------

        block = block[
            ~block["player_name"]
            .astype(str)
            .str.strip()
            .str.lower()
            .isin(SUMMARY_LABELS)
        ]

        # --------------------------------------------------
        # REMOVE HEADER ROWS
        # --------------------------------------------------

        block = block[
            block["player_name"]
            .astype(str)
            .str.strip()
            .str.lower() != "player"
        ]

        # --------------------------------------------------
        # REMOVE EMPTY PLAYER NAMES
        # --------------------------------------------------

        block = block[
            block["player_name"].notna()
        ].copy()

        # --------------------------------------------------
        # CLEAN PLAYER DATA
        # --------------------------------------------------

        block["team"] = team_short

        block["player_name"] = (
            block["player_name"]
            .astype(str)
            .str.strip()
        )

        block["status"] = (
            block["status"]
            .fillna("")
            .astype(str)
            .str.strip()
        )

        block["role"] = (
            block["role"]
            .fillna("")
            .astype(str)
            .str.strip()
        )

        block["salary"] = pd.to_numeric(
            block["salary"],
            errors="coerce"
        )

        block = block[
            (block["player_name"] != "")
            & (block["player_name"].str.lower() != "nan")
        ].copy()

        # --------------------------------------------------
        # IDENTIFY TRADED PLAYERS
        # --------------------------------------------------

        traded_mask = block["player_name"].str.contains(
            r"\s*\(T\)\s*$",
            case=False,
            regex=True,
            na=False
        )

        traded_df = block[traded_mask].copy()

        normal_df = block[~traded_mask].copy()

        # --------------------------------------------------
        # SEPARATE TRADED PLAYERS
        # --------------------------------------------------

        if not traded_df.empty:

            traded_df["player_name"] = (
                traded_df["player_name"]
                .str.replace(
                    r"\s*\(T\)\s*$",
                    "",
                    regex=True,
                    case=False
                )
                .str.strip()
            )

            traded_df["previous_team"] = ""

            traded_tables.append(traded_df)

        # --------------------------------------------------
        # ADD NORMAL PLAYERS
        # --------------------------------------------------

        if not normal_df.empty:
            player_tables.append(normal_df)

    # ==================================================
    # COMBINE NORMAL PLAYERS
    # ==================================================

    if player_tables:

        final_df = pd.concat(
            player_tables,
            ignore_index=True
        )

        final_df = final_df.drop_duplicates(
            subset=["team", "player_name"]
        ).reset_index(drop=True)

    else:

        final_df = pd.DataFrame(
            columns=[
                "team",
                "player_name",
                "status",
                "role",
                "salary"
            ]
        )

    # ==================================================
    # COMBINE TRADED PLAYERS
    # ==================================================

    if traded_tables:

        traded_final_df = pd.concat(
            traded_tables,
            ignore_index=True
        )

        traded_final_df = traded_final_df.drop_duplicates(
            subset=["team", "player_name"]
        ).reset_index(drop=True)

    else:

        traded_final_df = pd.DataFrame(
            columns=[
                "team",
                "player_name",
                "status",
                "role",
                "salary",
                "previous_team"
            ]
        )

    return final_df, financial_summary, traded_final_df

# ==================================================
# LOAD AUCTION PLAYER DATA
# ==================================================

def load_auction_players(file_path):

    if not file_path.exists():
        raise FileNotFoundError(
            f"Auction dataset not found: {file_path}"
        )

    # Read the CSV with encoding fallback.
    auction_df = None
    for encoding in ["utf-8-sig", "utf-8", "cp1252", "latin1"]:
        try:
            auction_df = pd.read_csv(file_path, encoding=encoding)
            break
        except UnicodeDecodeError:
            continue

    if auction_df is None:
        raise ValueError(f"Unable to read auction dataset: {file_path}")

    # Normalize headings so punctuation, spaces and symbols do not
    # prevent the loader from recognizing the updated CSV columns.
    def normalize_column_name(value):
        import re

        value = str(value).strip().lower()
        value = value.replace("&", "and")
        return re.sub(r"[^a-z0-9]+", "_", value).strip("_")

    auction_df.columns = [
        normalize_column_name(column)
        for column in auction_df.columns
    ]

    # Map headings from different auction-list versions to the
    # standard names expected by the API and frontend.
    column_aliases = {
        "list_sr_no": [
            "list_sr_no", "sr_no", "serial_no", "list_serial_no",
            "serial_number", "sr"
        ],
        "set_no": ["set_no", "set_number"],
        "auction_set": ["auction_set", "2027_set", "set", "set_name"],
        "player_name": ["player_name", "name", "full_name", "player"],
        "country": ["country", "nationality", "country_name"],
        "age": ["age", "player_age"],
        "specialism": [
            "specialism", "specialism_role", "role", "player_role"
        ],
        "batting_style": ["batting_style", "batting"],
        "bowling_style": ["bowling_style", "bowling"],
        "test_caps": ["test_caps", "tests", "test"],
        "odi_caps": ["odi_caps", "odis", "odi"],
        "t20_caps": ["t20_caps", "t20is", "t20i_caps", "t20"],
        "ipl_matches": ["ipl_matches", "ipl_match", "total_ipl_matches", "ipl"],
        "ipl_2026_team": [
            "ipl_2026_team", "2026_team", "2026_ipl_team", "ipl_2026_franchise"
        ],
        "ipl_2026_matches": [
            "ipl_2026_matches", "2026_ipl", "2026_ipl_matches"
        ],
        "player_category": [
            "player_category", "category", "c_u_a", "c_u_a_category",
            "capped_uncapped_overseas", "capped_uncapped"
        ],
        "reserve_price_lakh": [
            "reserve_price_lakh", "reserve_price_rs_lakh",
            "reserve_price_inr_lakh", "reserve_price_lakhs",
            "base_price_lakh", "base_price_rs_lakh"
        ],
        "reserve_price_crore": [
            "reserve_price_crore", "reserve_price_rs_crore",
            "reserve_price_inr_crore", "base_price_crore"
        ],
    }

    rename_map = {}
    existing_columns = set(auction_df.columns)

    for canonical_name, aliases in column_aliases.items():
        for alias in aliases:
            if alias in existing_columns:
                rename_map[alias] = canonical_name
                break

    auction_df = auction_df.rename(columns=rename_map)

    # Handle files where the player's name is split into First Name
    # and Surname instead of a single Player Name column.
    if "player_name" not in auction_df.columns:
        first_name_column = next(
            (
                column for column in ["first_name", "firstname"]
                if column in auction_df.columns
            ),
            None,
        )
        surname_column = next(
            (
                column for column in ["surname", "last_name", "lastname"]
                if column in auction_df.columns
            ),
            None,
        )

        if first_name_column or surname_column:
            first_names = (
                auction_df[first_name_column].fillna("").astype(str).str.strip()
                if first_name_column
                else pd.Series("", index=auction_df.index)
            )
            surnames = (
                auction_df[surname_column].fillna("").astype(str).str.strip()
                if surname_column
                else pd.Series("", index=auction_df.index)
            )
            auction_df["player_name"] = (
                first_names + " " + surnames
            ).str.strip()

    # Do not silently return an empty auction pool when the name
    # heading is unknown. Show a useful error instead.
    if "player_name" not in auction_df.columns:
        raise ValueError(
            "The auction CSV does not contain a recognizable player-name "
            "column. Expected 'Player Name' or 'First Name' and 'Surname'. "
            f"Found columns: {list(auction_df.columns)}"
        )

    optional_columns = [
        "list_sr_no", "set_no", "auction_set", "country", "age",
        "specialism", "batting_style", "bowling_style", "test_caps",
        "odi_caps", "t20_caps", "ipl_matches", "ipl_2026_team",
        "ipl_2026_matches", "player_category", "reserve_price_lakh",
        "reserve_price_crore",
    ]

    for column in optional_columns:
        if column not in auction_df.columns:
            auction_df[column] = pd.NA

    auction_df["player_name"] = (
        auction_df["player_name"]
        .fillna("")
        .astype(str)
        .str.strip()
    )

    text_columns = [
        "country", "specialism", "batting_style", "bowling_style",
        "player_category", "auction_set", "ipl_2026_team",
    ]

    for column in text_columns:
        auction_df[column] = (
            auction_df[column]
            .fillna("")
            .astype(str)
            .str.strip()
        )

    numeric_columns = [
        "list_sr_no", "set_no", "age", "test_caps", "odi_caps",
        "t20_caps", "ipl_matches", "ipl_2026_matches",
        "reserve_price_lakh", "reserve_price_crore",
    ]

    for column in numeric_columns:
        auction_df[column] = pd.to_numeric(
            auction_df[column]
            .astype("string")
            .str.replace(",", "", regex=False),
            errors="coerce",
        )

    # Convert between INR Lakh and Crore when only one unit exists.
    lakh_values = auction_df["reserve_price_lakh"]
    crore_values = auction_df["reserve_price_crore"]

    missing_crore = crore_values.isna() & lakh_values.notna()
    auction_df.loc[missing_crore, "reserve_price_crore"] = (
        lakh_values.loc[missing_crore] / 100
    )

    missing_lakh = lakh_values.isna() & crore_values.notna()
    auction_df.loc[missing_lakh, "reserve_price_lakh"] = (
        crore_values.loc[missing_lakh] * 100
    )

    auction_df = auction_df[
        auction_df["player_name"].ne("")
    ].copy()

    # Keep the order of the auction itself: set number, then list number.
    auction_df = auction_df.sort_values(
        ["set_no", "list_sr_no"], kind="stable", na_position="last"
    )

    auction_df = auction_df.drop_duplicates(
        subset=["player_name"]
    ).reset_index(drop=True)

    return auction_df


# ==================================================
# LOAD AUCTION RESULTS (SOLD / UNSOLD)
# ==================================================

def parse_price_to_lakh(value):
    """'₹30 L' -> 30, '₹1.5 Cr' -> 150, '--' -> None."""
    import re

    text = str(value).replace(",", "").strip()
    match = re.search(r"([\d.]+)\s*(cr|crore|l|lakh|lac)?", text, re.I)
    if not match or not match.group(1).replace(".", "", 1).isdigit():
        return None
    number = float(match.group(1))
    unit = (match.group(2) or "l").lower()
    return number * 100 if unit.startswith("cr") else number


def normalize_player_key(name):
    import re

    return re.sub(r"[^a-z0-9]+", "", str(name).casefold())


# Results-file spellings that differ from the auction list.
RESULT_NAME_ALIASES = {
    "towhid hridoy": "Tawhid Hridoy",
    "sangaraju sooraj varma": "S Sooraj Varma",
    "aryaman singh dhaliwal": "Aryaman Singh",
    "william orourke": "Will O'Rourke",
    "yudhvir singh charak": "Yudhvir Singh",
    "mohammed salahuddin izhar": "Mohammed Izhar",
    "yashvardhan dalal": "Yash Dalal",
    "manvanth kumar l": "Manvanth Kumar",
    "sukhdeep bajwa": "Sukhdeep Singh Bajwa",
    "maramreddy hemanth reddy": "M Hemanth Reddy",
    "am ghazanfar": "Allah Mohammad Ghazanfar",
    "arab gul momand": "Arab Gul",
}


def load_auction_results(file_path):
    if not file_path.exists():
        return pd.DataFrame(columns=[
            "player_name", "role", "country", "status", "base_price_lakh",
            "final_price_lakh", "team",
        ])

    df = None
    for encoding in ["utf-8-sig", "utf-8", "cp1252", "latin1"]:
        try:
            df = pd.read_csv(file_path, encoding=encoding)
            break
        except UnicodeDecodeError:
            continue
    if df is None:
        raise ValueError(f"Unable to read auction results: {file_path}")

    df.columns = [str(c).strip().lower().replace(" ", "_") for c in df.columns]
    df = df.rename(columns={"player": "player_name"})

    df["player_name"] = df["player_name"].fillna("").astype(str).str.strip()
    df = df[df["player_name"] != ""].copy()
    df["status"] = df["status"].fillna("").astype(str).str.strip().str.lower()
    df["team"] = (
        df["team"].fillna("").astype(str).str.strip().str.upper()
        .replace({"--": ""})
    )
    df["base_price_lakh"] = df["base_price"].map(parse_price_to_lakh)
    df["final_price_lakh"] = df["final_price"].map(parse_price_to_lakh)
    df.loc[df["status"] != "sold", "final_price_lakh"] = None
    for col in ["role", "country"]:
        df[col] = df[col].fillna("").astype(str).str.strip()
    df["player_name"] = df["player_name"].map(
        lambda n: RESULT_NAME_ALIASES.get(n.casefold(), n)
    )
    df["player_key"] = df["player_name"].map(normalize_player_key)

    return df[[
        "player_name", "player_key", "role", "country", "status",
        "base_price_lakh", "final_price_lakh", "team",
    ]].reset_index(drop=True)


# ==================================================
# LOAD TEAM DATA
# ==================================================

def load_teams():

    return pd.DataFrame({

        "team_short": list(TEAM_NAMES.keys()),

        "team_name": list(TEAM_NAMES.values())

    })


# ==================================================
# LOAD ALL DATASETS
# ==================================================

@lru_cache(maxsize=1)
def get_all_datasets():

    # --------------------------------------------------
    # RETAINED AND TRADED PLAYERS
    # --------------------------------------------------

    retained_df, retained_financials, traded_df = normalize_player_file(
        DATASET_FILES["retained"]
    )


    # --------------------------------------------------
    # RELEASED PLAYERS
    # --------------------------------------------------

    released_df, _, _ = normalize_player_file(
        DATASET_FILES["released"]
    )


        # --------------------------------------------------
    # MATCH PREVIOUS FRANCHISE
    # --------------------------------------------------

    if not traded_df.empty:

        known_previous_teams = {

            "arshdeep singh": "PBKS",
            "hardik pandya": "MI",
            "harshal patel": "SRH",
            "jack edwards": "SRH",
            "khaleel ahmed": "CSK",
            "kuldeep yadav": "DC",
            "liam livingstone": "SRH",
            "manimaran siddharth": "LSG",
            "mohammed shami": "LSG",
            "nathan ellis": "CSK",
            "rishabh pant": "LSG",
            "sam curran": "RR",
            "t. natarajan": "DC",
            "zeeshan ansari": "SRH",
            "gurnoor brar": "GT",
            "suryansh shedge": "PBKS",

        }

        for index, row in traded_df.iterrows():

            player_key = str(
                row["player_name"]
            ).strip().casefold()

            previous_team = known_previous_teams.get(
                player_key,
                ""
            )

            traded_df.at[
                index,
                "previous_team"
            ] = previous_team

    # --------------------------------------------------
    # AUCTION PLAYERS
    # --------------------------------------------------

    auction_df = load_auction_players(
        DATASET_FILES["auction"]
    )


    # --------------------------------------------------
    # TEAM DATA
    # --------------------------------------------------

    team_codes = sorted(
        set(TEAM_NAMES.keys())
        | set(retained_df["team"].dropna())
        | set(released_df["team"].dropna())
        | set(traded_df["team"].dropna())
    )

    teams_df = pd.DataFrame({

        "team_short": team_codes,

        "team_name": [
            TEAM_NAMES.get(code, code)
            for code in team_codes
        ]

    })


    # --------------------------------------------------
    # RETURN ALL DATASETS
    # --------------------------------------------------

    auction_results_df = load_auction_results(
        DATASET_FILES["auction_results"]
    )

    return {

        "auction_results": auction_results_df,

        "teams": teams_df,

        "retained": retained_df,

        "released": released_df,

        "traded": traded_df,

        "auction": auction_df,

        "financials": retained_financials

    }


# ==================================================
# INDIVIDUAL DATA ACCESS FUNCTIONS
# ==================================================

def get_teams_data():

    return get_all_datasets()["teams"].copy()


def get_retained_players():

    return get_all_datasets()["retained"].copy()


def get_released_players():

    return get_all_datasets()["released"].copy()


def get_traded_players():

    return get_all_datasets()["traded"].copy()


def get_auction_players():

    return get_all_datasets()["auction"].copy()


def get_auction_results():

    return get_all_datasets()["auction_results"].copy()


def get_financial_data():

    return get_all_datasets()["financials"].copy()


# ==================================================
# DATASET INFORMATION
# ==================================================

def get_dataset_info():

    datasets = get_all_datasets()

    return {

        "total_teams": len(datasets["teams"]),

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

        "total_player_records": (
            len(datasets["retained"])
            + len(datasets["released"])
            + len(datasets["traded"])
        )

    }


# ==================================================
# REFRESH DATASETS
# ==================================================

def refresh_datasets():

    get_all_datasets.cache_clear()

    return {

        "message": "Datasets refreshed successfully"

    }