const myId = 76561198134545174;

let sstandard = {};
let mstandard = {};
let sblitz = {};
let mblitz = {};
let sdread = {};
let mdread = {};

let stats = {};
let allCards = [];

async function loadPersonal() {
	stats = {};
	const loFilesRes = await fetch('./list.php', {
		method: 'GET'
	});
	const filesText = await loFilesRes.text();
	const loFiles = JSON.parse(filesText.substring(0, filesText.length-1));
	for (let i = 0; i < loFiles.length; i++) {
		const file = await fetch(loFiles[i], {
			method: 'GET'
		});
		const json = await file.json();
		for (const player of json.players) {
			for (const card of player.deck) {
				const cardId = card.id;
				stats = addCardScore(stats, cardId, json.win);
				let foundSelf = false;
				let foundCards = [];
				for (const card2 of player.deck) {
					const card2Id = card2.id;
					if (cardId === card2Id && !foundSelf) {
						foundSelf = true;
						continue;
					}
					else if (!foundCards.includes(card2Id)) {
						stats[cardId].partners = addCardScore(stats[cardId].partners, card2Id, json.win);
						foundCards.push(card2Id);
					}
				}
			}
		}
	}
	stats = sortCards(stats);
	for (const [key, value] of Object.entries(stats)) {
		value.partners = sortCards(value.partners);
	}
	let saveData = JSON.stringify({id: "stats", state: JSON.stringify(stats, undefined, 4)}, undefined, 4);
	await fetch('./cache/save.php', {
		method: 'POST',
		body: saveData
	});
	loadTable();
}

async function loadCache() {
	const allCardsRes = await fetch('https://spire-codex.com/api/cards?lang=eng', {
		method: 'GET'
	});
	allCards = await allCardsRes.json();
	let saveData = JSON.stringify({id: "stats"});
	const response = await fetch('./cache/get.php', {
		method: 'POST',
		body: saveData
	});
	try {
		stats = await response.json();
		loadTable();
	}
	catch (error) {
		loadPersonal();
	}
}

async function loadAll() {
	const allCardsRes = await fetch('https://spire-codex.com/api/cards?lang=eng', {
		method: 'GET'
	});
	allCards = await allCardsRes.json();
	let response = await fetch('./static/allStats.json', {
		method: 'GET'
	});
	stats = await response.json();
	loadTable();
}

function sortCards(statsObj) {
	return Object.fromEntries(
		Object.entries(statsObj).sort(([,a], [,b]) => {
			const diff = b.percent - a.percent;
			if (diff === 0) {
				return b.total - a.total
			}
			return diff;
		})
	);
}

function addCardScore(addTo, cardId, didWin) {
	if (!addTo[cardId]) {
		addTo[cardId] = {
			total: 0,
			win: 0,
			percent: 0,
			partners: {}
		};
	}
	addTo[cardId].total += 1;
	if (didWin) {
		addTo[cardId].win += 1;
	}
	addTo[cardId].percent = Math.round(100 * addTo[cardId].win / addTo[cardId].total);
	return addTo;
}

function toCardName(cardId) {
	const internal = cardId.substring(5);
	for (const card of allCards) {
		if (internal === card.id) {
			if (card.name === "Strike" || card.name === "Defend") {
				return card.name + " (" + getCardColor(cardId) + ")";
			}
			return card.name;
		}
	}
}

function loadTable() {
	console.log("table reloaded");
	let htmlString = `
		<thead>
			<tr>
				<th class="twohundred">Card</th>
				<th>Win</th>
				<th>Total</th>
				<th>Rate</th>
				<th class="twohundred">Partner 1</th>
				<th>P1W</th>
				<th>P1T</th>
				<th>P1R</th>
				<th class="twohundred">Partner 2</th>
				<th>P2W</th>
				<th>P2T</th>
				<th>P2R</th>
				<th class="twohundred">Partner 3</th>
				<th>P3W</th>
				<th>P3T</th>
				<th>P3R</th>
				<th class="twohundred">Partner 4</th>
				<th>P4W</th>
				<th>P4T</th>
				<th>P4R</th>
				<th class="twohundred">Partner 5</th>
				<th>P5W</th>
				<th>P5T</th>
				<th>P5R</th>
			</tr>
		</thead>
	`;
	for (const [key, value] of Object.entries(stats)) {
		if (isFilterdIn(key)) {
			htmlString += `
				<tr>
					<td>` + toCardName(key) + `</td>
					<td>` + value.win + `</td>
					<td>` + value.total + `</td>
					<td>` + value.percent + `</td>
				`;
			let count = 0;
			const color1 = getCardColor(key);
			for (const [key2, value2] of Object.entries(value.partners)) {
				const color2 = getCardColor(key2);
				if (sameColor(color1, color2) && !allwaysFilteredOut(key2)) {
					htmlString += `
						<td>` + toCardName(key2) + `</td>
						<td>` + value2.win + `</td>
						<td>` + value2.total + `</td>
						<td>` + value2.percent + `</td>
					`;

					count += 1;
					if (count > 4) {
						break;
					}
				}
				
			}
			htmlString += `
				</tr>
			`;
		}
	}
	statsTable.innerHTML = htmlString;
}

