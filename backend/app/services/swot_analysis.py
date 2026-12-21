from collections import Counter
from typing import Any

from app.services.data_loader import get_all_datasets


# ============================================================
# CONFIGURATION
# ============================================================

TEAM_NAMES = [
    "CSK", "DC", "GT", "KKR", "LSG",
    "MI", "PBKS", "RR", "RCB", "SRH"
]

MAX_SQUAD_SIZE = 25
MAX_OVERSEAS_PLAYERS = 8

ROLE_TARGETS = {
    "Batter": 5,
    "Wicket-Keeper": 2,
    "All-Rounder": 4,
    "Bowler": 6,
}

CAPABILITY_TARGETS = {
    "batting_depth": 10,
    "wicketkeeping_depth": 2,
    "bowling_depth": 10,
}

# Analytical reference benchmarks.
# These are not official IPL squad requirements.

# ============================================================
# STRUCTURAL BALANCE BENCHMARKS
# ============================================================

# These are analytical reference ranges, not official IPL rules.
# Scores decrease when a department falls outside its range.

# ============================================================
# STRUCTURAL BALANCE SCORING CONFIGURATION
# ============================================================

# Reference targets for a complete 25-player squad.
# These are analytical benchmarks, not official IPL rules.

ROLE_BALANCE_RANGES = {
    "Batter": (4, 7),
    "Wicket-Keeper": (2, 4),
    "All-Rounder": (3, 6),
    "Bowler": (7, 11),
}

SPECIALIST_BALANCE_RANGES = {
    "specialist_batters": (4, 7),
    "specialist_bowlers": (7, 10),
    "all_rounders": (3, 6),
}

CAPABILITY_BALANCE_RANGES = {
    "batting_depth": (11, 15),
    "wicketkeeping_depth": (2, 4),
    "bowling_depth": (14, 18),
}

# Total = 100 points.

SCORING_WEIGHTS = {
    "primary_role_distribution": 25,
    "specialist_composition": 20,
    "capability_balance": 25,
    "squad_completion": 15,
    "overseas_balance": 15,
}

# Overseas representation reference band.

OVERSEAS_MIN_SHARE = 0.15
OVERSEAS_MAX_SHARE = 0.32
OVERSEAS_IDEAL_SHARE = 0.235

# Overseas representation reference band.

OVERSEAS_MIN_SHARE = 0.15
OVERSEAS_MAX_SHARE = 0.32
OVERSEAS_IDEAL_SHARE = 0.235

ROLE_ALIASES = {
    "batsman": "Batter",
    "batter": "Batter",
    "bat": "Batter",

    "wicketkeeper": "Wicket-Keeper",
    "wicket keeper": "Wicket-Keeper",
    "wicket keeper batter": "Wicket-Keeper",
    "wicketkeeper batter": "Wicket-Keeper",
    "wicket keeper batsman": "Wicket-Keeper",
    "wicketkeeper batsman": "Wicket-Keeper",
    "wk": "Wicket-Keeper",

    "allrounder": "All-Rounder",
    "all rounder": "All-Rounder",

    "bowler": "Bowler",
    "bowling": "Bowler",
}

ROLE_ORDER = [
    "Batter",
    "Wicket-Keeper",
    "All-Rounder",
    "Bowler",
]


# ============================================================
# GENERAL HELPERS
# ============================================================

def clean_text(value: Any) -> str:

    if value is None:
        return ""

    text = str(value).strip()

    if text.lower() in {"nan", "none", "null", "nat"}:
        return ""

    return text


def normalize_role(value: Any) -> str:

    role = clean_text(value).lower()

    role = role.replace("-", " ")
    role = role.replace("_", " ")
    role = " ".join(role.split())

    if role in ROLE_ALIASES:
        return ROLE_ALIASES[role]

    if "wicketkeeper" in role or "wicket keeper" in role:
        return "Wicket-Keeper"

    if "allrounder" in role or "all rounder" in role:
        return "All-Rounder"

    if "batter" in role or "batsman" in role:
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

        text = str(value).strip().replace(",", "")

        if not text or text.lower() in {"nan", "none", "null"}:
            return None

        text = text.replace("₹", "").strip()

        if text.lower().endswith("cr"):
            return float(text[:-2].strip())

        if text.lower().endswith("l"):
            return float(text[:-1].strip()) / 100

        return float(text)

    except (ValueError, TypeError):

        return None


def get_value(row: dict, *keys, default=None):

    normalized = {
        str(key).strip().lower().replace("_", " "): value
        for key, value in row.items()
    }

    for key in keys:

        lookup = key.strip().lower().replace("_", " ")

        if lookup in normalized:

            value = normalized[lookup]

            if clean_text(value):
                return value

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

        return [
            item if isinstance(item, dict) else {}
            for item in dataset
        ]

    if isinstance(dataset, dict):
        return [dataset]

    return []


def is_overseas(status=None, country=None) -> bool:

    status_text = clean_text(status).lower()
    country_text = clean_text(country).lower()

    if status_text in {
        "overseas",
        "foreign",
        "international",
    }:
        return True

    if country_text:

        indian_names = {
            "india",
            "indian",
            "ind",
        }

        return country_text not in indian_names

    return False


