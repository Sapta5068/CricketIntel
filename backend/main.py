from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.routers import teams, players, analytics, auction_results
from app.routers.auction_rooms import router as auction_rooms_router
from app.services.data_loader import DATASET_DIR


# ==================================================
# FASTAPI APPLICATION
# ==================================================

app = FastAPI(
    title="CricketIntel API",
    description="IPL 2027 Auction Intelligence Platform",
    version="1.0.0",
)


# ==================================================
# CORS CONFIGURATION
# ==================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "https://cricket-intel-sigma.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# REGISTER API ROUTERS
# ==================================================

app.include_router(teams.router)
app.include_router(players.router)
app.include_router(analytics.router)
app.include_router(auction_results.router)
app.include_router(auction_rooms_router)


# ==================================================
# PROJECT PATHS
# ==================================================

RETAINED_PROFILES_CSV = (
    DATASET_DIR / "IPL_2027_Retained_Players.csv"
)

AUCTION_PROFILES_CSV = (
    DATASET_DIR / "ipl_2027_auction_295_player_scouting_profiles.csv"
)

AUCTION_RESULTS_CSV = (
    DATASET_DIR / "ipl_2027_auctioned_players_status.csv"
)


# ==================================================
# ROOT ENDPOINT
# ==================================================

@app.get("/")
def root():
    return {
        "project": "CricketIntel",
        "league": "IPL",
        "season": 2027,
        "status": "Running",
    }


# ==================================================
# HEALTH CHECK
# ==================================================

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "backend": "FastAPI",
        "data_source": "CSV",
        "season": 2027,
    }


# ==================================================
# RETAINED PLAYERS SCOUTING CSV
# ==================================================

@app.get("/api/players/retained-profiles-csv")
def get_retained_profiles_csv():

    if not RETAINED_PROFILES_CSV.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Retained players CSV not found: {RETAINED_PROFILES_CSV}",
        )

    return FileResponse(
        path=RETAINED_PROFILES_CSV,
        media_type="text/csv",
        filename=RETAINED_PROFILES_CSV.name,
    )


# ==================================================
# AUCTION POOL PLAYERS SCOUTING CSV
# ==================================================

@app.get("/api/players/auction-profiles-csv")
def get_auction_profiles_csv():

    if not AUCTION_PROFILES_CSV.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Auction pool CSV not found: {AUCTION_PROFILES_CSV}",
        )

    return FileResponse(
        path=AUCTION_PROFILES_CSV,
        media_type="text/csv",
        filename=AUCTION_PROFILES_CSV.name,
    )


# ==================================================
# AUCTION RESULTS CSV
# ==================================================

@app.get("/api/auction-results/csv")
def get_auction_results_csv():

    if not AUCTION_RESULTS_CSV.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Auction results CSV not found: {AUCTION_RESULTS_CSV}",
        )

    return FileResponse(
        path=AUCTION_RESULTS_CSV,
        media_type="text/csv",
        filename=AUCTION_RESULTS_CSV.name,
    )