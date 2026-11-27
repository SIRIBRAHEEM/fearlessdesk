// Champion data from Riot Data Dragon, the official free CDN.
// https://ddragon.leagueoflegends.com
// If the CDN cannot be reached, a small built-in pool keeps the desk usable.

const FALLBACK_VERSION = "14.24.1";

// Lane hints for well known champions. Data Dragon only ships class tags,
// so lanes for the common pro picks are mapped by hand here.
const LANES = {
  Aatrox: ["Top"], Ahri: ["Mid"], Akali: ["Mid", "Top"], Alistar: ["Support"],
  Ashe: ["ADC"], Azir: ["Mid"], Bard: ["Support"], Blitzcrank: ["Support"],
  Brand: ["Support", "Mid"], Braum: ["Support"], Caitlyn: ["ADC"],
  Camille: ["Top"], Cassiopeia: ["Mid"], Corki: ["Mid", "ADC"],
  Darius: ["Top"], Diana: ["Jungle", "Mid"], Draven: ["ADC"],
  Ekko: ["Mid", "Jungle"], Elise: ["Jungle"], Ezreal: ["ADC"],
  Fiora: ["Top"], Fizz: ["Mid"], Galio: ["Mid", "Support"],
  Gnar: ["Top"], Graves: ["Jungle"], Gwen: ["Top"], Hecarim: ["Jungle"],
  Irelia: ["Top", "Mid"], Ivern: ["Jungle"], Janna: ["Support"],
  JarvanIV: ["Jungle"], Jax: ["Top", "Jungle"], Jayce: ["Top", "Mid"],
  Jhin: ["ADC"], Jinx: ["ADC"], Kaisa: ["ADC"], Kalista: ["ADC"],
  Karma: ["Support", "Mid"], Karthus: ["Jungle"], Kassadin: ["Mid"],
  Katarina: ["Mid"], Kayle: ["Top"], Kayn: ["Jungle"], Kennen: ["Top"],
  Khazix: ["Jungle"], Kindred: ["Jungle"], Kled: ["Top"], KogMaw: ["ADC"],
  KSante: ["Top"], Leblanc: ["Mid"], LeeSin: ["Jungle"], Leona: ["Support"],
  Lillia: ["Jungle"], Lissandra: ["Mid"], Lucian: ["ADC"],
  Lulu: ["Support"], Lux: ["Support", "Mid"], Malphite: ["Top"],
  Malzahar: ["Mid"], Maokai: ["Jungle", "Support"], MissFortune: ["ADC"],
  Mordekaiser: ["Top"], Morgana: ["Support"], Nami: ["Support"],
  Nasus: ["Top"], Nautilus: ["Support"], Neeko: ["Mid", "Support"],
  Nidalee: ["Jungle"], Nilah: ["ADC"], Nocturne: ["Jungle"],
  Nunu: ["Jungle"], Olaf: ["Jungle", "Top"], Orianna: ["Mid"],
  Ornn: ["Top"], Pantheon: ["Support", "Top"], Poppy: ["Jungle", "Top"],
  Pyke: ["Support"], Qiyana: ["Mid"], Quinn: ["Top"], Rakan: ["Support"],
  Rammus: ["Jungle"], Reksai: ["Jungle"], Rell: ["Support"],
  Renata: ["Support"], Renekton: ["Top"], Rengar: ["Jungle"],
  Riven: ["Top"], Rumble: ["Top"], Ryze: ["Mid"], Samira: ["ADC"],
  Sejuani: ["Jungle"], Senna: ["Support", "ADC"], Seraphine: ["Support", "Mid"],
  Sett: ["Top"], Shaco: ["Jungle"], Shen: ["Top"], Shyvana: ["Jungle"],
  Singed: ["Top"], Sion: ["Top"], Sivir: ["ADC"], Skarner: ["Jungle"],
  Sona: ["Support"], Soraka: ["Support"], Swain: ["Mid", "Support"],
  Sylas: ["Mid"], Syndra: ["Mid"], TahmKench: ["Support", "Top"],
  Taliyah: ["Jungle", "Mid"], Talon: ["Mid", "Jungle"], Taric: ["Support"],
  Teemo: ["Top"], Thresh: ["Support"], Tristana: ["ADC"],
  Trundle: ["Jungle"], Tryndamere: ["Top"], TwistedFate: ["Mid"],
  Twitch: ["ADC"], Udyr: ["Jungle"], Urgot: ["Top"], Varus: ["ADC"],
  Vayne: ["ADC", "Top"], Veigar: ["Mid"], Velkoz: ["Support", "Mid"],
  Vi: ["Jungle"], Viego: ["Jungle"], Viktor: ["Mid"], Vladimir: ["Top", "Mid"],
  Volibear: ["Jungle", "Top"], Warwick: ["Jungle"], Wukong: ["Top", "Jungle"],
  Xayah: ["ADC"], Xerath: ["Support", "Mid"], XinZhao: ["Jungle"],
  Yasuo: ["Mid", "Top"], Yone: ["Mid", "Top"], Yorick: ["Top"],
  Yuumi: ["Support"], Zac: ["Jungle"], Zed: ["Mid"], Zeri: ["ADC"],
  Ziggs: ["Mid", "ADC"], Zilean: ["Support"], Zoe: ["Mid"], Zyra: ["Support"],
  Aurora: ["Mid", "Top"], Smolder: ["ADC", "Mid"], Hwei: ["Mid"],
  Briar: ["Jungle"], Naafiri: ["Mid", "Jungle"], Milio: ["Support"],
  Ambessa: ["Top"], Mel: ["Mid"], Yunara: ["ADC"], Zaahen: ["Top", "Jungle"],
};