# ============================================================
# PLAYER PREPARATION
# ============================================================

def prepare_player(
    row: dict,
    team: str,
    source: str,
    previous_team: str | None = None,
) -> dict | None:

    player_name = clean_text(
        get_value(
            row,
            "player_name",
            "player",
            "name",
            "player name",
        )
    )

    if not player_name:
        return None

    status = clean_text(
        get_value(row, "status", "player_status")
    )

    country = clean_text(
        get_value(row, "country", "nationality")
    )

    original_role = clean_text(
        get_value(row, "role", "player_role")
    )

    role = normalize_role(original_role)

    price = to_number(
        get_value(
            row,
            "final_price",
            "price",
            "sold_price",
            "salary",
            "amount",
        )
    )

    return {
        "player_name": player_name,
        "team": normalize_team(team),
        "previous_team": normalize_team(previous_team) if previous_team else None,
        "status": status,
        "role": role,
        "role_detail": original_role,
        "country": country,
        "is_overseas": is_overseas(status, country),
        "source": source,
        "price": price,
    }


def unique_players(players: list[dict]) -> list[dict]:

    unique = {}

    for player in players:

        key = player["player_name"].strip().lower()

        if key not in unique:
            unique[key] = player

    return list(unique.values())


# ============================================================
# DUAL-ROLE CAPABILITY ANALYSIS
# ============================================================

def get_player_capabilities(player: dict) -> dict:

    role = player.get("role", "Unknown")

    role_detail = clean_text(
        player.get("role_detail", "")
    ).lower()

    normalized_detail = role_detail.replace("-", " ")
    normalized_detail = normalized_detail.replace("_", " ")
    normalized_detail = " ".join(normalized_detail.split())

    is_wicketkeeper_batter = (
        role == "Wicket-Keeper"
        and (
            "batter" in normalized_detail
            or "batsman" in normalized_detail
        )
    )

    is_wicketkeeper = role == "Wicket-Keeper"

    is_all_rounder = role == "All-Rounder"

    is_specialist_batter = role == "Batter"

    is_specialist_bowler = role == "Bowler"

    batting = (
        is_specialist_batter
        or is_wicketkeeper_batter
        or is_all_rounder
    )

    wicketkeeping = is_wicketkeeper

    bowling = (
        is_specialist_bowler
        or is_all_rounder
    )

    return {
        "batting": batting,
        "wicketkeeping": wicketkeeping,
        "bowling": bowling,
        "specialist_batter": is_specialist_batter,
        "wicketkeeper_batter": is_wicketkeeper_batter,
        "all_rounder": is_all_rounder,
        "specialist_bowler": is_specialist_bowler,
    }


def calculate_capability_composition(
    players: list[dict],
) -> dict:

    capability_counts = {
        "batting_depth": 0,
        "wicketkeeping_depth": 0,
        "bowling_depth": 0,
        "specialist_batters": 0,
        "wicketkeeper_batters": 0,
        "all_rounders": 0,
        "specialist_bowlers": 0,
    }

    capability_players = {
        key: []
        for key in capability_counts
    }

    for player in players:

        capabilities = get_player_capabilities(player)

        name = player["player_name"]

        mapping = {
            "batting": "batting_depth",
            "wicketkeeping": "wicketkeeping_depth",
            "bowling": "bowling_depth",
            "specialist_batter": "specialist_batters",
            "wicketkeeper_batter": "wicketkeeper_batters",
            "all_rounder": "all_rounders",
            "specialist_bowler": "specialist_bowlers",
        }

        for capability, output_key in mapping.items():

            if capabilities[capability]:

                capability_counts[output_key] += 1

                capability_players[output_key].append(name)

    return {
        "counts": capability_counts,
        "players": capability_players,
    }


# ============================================================
# DATASET PREPARATION
# ============================================================

def get_player_records(datasets: dict):

    retained_records = dataframe_records(
        datasets.get("retained")
    )

    traded_records = dataframe_records(
        datasets.get("traded")
    )

    auction_records = dataframe_records(
        datasets.get("auction_results")
    )

    before_players = []
    auction_purchases = []

    # RETAINED PLAYERS

    for row in retained_records:

        team = normalize_team(
            get_value(row, "team", "current_team")
        )

        if team not in TEAM_NAMES:
            continue

        player = prepare_player(
            row=row,
            team=team,
            source="Retained",
        )

        if player:
            before_players.append(player)

    # TRADED PLAYERS

    for row in traded_records:

        new_team = normalize_team(
            get_value(
                row,
                "team",
                "new_team",
                "destination_team",
                "current_team",
            )
        )

        previous_team = normalize_team(
            get_value(
                row,
                "previous_team",
                "old_team",
                "from_team",
                "previous franchise",
            )
        )

        if new_team not in TEAM_NAMES:
            continue

        player = prepare_player(
            row=row,
            team=new_team,
            source="Trade",
            previous_team=previous_team or None,
        )

        if player:
            before_players.append(player)

    # AUCTION PURCHASES

    for row in auction_records:

        status = clean_text(
            get_value(row, "status", "auction_status")
        ).lower()

        team = normalize_team(
            get_value(row, "team", "sold_to", "franchise")
        )

        if status not in {"sold", "purchased"}:
            continue

        if team not in TEAM_NAMES:
            continue

        player = prepare_player(
            row=row,
            team=team,
            source="Auction",
        )

        if player:
            auction_purchases.append(player)

    return before_players, auction_purchases


