from app.services.data_loader import get_all_datasets


datasets = get_all_datasets()

print("\n========== IPL 2027 DATA CHECK ==========\n")

print("TOTAL TEAMS:", len(datasets["teams"]))

print("RETAINED PLAYERS:", len(datasets["retained"]))

print("RELEASED PLAYERS:", len(datasets["released"]))


print("\n========== TEAM FINANCIAL DATA ==========\n")

for team, details in datasets["financials"].items():

    print(team, details)


print("\n========== RETAINED PLAYER SAMPLE ==========\n")

print(
    datasets["retained"].head(10).to_string(index=False)
)


print("\n========== RELEASED PLAYER SAMPLE ==========\n")

print(
    datasets["released"].head(10).to_string(index=False)
)