function sameColor(color1, color2) {
	if (color2 === "colorless" || color2 === "event" || color2 === "curse" || color2 === "quest") {
		return false;
	}
	if (color1 === "colorless" || color1 === "event" || color1 === "curse" || color1 === "quest") {
		return true;
	}
	return color1 == color2;
}

function allwaysFilteredOut(key) {
	if (!toCardName(key)) {
		return true;
	}
	return getCardColor(key) === "status" || getCardColor(key) === "token";
}

function isFilterdIn(key) {
	if (allwaysFilteredOut(key)) {
		return false;
	}
	if (searchbar.value === '' || key.toLowerCase().includes(searchbar.value.toLowerCase())) {
		if (matchesFilter("color", getCardColor(key))) {
			return matchesFilter("rarity", getCardRarity(key));
		}
	}
	return false;
}

function matchesFilter(colorOrRarity, value) {
	let enabled = false;
	for (const btn of document.getElementsByClassName(colorOrRarity)) {
		if (btn.getAttribute("aria-pressed") === "true") {
			enabled = true;
			if (value === btn.id) {
				return true;
			}
		}
	}
	return !enabled;
}

function getCardColor(cardId) {
	for (const card of allCards) {
		if (cardId.substring(5) === card.id) {
			return card.color;
		}
	}
}

function getCardRarity(cardId) {
	for (const card of allCards) {
		if (cardId.substring(5) === card.id) {
			return card.rarity;
		}
	}
}

async function loadCharacters() {
	const loFilesRes = await fetch('./list.php', {
		method: 'GET'
	});
	const filesText = await loFilesRes.text();
	const loFiles = JSON.parse(filesText.substring(0, filesText.length-1));
	for (let i = 0; i < loFiles.length; i++) {
		const file = await fetch(loFiles[i], {
			method: 'GET'
		});
		const json = await file.json();
		for (const player of json.players) {
			if (json.game_mode === "blitz") {
				if (player.id === myId) {
					addX(mblitz, player.character, 1);
				}
				if (player.id === 1) {
					addX(sblitz, player.character, 1);
				}
			}
			else if (json.game_mode === "dread") {
				if (player.id === myId) {
					addX(mdread, player.character, 1);
				}
				if (player.id === 1) {
					addX(sdread, player.character, 1);
				}
			}
			else if (json.game_mode === "standard") {
				if (player.id === myId) {
					addX(mstandard, player.character, 1);
				}
				if (player.id === 1) {
					addX(sstandard, player.character, 1);
				}
			}
		}
	}
	addX(mblitz, "CHARACTER.FOOL", -3);
	addX(mstandard, "CHARACTER.FOOL", 20);
	addX(sstandard, "CHARACTER.FOOL", 5);

	const modes = [mblitz, sblitz, mdread, sdread, mstandard, sstandard];
	const characters = ["CHARACTER.DEFECT", "CHARACTER.FOOL", "CHARACTER.IRONCLAD", "CHARACTER.NECROBINDER", "CHARACTER.REGENT", "CHARACTER.SILENT"]
	for (let mode of modes) {
		for (const character of characters) {
			addX(mode, character, 0);
		}
	}
}

function addX(obj, value, x) {
	value = value.substring(10);
	if (!obj[value]) {
		obj[value] = 0;
	}
	obj[value] += x;
}

function pickachar(singleOrMulti) {
	let count = Number.MAX_SAFE_INTEGER;
	let min = [];
	for (const [key, value] of Object.entries(singleOrMulti)) {
		if (value < count) {
			count = value;
			min = [key];
		}
		else if (value === count) {
			min.push(key);
		}
	}
	return min[Math.floor(Math.random() * min.length)];
}

function toggleButton(button) {
	const isPressed = button.getAttribute("aria-pressed") === "true";
	button.setAttribute("aria-pressed", !isPressed);
	loadTable();
}