function damageType(info) {
  if (!info) return "Unknown";
  const diff = (info.attack || 0) - (info.magic || 0);
  if (diff >= 3) return "AD";
  if (diff <= -3) return "AP";
  return "Mixed";
}

function normalize(id, raw) {
  return {
    id,
    name: raw.name,
    title: raw.title || "",
    tags: raw.tags || [],
    lanes: LANES[id] || [],
    damage: damageType(raw.info),
  };
}

const FALLBACK_RAW = {
  Aatrox: { name: "Aatrox", title: "the Darkin Blade", tags: ["Fighter", "Tank"], info: { attack: 8, magic: 3 } },
  Ahri: { name: "Ahri", title: "the Nine-Tailed Fox", tags: ["Mage", "Assassin"], info: { attack: 3, magic: 8 } },
  Ashe: { name: "Ashe", title: "the Frost Archer", tags: ["Marksman", "Support"], info: { attack: 7, magic: 2 } },
  Azir: { name: "Azir", title: "the Emperor of the Sands", tags: ["Mage", "Marksman"], info: { attack: 6, magic: 8 } },
  Caitlyn: { name: "Caitlyn", title: "the Sheriff of Piltover", tags: ["Marksman"], info: { attack: 8, magic: 2 } },
  Camille: { name: "Camille", title: "the Steel Shadow", tags: ["Fighter", "Tank"], info: { attack: 8, magic: 3 } },
  Darius: { name: "Darius", title: "the Hand of Noxus", tags: ["Fighter", "Tank"], info: { attack: 9, magic: 1 } },
  Ezreal: { name: "Ezreal", title: "the Prodigal Explorer", tags: ["Marksman", "Mage"], info: { attack: 7, magic: 6 } },
  Fiora: { name: "Fiora", title: "the Grand Duelist", tags: ["Fighter", "Assassin"], info: { attack: 10, magic: 2 } },
  Galio: { name: "Galio", title: "the Colossus", tags: ["Tank", "Mage"], info: { attack: 1, magic: 6 } },
  Graves: { name: "Graves", title: "the Outlaw", tags: ["Marksman"], info: { attack: 8, magic: 3 } },
  Jax: { name: "Jax", title: "Grandmaster at Arms", tags: ["Fighter", "Assassin"], info: { attack: 7, magic: 7 } },
  Jhin: { name: "Jhin", title: "the Virtuoso", tags: ["Marksman", "Mage"], info: { attack: 10, magic: 6 } },
  Jinx: { name: "Jinx", title: "the Loose Cannon", tags: ["Marksman"], info: { attack: 9, magic: 4 } },
  Kaisa: { name: "Kai'Sa", title: "Daughter of the Void", tags: ["Marksman"], info: { attack: 8, magic: 3 } },
  Karma: { name: "Karma", title: "the Enlightened One", tags: ["Mage", "Support"], info: { attack: 1, magic: 8 } },
  LeeSin: { name: "Lee Sin", title: "the Blind Monk", tags: ["Fighter", "Assassin"], info: { attack: 8, magic: 3 } },
  Leona: { name: "Leona", title: "the Radiant Dawn", tags: ["Tank", "Support"], info: { attack: 4, magic: 3 } },
  Lucian: { name: "Lucian", title: "the Purifier", tags: ["Marksman"], info: { attack: 8, magic: 3 } },
  Lulu: { name: "Lulu", title: "the Fae Sorceress", tags: ["Support", "Mage"], info: { attack: 4, magic: 7 } },
  Nautilus: { name: "Nautilus", title: "the Titan of the Depths", tags: ["Tank", "Support"], info: { attack: 4, magic: 6 } },
  Orianna: { name: "Orianna", title: "the Lady of Clockwork", tags: ["Mage", "Support"], info: { attack: 4, magic: 9 } },
  Renekton: { name: "Renekton", title: "the Butcher of the Sands", tags: ["Fighter", "Tank"], info: { attack: 8, magic: 2 } },
  Rumble: { name: "Rumble", title: "the Mechanized Menace", tags: ["Fighter", "Mage"], info: { attack: 3, magic: 8 } },
  Sejuani: { name: "Sejuani", title: "Fury of the North", tags: ["Tank", "Fighter"], info: { attack: 5, magic: 6 } },
  Sylas: { name: "Sylas", title: "the Unshackled", tags: ["Mage", "Assassin"], info: { attack: 3, magic: 8 } },
  Thresh: { name: "Thresh", title: "the Chain Warden", tags: ["Support", "Fighter"], info: { attack: 5, magic: 6 } },
  Varus: { name: "Varus", title: "the Arrow of Retribution", tags: ["Marksman", "Mage"], info: { attack: 7, magic: 4 } },
  Vi: { name: "Vi", title: "the Piltover Enforcer", tags: ["Fighter", "Assassin"], info: { attack: 8, magic: 3 } },
  Xayah: { name: "Xayah", title: "the Rebel", tags: ["Marksman"], info: { attack: 10, magic: 1 } },
  Yasuo: { name: "Yasuo", title: "the Unforgiven", tags: ["Fighter", "Assassin"], info: { attack: 8, magic: 4 } },
  Yone: { name: "Yone", title: "the Unforgotten", tags: ["Assassin", "Fighter"], info: { attack: 8, magic: 4 } },
  Zeri: { name: "Zeri", title: "the Spark of Zaun", tags: ["Marksman"], info: { attack: 8, magic: 3 } },
  KSante: { name: "K'Sante", title: "the Pride of Nazumah", tags: ["Tank", "Fighter"], info: { attack: 6, magic: 3 } },
  Aurora: { name: "Aurora", title: "the Witch Between Worlds", tags: ["Mage", "Assassin"], info: { attack: 3, magic: 8 } },
  Smolder: { name: "Smolder", title: "the Fiery Fledgling", tags: ["Marksman", "Mage"], info: { attack: 8, magic: 5 } },
};

export function fallbackChampions() {
  return Object.entries(FALLBACK_RAW).map(([id, raw]) => normalize(id, raw));
}

export function iconUrl(version, champId) {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${champId}.png`;
}

export async function fetchChampions() {
  const versionsRes = await fetch("https://ddragon.leagueoflegends.com/api/versions.json");
  if (!versionsRes.ok) throw new Error("versions fetch failed");
  const versions = await versionsRes.json();
  const version = versions[0];
  const champRes = await fetch(
    `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`
  );
  if (!champRes.ok) throw new Error("champion fetch failed");
  const data = await champRes.json();
  const champions = Object.entries(data.data).map(([id, raw]) => normalize(id, raw));
  champions.sort((a, b) => a.name.localeCompare(b.name));
  return { version, champions };
}

export { FALLBACK_VERSION, damageType };
