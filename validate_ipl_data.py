from pathlib import Path
import pandas as pd

DATA_DIR = Path(__file__).parent / "dataset" / "ipl_2027"
teams = pd.read_csv(DATA_DIR / "teams.csv")

assert len(teams) == 10, "Expected exactly 10 IPL teams."
assert teams["players_retained"].sum() == 184, "Retained-player total should be 184."
assert teams["overseas_retained"].sum() == 55, "Overseas retained-player total should be 55."
assert round(teams["total_money_spent_cr"].sum(), 2) == 1002.05
assert round(teams["remaining_purse_cr"].sum(), 2) == 297.95
assert teams["available_slots"].sum() == 66
assert teams["overseas_slots"].sum() == 25

print("IPL 2027 team-level data validation passed.")
print(f"Teams: {len(teams)}")
print(f"Retained players: {teams['players_retained'].sum()}")
print(f"Remaining purse: ₹{teams['remaining_purse_cr'].sum():.2f} crore")