# ============================================================
# SQUAD COMPOSITION
# ============================================================

def calculate_squad_composition(players: list[dict]) -> dict:

    role_counts = Counter(
        player["role"]
        for player in players
    )

    overseas_count = sum(
        1 for player in players
        if player["is_overseas"]
    )

    total_players = len(players)

    indian_count = total_players - overseas_count

    role_distribution = {
        role: role_counts.get(role, 0)
        for role in ROLE_ORDER
    }

    remaining_squad_slots = max(
        0,
        MAX_SQUAD_SIZE - total_players,
    )

    remaining_overseas_slots = max(
        0,
        MAX_OVERSEAS_PLAYERS - overseas_count,
    )

    capabilities = calculate_capability_composition(
        players
    )

    return {
        "total_players": total_players,
        "overseas_players": overseas_count,
        "indian_players": indian_count,
        "roles": role_distribution,
        "capabilities": capabilities,
        "remaining_squad_slots": remaining_squad_slots,
        "remaining_overseas_slots": remaining_overseas_slots,
        "squad_limit_exceeded": total_players > MAX_SQUAD_SIZE,
        "overseas_limit_exceeded": overseas_count > MAX_OVERSEAS_PLAYERS,
    }

# ============================================================
# STRUCTURAL BALANCE SCORING MODEL
# ============================================================

def calculate_range_score(
    count: float,
    minimum: int,
    maximum: int,
) -> float:
    """
    Generous scoring model.

    - Players within the reference range receive high scores.
    - Small shortages and excesses receive mild penalties.
    - Larger deviations receive progressively greater penalties.
    """

    if minimum <= count <= maximum:

        ideal = (minimum + maximum) / 2

        distance = abs(count - ideal)

        maximum_distance = max(
            (maximum - minimum) / 2,
            1,
        )

        return max(
            0.0,
            1.0 - (
                0.10 * distance / maximum_distance
            ),
        )

    if count < minimum:

        shortage = minimum - count

        return max(
            0.0,
            1.0 - (
                0.50 * shortage / max(minimum, 1)
            ),
        )

    excess = count - maximum

    return max(
        0.0,
        1.0 - (
            0.50 * excess / max(maximum, 1)
        ),
    )


def calculate_category_score(
    counts: dict,
    reference_ranges: dict,
    weight: float,
) -> float:

    scores = []

    for category, (minimum, maximum) in reference_ranges.items():

        count = counts.get(category, 0)

        scores.append(
            calculate_range_score(
                count=count,
                minimum=minimum,
                maximum=maximum,
            )
        )

    if not scores:
        return 0.0

    return (
        sum(scores) / len(scores)
    ) * weight


# ============================================================
# 1. PRIMARY ROLE DISTRIBUTION — 25 POINTS
# ============================================================

def calculate_primary_role_score(
    composition: dict,
) -> float:
    """
    Evaluates primary roles while recognising dual-role players.

    Wicketkeeper-batters receive additional batting credit
    because they provide a genuine batting option.

    The original primary-role counts remain unchanged in
    the squad composition report.
    """

    roles = composition.get("roles", {})

    capabilities = composition.get(
        "capabilities", {}
    ).get("counts", {})

    wicketkeeper_batters = capabilities.get(
        "wicketkeeper_batters", 0
    )

    effective_roles = dict(roles)

    # Recognise wicketkeeper-batters as batting options.
    effective_roles["Batter"] = (
        roles.get("Batter", 0)
        + wicketkeeper_batters
    )

    return calculate_category_score(
        counts=effective_roles,
        reference_ranges=ROLE_BALANCE_RANGES,
        weight=SCORING_WEIGHTS[
            "primary_role_distribution"
        ],
    )


# ============================================================
# 2. SPECIALIST COMPOSITION — 20 POINTS
# ============================================================

def calculate_specialist_composition_score(
    composition: dict,
) -> float:
    """
    Evaluates specialist composition.

    Specialist batters, specialist bowlers and
    all-rounders are evaluated separately.

    Wicketkeeper-batters are recognised in functional
    capability scoring rather than being classified
    as specialist batters.
    """

    capabilities = composition.get(
        "capabilities", {}
    ).get("counts", {})

    specialist_counts = {
        "specialist_batters": capabilities.get(
            "specialist_batters", 0
        ),

        "specialist_bowlers": capabilities.get(
            "specialist_bowlers", 0
        ),

        "all_rounders": capabilities.get(
            "all_rounders", 0
        ),
    }

    return calculate_category_score(
        counts=specialist_counts,
        reference_ranges=SPECIALIST_BALANCE_RANGES,
        weight=SCORING_WEIGHTS[
            "specialist_composition"
        ],
    )


