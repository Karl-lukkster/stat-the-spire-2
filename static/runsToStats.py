import json
stats = {}

def addCardScore(addTo, cardId, didWin):
	if cardId not in addTo:
		addTo[cardId] = {
			"total": 0,
			"win": 0,
			"percent": 0,
			"partners": {}
		};
	addTo[cardId]["total"] += 1
	if didWin:
		addTo[cardId]["win"] += 1
	addTo[cardId]["percent"] = round(100 * addTo[cardId]["win"] / addTo[cardId]["total"])
	return addTo

with open("runs.json", "r", encoding="utf-8") as file:
	for line in file:
		run = json.loads(line);
		for player in run["players"]:
			for card in player["deck"]:
				stats = addCardScore(stats, card["id"], run["win"])
				foundSelf = False
				usedCards = []
				for card2 in player["deck"]:
					if card2["id"] == card["id"] and not foundSelf:
						foundSelf = True
						continue
					elif card2["id"] not in usedCards:
						stats[card["id"]]["partners"] = addCardScore(stats[card["id"]]["partners"], card2["id"], run["win"])
						usedCards.append(card2["id"])

stats = dict(sorted(
	stats.items(), 
	key=lambda item: (-item[1]['percent'], -item[1]['total'])
))
for key, value in stats.items():
	value["partners"] = dict(sorted(
		value["partners"].items(), 
		key=lambda item: (-item[1]['percent'], -item[1]['total'])
	))

with open("allStats.json", "w") as json_file:
	json.dump(stats, json_file, indent=4)