# ============================================================
# 3. FUNCTIONAL CAPABILITY DEPTH — 25 POINTS
# ============================================================

def calculate_capability_score(
    composition: dict,
) -> float:
    """
    Evaluates the functional capabilities of the squad.

    Wicketkeeper-batters contribute to:
        - Batting
        - Wicketkeeping

    All-rounders contribute to:
        - Batting
        - Bowling

    Specialist players contribute to their respective
    departments.

    This rewards functional versatility and depth.
    It does not measure player performance.
    """

    capabilities = composition.get(
        "capabilities", {}
    ).get("counts", {})

    functional_counts = {
        "batting_depth": capabilities.get(
            "batting_depth", 0
        ),

        "wicketkeeping_depth": capabilities.get(
            "wicketkeeping_depth", 0
        ),

        "bowling_depth": capabilities.get(
            "bowling_depth", 0
        ),
    }

    return calculate_category_score(
        counts=functional_counts,
        reference_ranges=CAPABILITY_BALANCE_RANGES,
        weight=SCORING_WEIGHTS[
            "capability_balance"
        ],
    )


# ============================================================
# 4. SQUAD COMPLETION — 15 POINTS
# ============================================================

def calculate_squad_completion_score(
    composition: dict,
) -> float:
    """
    Evaluates squad completion.

    Maximum: 15 points.
    """

    total_players = composition["total_players"]

    if total_players > MAX_SQUAD_SIZE:
        return 0.0

    completion_ratio = min(
        total_players / MAX_SQUAD_SIZE,
        1.0,
    )

    return (
        completion_ratio
        * SCORING_WEIGHTS["squad_completion"]
    )


# ============================================================
# 5. OVERSEAS COMPOSITION — 15 POINTS
# ============================================================

def calculate_nationality_balance_score(
    composition: dict,
) -> float:
    """
    Evaluates overseas-player representation.

    Small deviations from the ideal overseas percentage
    receive relatively mild penalties.

    The maximum overseas-player limit is enforced.
    """

    total_players = composition["total_players"]

    overseas_players = composition["overseas_players"]

    if total_players == 0:
        return 0.0

    if overseas_players > MAX_OVERSEAS_PLAYERS:
        return 0.0

    overseas_share = (
        overseas_players / total_players
    )

    ideal = OVERSEAS_IDEAL_SHARE

    if (
        OVERSEAS_MIN_SHARE
        <= overseas_share
        <= OVERSEAS_MAX_SHARE
    ):

        distance = abs(
            overseas_share - ideal
        )

        maximum_distance = max(
            ideal - OVERSEAS_MIN_SHARE,
            OVERSEAS_MAX_SHARE - ideal,
        )

        score_ratio = (
            1.0
            - 0.10 * distance / maximum_distance
        )

    elif overseas_share < OVERSEAS_MIN_SHARE:

        shortage = (
            OVERSEAS_MIN_SHARE - overseas_share
        )

        score_ratio = max(
            0.0,
            1.0 - (
                0.50 * shortage / OVERSEAS_MIN_SHARE
            ),
        )

    else:

        excess = (
            overseas_share - OVERSEAS_MAX_SHARE
        )

        score_ratio = max(
            0.0,
            1.0 - (
                0.50 * excess
                / (1.0 - OVERSEAS_MAX_SHARE)
            ),
        )

    return (
        score_ratio
        * SCORING_WEIGHTS["overseas_balance"]
    )


# ============================================================
# COMPLETE BALANCE BREAKDOWN
# ============================================================

def calculate_balance_breakdown(
    composition: dict,
) -> dict:
    """
    Calculates the complete structural squad score.

    Maximum: 100 points.
    """

    breakdown = {

        "primary_role_distribution": round(
            calculate_primary_role_score(composition),
            2,
        ),

        "specialist_composition": round(
            calculate_specialist_composition_score(
                composition
            ),
            2,
        ),

        "capability_balance": round(
            calculate_capability_score(composition),
            2,
        ),

        "squad_completion": round(
            calculate_squad_completion_score(
                composition
            ),
            2,
        ),

        "overseas_balance": round(
            calculate_nationality_balance_score(
                composition
            ),
            2,
        ),

    }

    total = sum(
        breakdown.values()
    )

    breakdown["total_score"] = round(
        total,
        2,
    )

    breakdown["score_out_of_10"] = round(
        total / 10,
        2,
    )

    return breakdown


def calculate_balance_score(
    composition: dict,
) -> float:

    return calculate_balance_breakdown(
        composition
    )["score_out_of_10"]


def get_balance_rating(
    score: float,
) -> str:

    if score >= 9.0:
        return "Excellent"

    if score >= 8.0:
        return "Very Good"

    if score >= 7.0:
        return "Good"

    if score >= 6.0:
        return "Moderate"

    return "Needs Improvement"
# ============================================================
# ROLE ANALYSIS
# ============================================================

def analyze_role_depth(composition: dict) -> dict:

    roles = composition["roles"]

    strengths = []
    weaknesses = []
    departments = {}

    for role, target in ROLE_TARGETS.items():

        count = roles.get(role, 0)

        shortage = max(0, target - count)

        excess = max(0, count - target)

        coverage = min(count / target, 1.0) * 100

        if count >= target:

            status = "Adequate"

            strengths.append(
                f"{role} department has {count} players against a reference target of {target}."
            )

        elif count > 0:

            status = "Below Target"

            weaknesses.append(
                f"{role} department has {count} players and is short by {shortage} against the reference target."
            )

        else:

            status = "Missing"

            weaknesses.append(
                f"No players are currently listed in the {role} department."
            )

        departments[role] = {
            "count": count,
            "target": target,
            "shortage": shortage,
            "excess": excess,
            "coverage": round(coverage, 1),
            "status": status,
        }

    return {
        "strengths": strengths,
        "weaknesses": weaknesses,
        "departments": departments,
    }


def get_department_ratings(composition: dict) -> list[dict]:

    analysis = analyze_role_depth(composition)

    ratings = []

    for role in ROLE_ORDER:

        department = analysis["departments"][role]

        ratings.append({
            "department": role,
            "players": department["count"],
            "target": department["target"],
            "score": department["coverage"],
            "status": department["status"],
        })

    return ratings


# ============================================================
# PLAYER-WISE ANALYSIS
# ============================================================

def get_player_summary(players: list[dict]) -> dict:

    return {
        "total_players": len(players),

        "indian_players": sum(
            1 for player in players
            if not player["is_overseas"]
        ),

        "overseas_players": sum(
            1 for player in players
            if player["is_overseas"]
        ),

        "roles": dict(
            Counter(player["role"] for player in players)
        ),

        "capabilities": calculate_capability_composition(
            players
        ),
    }


def get_players_by_role(players: list[dict]) -> dict:

    return {
        role: [
            player
            for player in players
            if player["role"] == role
        ]
        for role in ROLE_ORDER
    }


# ============================================================
# AUCTION IMPACT
# ============================================================

def analyze_acquisition_impact(
    before_composition: dict,
    after_composition: dict,
    purchases: list[dict],
) -> list[dict]:

    before_roles = before_composition["roles"]
    after_roles = after_composition["roles"]

    impact = []

    for player in purchases:

        role = player["role"]

        before_count = before_roles.get(role, 0)
        after_count = after_roles.get(role, 0)

        target = ROLE_TARGETS.get(role)

        if target is None:

            addressed_gap = False
            contribution = "Unclassified role"

        elif before_count < target:

            addressed_gap = True
            contribution = "Addresses an existing role shortage"

        elif after_count > target:

            addressed_gap = False
            contribution = "Adds depth beyond the reference target"

        else:

            addressed_gap = False
            contribution = "Adds depth to the department"

        capabilities = get_player_capabilities(player)

        added_capabilities = [
            capability
            for capability, available in {
                "Batting": capabilities["batting"],
                "Wicketkeeping": capabilities["wicketkeeping"],
                "Bowling": capabilities["bowling"],
            }.items()
            if available
        ]

        impact.append({

            "player_name": player["player_name"],

            "role": role,

            "role_detail": player.get("role_detail", role),

            "country": player["country"],

            "is_overseas": player["is_overseas"],

            "price": player["price"],

            "previous_team": player["previous_team"],

            "contribution": contribution,

            "addresses_gap": addressed_gap,

            "before_role_count": before_count,

            "after_role_count": after_count,

            "capabilities_added": added_capabilities,

        })

    return impact


def get_role_changes(
    before_composition: dict,
    after_composition: dict,
) -> list[dict]:

    changes = []

    for role in ROLE_ORDER:

        before_count = before_composition["roles"].get(role, 0)

        after_count = after_composition["roles"].get(role, 0)

        changes.append({

            "role": role,

            "before": before_count,

            "after": after_count,

            "change": after_count - before_count,

            "target": ROLE_TARGETS[role],

            "before_shortage": max(
                0,
                ROLE_TARGETS[role] - before_count,
            ),

            "after_shortage": max(
                0,
                ROLE_TARGETS[role] - after_count,
            ),

        })

    return changes


def get_capability_changes(
    before_composition: dict,
    after_composition: dict,
) -> list[dict]:

    before = before_composition["capabilities"]["counts"]

    after = after_composition["capabilities"]["counts"]

    capability_labels = {
        "batting_depth": "Batting Depth",
        "wicketkeeping_depth": "Wicketkeeping Depth",
        "bowling_depth": "Bowling Depth",
        "specialist_batters": "Specialist Batters",
        "wicketkeeper_batters": "Wicketkeeper-Batters",
        "all_rounders": "All-Rounders",
        "specialist_bowlers": "Specialist Bowlers",
    }

    changes = []

    for key, label in capability_labels.items():

        before_count = before.get(key, 0)

        after_count = after.get(key, 0)

        changes.append({

            "capability": key,

            "label": label,

            "before": before_count,

            "after": after_count,

            "change": after_count - before_count,

        })

    return changes


# ============================================================
# SWOT GENERATION
# ============================================================

def generate_swot(
    before_composition: dict,
    after_composition: dict,
    before_score: float,
    after_score: float,
    purchases: list[dict],
) -> dict:

    before_analysis = analyze_role_depth(before_composition)

    after_analysis = analyze_role_depth(after_composition)

    strengths = []
    weaknesses = []
    opportunities = []
    threats = []

    # STRENGTHS

    for role, department in after_analysis["departments"].items():

        if department["status"] == "Adequate":

            strengths.append(
                f"{role} department meets the reference squad target with {department['count']} players."
            )

    if after_composition["indian_players"] > 0:

        strengths.append(
            f"The squad contains {after_composition['indian_players']} Indian players."
        )

    if after_score > before_score:

        strengths.append(
            f"Structural balance improved by {round(after_score - before_score, 1)} points after the auction."
        )

    capabilities = after_composition["capabilities"]

    counts = capabilities["counts"]

    batting_count = counts["batting_depth"]

    wicketkeeping_count = counts["wicketkeeping_depth"]

    bowling_count = counts["bowling_depth"]

    if batting_count > 0:

        strengths.append(
            f"The squad has {batting_count} players classified with batting capability, including wicketkeeper-batters and all-rounders."
        )

    if wicketkeeping_count > 0:

        strengths.append(
            f"The squad has {wicketkeeping_count} wicketkeeping options."
        )

    if bowling_count > 0:

        strengths.append(
            f"The squad has {bowling_count} players classified with bowling capability, including all-rounders."
        )

    # WEAKNESSES

    weaknesses.extend(after_analysis["weaknesses"])

    if after_composition["remaining_squad_slots"] > 0:

        weaknesses.append(
            f"The squad has {after_composition['remaining_squad_slots']} unfilled squad positions."
        )

    if after_composition["overseas_limit_exceeded"]:

        weaknesses.append(
            "The overseas-player count exceeds the configured squad limit."
        )

    if after_composition["total_players"] > MAX_SQUAD_SIZE:

        weaknesses.append(
            "The squad exceeds the configured maximum squad size."
        )

    # OPPORTUNITIES

    for role, department in after_analysis["departments"].items():

        if department["shortage"] > 0:

            opportunities.append(
                f"Future squad planning can prioritize {role}, where the current squad is short by {department['shortage']} against the reference target."
            )

    if after_composition["remaining_squad_slots"] > 0:

        opportunities.append(
            "Remaining squad positions can be used to address the identified role shortages."
        )

    addressed_gaps = [
        purchase
        for purchase in purchases
        if purchase["addresses_gap"]
    ]

    if addressed_gaps:

        opportunities.append(
            f"{len(addressed_gaps)} auction purchase(s) addressed a department that was below its reference target before the auction."
        )

    # THREATS

    if after_score < 6:

        threats.append(
            "The squad has significant structural gaps against the configured role targets."
        )

    if after_composition["overseas_players"] >= MAX_OVERSEAS_PLAYERS:

        threats.append(
            "The configured overseas-player limit has been reached."
        )

    if after_composition["remaining_squad_slots"] == 0:

        threats.append(
            "The squad has no remaining positions under the configured squad-size limit."
        )

    if not threats:

        threats.append(
            "Player availability, form, fitness and match-specific suitability are not evaluated by the current dataset."
        )

    if not strengths:

        strengths.append(
            "No department currently meets the configured reference target."
        )

    if not weaknesses:

        weaknesses.append(
            "No role-count shortage was identified against the configured targets."
        )

    if not opportunities:

        opportunities.append(
            "No additional structural opportunity was identified from the available squad data."
        )

    return {

        "strengths": strengths,

        "weaknesses": weaknesses,

        "opportunities": opportunities,

        "threats": threats,

    }


# ============================================================
# TEAM REPORT
# ============================================================

def calculate_team_swot(
    team: str,
    all_before_players: list[dict],
    all_purchases: list[dict],
) -> dict:

    before_players = unique_players([
        player
        for player in all_before_players
        if player["team"] == team
    ])

    purchases = unique_players([
        player
        for player in all_purchases
        if player["team"] == team
    ])

    after_players = unique_players(
        before_players + purchases
    )

    before_composition = calculate_squad_composition(
        before_players
    )

    after_composition = calculate_squad_composition(
        after_players
    )

    before_score_breakdown = calculate_balance_breakdown(
        before_composition
    )

    after_score_breakdown = calculate_balance_breakdown(
        after_composition
    )

    before_score = before_score_breakdown["score_out_of_10"]

    after_score = after_score_breakdown["score_out_of_10"]

    before_analysis = analyze_role_depth(
        before_composition
    )

    after_analysis = analyze_role_depth(
        after_composition
    )

    role_changes = get_role_changes(
        before_composition,
        after_composition,
    )

    capability_changes = get_capability_changes(
        before_composition,
        after_composition,
    )

    acquisition_impact = analyze_acquisition_impact(
        before_composition,
        after_composition,
        purchases,
    )

    swot = generate_swot(
        before_composition,
        after_composition,
        before_score,
        after_score,
        acquisition_impact,
    )

    department_ratings = get_department_ratings(
        after_composition
    )

    before_department_ratings = get_department_ratings(
        before_composition
    )

    strongest_department = max(
        department_ratings,
        key=lambda item: item["score"],
    )

    weakest_department = min(
        department_ratings,
        key=lambda item: item["score"],
    )

    improved_departments = [
        item["role"]
        for item in role_changes
        if item["change"] > 0
    ]

    remaining_gaps = [
        item
        for item in role_changes
        if item["after_shortage"] > 0
    ]

    addressed_gaps = [
        item
        for item in acquisition_impact
        if item["addresses_gap"]
    ]

    report = {

        "executive_summary": {

            "team": team,

            "before_balance_score": before_score,

            "after_balance_score": after_score,

            "balance_improvement": round(
                after_score - before_score,
                1,
            ),

            "before_rating": get_balance_rating(before_score),

            "after_rating": get_balance_rating(after_score),

            "total_purchases": len(purchases),

            "strongest_department": strongest_department["department"],

            "weakest_department": weakest_department["department"],

            "departments_improved": improved_departments,

            "remaining_role_gaps": len(remaining_gaps),

        },

        "before_auction_assessment": {

            "players": before_players,

            "player_summary": get_player_summary(before_players),

            "players_by_role": get_players_by_role(before_players),

            "department_ratings": before_department_ratings,

            "strengths": before_analysis["strengths"],

            "weaknesses": before_analysis["weaknesses"],

        },

        "auction_assessment": {

            "total_purchases": len(purchases),

            "players": purchases,

            "acquisition_impact": acquisition_impact,

            "gaps_addressed": addressed_gaps,

        },

        "after_auction_assessment": {

            "players": after_players,

            "player_summary": get_player_summary(after_players),

            "players_by_role": get_players_by_role(after_players),

            "department_ratings": department_ratings,

            "strengths": after_analysis["strengths"],

            "weaknesses": after_analysis["weaknesses"],

            "remaining_gaps": remaining_gaps,

        },

        "role_changes": role_changes,

        "capability_changes": capability_changes,

        "visualizations": {

            "role_comparison": [

                {
                    "role": item["role"],
                    "before": item["before"],
                    "after": item["after"],
                    "target": item["target"],
                }

                for item in role_changes

            ],

            "capability_comparison": capability_changes,

            "department_comparison": [

                {
                    "department": role,

                    "before": next(
                        item["score"]
                        for item in before_department_ratings
                        if item["department"] == role
                    ),

                    "after": next(
                        item["score"]
                        for item in department_ratings
                        if item["department"] == role
                    ),

                }

                for role in ROLE_ORDER

            ],

            "nationality_comparison": {

                "before": {
                    "indian": before_composition["indian_players"],
                    "overseas": before_composition["overseas_players"],
                },

                "after": {
                    "indian": after_composition["indian_players"],
                    "overseas": after_composition["overseas_players"],
                },

            },

            "balance_comparison": {
                "before": before_score,
                "after": after_score,
            },

        },

    }

    return {

        "team": team,

        "before_auction": {

            "composition": before_composition,

            "balance_score": before_score,

            "balance_rating": get_balance_rating(before_score),

            "players": before_players,

        },

        "after_auction": {

            "composition": after_composition,

            "balance_score": after_score,

            "balance_rating": get_balance_rating(after_score),

            "players": after_players,

        },

        "scoring_breakdown": {

            "before": before_score_breakdown,

            "after": after_score_breakdown,

        },

        "auction_purchases": purchases,

        "balance_improvement": round(
            after_score - before_score,
            1,
        ),

        "swot": swot,

        "acquisitions": [

            {
                "player_name": player["player_name"],

                "role": player["role"],

                "role_detail": player.get("role_detail", player["role"]),

                "overseas": player["is_overseas"],

                "capabilities": [

                    capability

                    for capability, available in {

                        "Batting": get_player_capabilities(player)["batting"],

                        "Wicketkeeping": get_player_capabilities(player)["wicketkeeping"],

                        "Bowling": get_player_capabilities(player)["bowling"],

                    }.items()

                    if available

                ],

            }

            for player in purchases

        ],

        "report": report,

    }


# ============================================================
# MAIN SWOT ANALYSIS
# ============================================================

def calculate_swot_analysis() -> dict:

    datasets = get_all_datasets()

    before_players, auction_purchases = get_player_records(
        datasets
    )

    teams = []

    for team in TEAM_NAMES:

        team_analysis = calculate_team_swot(
            team=team,
            all_before_players=before_players,
            all_purchases=auction_purchases,
        )

        teams.append(team_analysis)

    # TEAM RANKINGS

    rankings = []

    for team_data in teams:

        composition = team_data["after_auction"]["composition"]

        rankings.append({

            "team": team_data["team"],

            "balance_score": team_data["after_auction"]["balance_score"],

            "balance_rating": team_data["after_auction"]["balance_rating"],

            "balance_improvement": team_data["balance_improvement"],

            "total_players": composition["total_players"],

            "indian_players": composition["indian_players"],

            "overseas_players": composition["overseas_players"],

            "batting_depth": composition["capabilities"]["counts"]["batting_depth"],

            "wicketkeeping_depth": composition["capabilities"]["counts"]["wicketkeeping_depth"],

            "bowling_depth": composition["capabilities"]["counts"]["bowling_depth"],

        })

    rankings.sort(
        key=lambda item: (
            item["balance_score"],
            item["balance_improvement"],
            item["total_players"],
        ),
        reverse=True,
    )

    for index, ranking in enumerate(rankings, start=1):

        ranking["rank"] = index

    # BIGGEST IMPROVEMENTS

    biggest_improvements = sorted(
        rankings,
        key=lambda item: item["balance_improvement"],
        reverse=True,
    )[:5]

    # OVERVIEW

    total_before = sum(
        team["before_auction"]["composition"]["total_players"]
        for team in teams
    )

    total_after = sum(
        team["after_auction"]["composition"]["total_players"]
        for team in teams
    )

    total_purchases = sum(
        len(team["auction_purchases"])
        for team in teams
    )

    average_before_score = round(
        sum(
            team["before_auction"]["balance_score"]
            for team in teams
        ) / len(teams),
        1,
    )

    average_after_score = round(
        sum(
            team["after_auction"]["balance_score"]
            for team in teams
        ) / len(teams),
        1,
    )

    overview = {

        "total_teams": len(teams),

        "total_players_before_auction": total_before,

        "total_auction_purchases": total_purchases,

        "total_players_after_auction": total_after,

        "average_balance_before": average_before_score,

        "average_balance_after": average_after_score,

        "average_balance_improvement": round(
            average_after_score - average_before_score,
            1,
        ),

        "best_balanced_team": rankings[0]["team"] if rankings else None,

        "most_improved_team": (
            biggest_improvements[0]["team"]
            if biggest_improvements
            else None
        ),

    }

    # METHODOLOGY

    methodology = {

        "before_auction": (
            "Retained players and incoming traded players are included in the pre-auction squad."
        ),

        "after_auction": (
            "Pre-auction players plus players marked Sold/Purchased in the auction dataset."
        ),

        "excluded_players": (
            "Released players and unsold auction players are excluded from the final squad."
        ),

        "max_squad_size": MAX_SQUAD_SIZE,

        "max_overseas_players": MAX_OVERSEAS_PLAYERS,

        "role_targets": ROLE_TARGETS,

        "dual_role_analysis": (
            "Primary role composition is kept separate from capability counts. "
            "Wicketkeeper-batters contribute to batting and wicketkeeping depth. "
            "All-rounders contribute to batting and bowling depth."
        ),

        "capability_limitations": (
            "Capability counts represent role-based classifications, not verified "
            "batting or bowling performance. They do not establish batting position, "
            "bowling phase suitability or actual match effectiveness."
        ),

        "rating_note": (
            "Scores represent structural squad balance across primary roles, "
            "specialist composition, functional capability depth, squad "
            "completion and overseas composition. They do not predict "
            "actual IPL match performance."
        ),

        "overseas_reference": (
            "An overseas representation band of 15% to 32% is used as an "
            "analytical reference. It is not an official team-selection requirement."
        ),

        "data_limitations": (
            "The current dataset does not contain comprehensive historical batting, "
            "bowling or fielding statistics. Therefore, the analysis cannot reliably "
            "measure player quality, batting positions, powerplay ability, death "
            "bowling ability or match-winning performance."
        ),

                "scoring_weights": SCORING_WEIGHTS,

        "capability_targets": CAPABILITY_TARGETS,

        "specialist_targets": SPECIALIST_BALANCE_RANGES,

        "role_balance_ranges": ROLE_BALANCE_RANGES,

        "capability_balance_ranges": CAPABILITY_BALANCE_RANGES,

        "scoring_model": (
            "Structural Squad Balance Model evaluates five dimensions: "
            "primary role distribution (30%), specialist composition (25%), "
            "functional capability depth (20%), squad completion (15%) "
            "and overseas composition (10%). "
            "Shortages and excessive concentration reduce scores. "
            "Counts within reference ranges receive scores based on "
            "their proximity to the reference midpoint."
        ),

        "scoring_limitations": (
            "Reference ranges are analytical benchmarks, not official IPL "
            "requirements. Primary role distribution, specialist composition "
            "and functional capability depth describe related but different "
            "aspects of squad structure. The model does not measure individual "
            "player quality, form, fitness, batting positions, bowling-phase "
            "suitability or match-winning ability."
        ),
    }

    return {

        "season": 2027,

        "methodology": methodology,

        "overview": overview,

        "rankings": rankings,

        "biggest_improvements": biggest_improvements,

        "teams": teams,

    }