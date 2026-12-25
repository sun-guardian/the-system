/* The System in code: the glyphs, what each one means, and how to write and read them.
   Created by Ryan Yorke.

   Every glyph is drawn here from stroke data; no font is involved. Each has one root meaning, and a string of
   them is a sentence about one thing in the universe:

     what it is    its name             then any number of facts, each led by a glyph that says what kind   end
     [town]        ...[cartouche]     [of] name   [beings] 49 million   [school] 3                         [stop]

   After a name comes a hieroglyph that isn't read aloud: a determinative, as in Egypt, showing what kind of thing it
   is. Everything with a name has one of its own among the thousand and more real hieroglyphs, and always the same.

   A cartouche closes a name. Within a name, kana and Egyptian signs are sounds and spell it letter by letter (as in
   Egypt, where the owl is an m and water an n); anywhere else, each is a word. A name comes straight after what a thing is, or after a tie such as [of], so nothing has to open one. Numbers are digits followed by powers: ten, hundred, thousand (the lotus) and million (raised arms), the
   way Egypt wrote them. Below ten thousand a number is exact; above, it keeps three figures.

   encode() writes a sentence, decode() reads one back from the glyphs alone, tell() puts it in words. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Glyphs = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

// ---------------------------------------------------------------- the strokes
// A stroke is a run of xy pairs on a 0-9 grid (x right, y down); letters a-i are the half steps 0.5-8.5.
// "~" makes the run a smooth curve, a single pair is a dot, and "o" is an ellipse: centre x, y, radius x, y.
// Every glyph is mirrored left to right when it is drawn.
const KANA = `118164 ~434629|~704315 5359|4042 151282 ~827639|1181 4148 0898|0393 606948 ~634608|03838869 ~404619|1382 0695 4059|~302305 3282 ~827629|~302305 2292 ~625629|128288 1888|0393 3036 ~707549|1132 0425 ~196792|1181 ~816509 5699|049375 303898|1124 ~817529|~302305 3282 ~827629 3566|~805111 0494 ~515529|0215 4154 ~917629|2171 0494 ~545729|3039 3486|0393 ~505529|2272 0898|1181 ~817509 3488|4051 1282 ~825507 5559 6597|~806619|~322608 ~618598|101888 1483|1181 ~817629|063298|0393 505948 2508 7598|119156 3469|2072 2375 1789|401897 6599|~705609 2388|1181 0494 414888|049275 3059|127268 0898|118189 2585 1989|2070 1383 ~837739|2126 ~707639|~313609 606896|202995|1282881812|151181 ~817639|1133 ~196793|0595`.split('|');
const DIGIT = `oee3e|224049|~123060827519 1989|~11408244 ~44865918|600696 6069|702014 ~1453865918|~70321649876416|108039|oe2c2 oeg3c|~834512408269`.split('|');
const SIGN = `1181 4149 1545|2029 2474 7479|5d50 4050 7d80 8090 5d7d ~5dcda6 a6bg4f49 7d8489 55|~154185 4549|1232 6282 1888 4548|2078 7229 0494|54e063 6370h4 ~543e0f 0fag ~ag3g4749 ~h48689 55|~494370 4665|0434 34435463748495 0636 ~366695 1425 4648 6668 43|811589 3575|~5bh3h6ehb6b3db odb11|~05ec95 ~05e795 oe511 oe1b1 5759 ~d72i0817|~3b1307 3b ~3b4cd455 ~d47d96 ~d46796 565949 767969|oeebb 3d0c 3e04 3f1f 6d9c 6e94 6f8f|~03e893 ~03e693 oe322|~33e063 oe4b1 ~292645 ~797655 3668 6638|oe111 ~ec2c06 ~ec7c96 0647 9657 1446 8456 ece9|~351320 ~658370 oe2bb oe722 c7a6 g7i6 46 56|12828828 4555|0252 5259 5292|odcbb c1c0d1 415052 ~5376h9 3439 39h9 ~h9999g|1282 e1e9 1205 1225 ~051625 8275 8295 ~758695 3969|e9e1 ~e42311 ~e47381 ~11e081|4044 1474 1419 7479|42 47|1484 1787|a232 ~324d35 ~355g95 ~355495 3260 3271 5g5949 6g69|oe1b1 oe52b d5 f5 d7e6f7 2413 1f0f 2718 e8e9 7788 8f9f 7483`.split('|');
const EGYPT = `~e4c2e0g2e4 1484 e4e9|~04eb94 ~04e694 e4 ~0be09b 4649 ~f67i9887|~05e295 ~05e895 e5|04b234e264h294 07b537e567h597|4940 ~407bg546|~05e395 ~05e795|od1b1 ~3ce2f3g59i 3cb33d ~3dcfdh689i 4849c9 f8f949 43|30f0f6i8 303888|0494 ~04bgehhg94 8472|~0736577684 8472 8492|~71514366481816 7173|~2012356898 2032|3931 ~316082g537 3464|1080 1b8b 1383 3e39 6e69 2979|5951 ~514012 5171 5839 5879|oed3c 1686|oe5cd 2474 e4ei 2411 7481 2607 7697|371712828767|1787 ~1724e37487|~3062346638 ~6032643668|oee3c 2d7d 2f7f|e5e0 e594 e5h9 e5b9 e504|~03e893 ~03e593|10178780 1031 8061|e9e0 ~1124e6 ~8174e6|~31eafb649i 31b23c ~3cced76h9i 4749c9 fhf949 ~5d668h 41|oe2c2 d2 f2 ~24265899 ~748699 4849|od1b1 4238887545 4472|4942 ~42e07a7c|1961 6165 6185 6194|a8e1i8a8 c8e5g8|0898 ~08c4e7g498 oeb2b|oe434 1i8i|~e4c2e0g2e4 e4e9 ~e41728 ~e48778|~04286894 e7e0 e085e5|~0543754705 75939775 25|~b8b3e1h3h8|~393350736553`.split('|');
// what the Egyptian signs are, by glyph: most of them real hieroglyphs, and the gods and emblems among the rest
const NAMES = {};
const STROKES = [...KANA, ...DIGIT, ...SIGN, ...EGYPT];
const K0 = 0, D0 = KANA.length, S0 = D0 + DIGIT.length, E0 = S0 + SIGN.length;

Object.entries({ 2: 'Set', 6: 'Anubis', 7: 'palm rib of years', 8: 'Sobek, the crocodile', 10: 'ouroboros', 11: 'Eye of Ra', 12: 'Thoth, the ibis', 13: 'winged sun', 14: 'Khonsu, the moon', 15: 'Osiris', 16: 'Isis', 17: 'Hathor', 20: 'Bastet, the cat', 21: 'scales of the heart', 22: 'papyrus', 26: 'Bennu, the heron', 27: 'Sekhmet, the lioness' }).forEach(([i, n]) => { NAMES[S0 + +i] = n });
['ankh', 'Eye of Horus', 'eye', 'water', 'reed leaf', 'mouth', 'Ra', 'leg', 'basket', 'horned viper', 'rearing cobra', 'resting cobra', 'feather of Ma\'at', 'djed, the spine of Osiris', 'was sceptre', 'shen ring', 'scarab of Khepri', 'house', 'loaf', 'twisted wick', 'sieve', 'star', 'crescent moon', 'raised arms of Heh', 'lotus', 'Horus', 'owl', 'seated man', 'crook', 'flail', 'pyramid', 'horizon', 'cartouche', 'knot of Isis', 'boat', 'fish', 'hoop, ten', 'coil, a hundred'].forEach((n, i) => { NAMES[E0 + i] = n });

// ---------------------------------------------------------------- the words
// class: noun (opens a sentence; later on, a count of that thing), link (a name follows), num (a number follows),
// inst (an institution: how great it is, 1 to 3, follows), as (one glyph follows: what it has to do with),
// is (stands alone), pow (a power of ten), and the cartouche, the stop and the digits
const W = [];
const put = (base, cls, list) => list.forEach((s, i) => { const [k, w, c] = s.split(':'); W[base + i] = { g: base + i, k, w, c: c || cls } });
put(K0, 'is', ['molten:molten', 'scorched:scorched', 'hot:steaming', 'ice:icy', 'gas:gas giant', 'icegiant:ice giant', 'temperate:temperate', 'desert:desert', 'barren:barren',
  'O:blue-white', 'B:blue', 'A:white', 'F:yellow-white', 'G:yellow', 'K:orange', 'M:red', 'giant:giant', 'dwarf:dwarf', 'ns:neutron star', 'bh:black hole', 'irregular:irregular', 'spiral:spiral', 'elliptical:elliptical',
  'vent:lives on vents', 'mat:lives in mats', 'decomposer:decomposer', 'celleater:cell-eater', 'algae:seaweed', 'plant:plant', 'filter:filter-feeder', 'grazer:grazer', 'omnivore:forager', 'scavenger:scavenger',
  'land:land', 'shore:shore', 'air:air', 'isles:islands', 'active:active', 'serving:serving', 'recalled:recalled', 'exile:exile', 'rogue:rogue', 'refuge:in the refuge', 'abroad:out in the world', 'hidden:hidden', 'peace:at peace']);
put(D0, 'digit', ['0:0', '1:1', '2:2', '3:3', '4:4', '5:5', '6:6', '7:7', '8:8', '9:9']);
put(S0, 'num', ['of:of:link', 'at:in:link', 'glitch:glitch:noun', 'to:to:link', 'by:by:link', 'follows:follows:link', 'door:backdoor:noun', 'age:years', 'mass:mass', 'ver:version', 'cycle:cycle', 'alert:alert', 'skill:skill', 'orbit:turn', 'moons:moons',
  'council:council:inst', 'heal:healing:inst', 'art:songs and stories:inst', 'as:to do with:as', 'noticed:noticed:is', 'unnoticed:unnoticed:is', 'choice:understands choice', 'hab:fit for life:is', 'dist:distance', 'stop:end:stop', 'share:share', 'legend:legend:is', 'war:at war:is']);
put(E0, 'noun', ['life:life:num', 'awake:awakened', 'watch:watchfulness:num', 'ocean:sea:is', 'kind:kind:link', 'news:it is told', 'universe:universe', 'from:from:link', 'route:trade', 'hunter:hunter:is', 'keeper:Keeper', 'ended:ended:is', 'faith:faith', 'source:Source',
  'law:law:inst', 'galaxy:galaxy', 'species:living thing', 'town:town', 'store:stores:inst', 'knows:knowledge:num', 'planet:world', 'star:star', 'clock:year', 'million:million:pow', 'thousand:thousand:pow', 'one:the One', 'school:school:inst', 'being:being', 'led:led by:link', 'guard:defence:inst', 'temple:temple:inst', 'region:land and sea', 'cartouche:name ends:cart', 'people:people', 'outpost:outpost', 'amount:abundance:num', 'ten:ten:pow', 'hundred:hundred:pow']);
const BY = Object.fromEntries(W.map(w => [w.k, w]));
const CART = BY.cartouche.g, STOP = BY.stop.g;
const POW = [['million', 1e6], ['thousand', 1e3], ['hundred', 100], ['ten', 10]];

// the sounds of the kana, inside a cartouche (the last is the space between words)
const LETTER = {}, SAY = {};
[['a', 0], ['i', 1], ['u', 2], ['e', 3], ['o', 4], ['k', 5], ['x', 6], ['q', 7], ['g', 9], ['s', 10], ['j', 11], ['z', 14], ['t', 15], ['c', 16], ['d', 19], ['n', 20], ['h', 25], ['b', 26], ['f', 27], ['v', 28], ['p', 29], ['m', 30], ['y', 35], ['r', 38], ['l', 40], ['w', 43], [' ', 45]].forEach(([c, i]) => { LETTER[c] = i; SAY[i] = c });
// and of the Egyptian signs: every one but the cartouche. Many keep the sound they had in Egypt (the reed leaf i, the
// leg b, the owl m, water n, the mouth r, the wick h, the loaf t, the viper f, the basket k); the commonest letters have
// two or three, so that each sign turns up about as often as the next
const SIGNS = {};
[['a', 'life', 'region', 'million'], ['b', 'from'], ['c', 'led'], ['d', 'ended', 'source'], ['e', 'awake', 'clock', 'faith'], ['f', 'hunter'], ['g', 'planet'], ['h', 'knows', 'one'], ['i', 'kind', 'watch'], ['k', 'route'], ['l', 'thousand', 'guard'], ['m', 'school'], ['n', 'ocean', 'outpost'], ['o', 'galaxy', 'hundred'], ['p', 'town'], ['q', 'keeper'], ['r', 'news', 'universe'], ['s', 'star', 'being'], ['t', 'store', 'people'], ['u', 'law'], ['v', 'temple'], ['x', 'species'], ['y', 'amount'], ['z', 'ten']]
  .forEach(([c, ...ks]) => { SIGNS[c] = ks.map(k => BY[k].g); for (const k of ks) SAY[BY[k].g] = c });
const isSound = g => SAY[g] !== undefined;

// ---------------------------------------------------------------- the real hieroglyphs
// All 1,072 signs of Unicode's Egyptian Hieroglyphs, in the groups Alan Gardiner sorted them into, drawn from Noto Sans
// Egyptian Hieroglyphs (assets/hieroglyphs.woff2, under the SIL Open Font License: assets/hieroglyphs-license.txt).
// [group, what is in it, one of them, the first sign's code point, every sign's number]
const GARDINER = [
  ['A', 'Men and their work', 'a man', 0x13000, '1 2 3 4 5 5A 6 6A 6B 7 8 9 10 11 12 13 14 14A 15 16 17 17A 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 32A 33 34 35 36 37 38 39 40 40A 41 42 42A 43 43A 44 45 45A 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70'],
  ['B', 'Women and their work', 'a woman', 0x13050, '1 2 3 4 5 5A 6 7 8 9'],
  ['C', 'Gods', 'a god', 0x1305a, '1 2 2A 2B 2C 3 4 5 6 7 8 9 10 10A 11 12 13 14 15 16 17 18 19 20 21 22 23 24'],
  ['D', 'Parts of the body', 'a part of the body', 0x13076, '1 2 3 4 5 6 7 8 8A 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 27A 28 29 30 31 31A 32 33 34 34A 35 36 37 38 39 40 41 42 43 44 45 46 46A 47 48 48A 49 50 50A 50B 50C 50D 50E 50F 50G 50H 50I 51 52 52A 53 54 54A 55 56 57 58 59 60 61 62 63 64 65 66 67 67A 67B 67C 67D 67E 67F 67G 67H'],
  ['E', 'Animals', 'an animal', 0x130d2, '1 2 3 4 5 6 7 8 8A 9 9A 10 11 12 13 14 15 16 16A 17 17A 18 19 20 20A 21 22 23 24 25 26 27 28 28A 29 30 31 32 33 34 34A 36 37 38'],
  ['F', 'Parts of animals', 'a part of an animal', 0x130fe, '1 1A 2 3 4 5 6 7 8 9 10 11 12 13 13A 14 15 16 17 18 19 20 21 21A 22 23 24 25 26 27 28 29 30 31 31A 32 33 34 35 36 37 37A 38 38A 39 40 41 42 43 44 45 45A 46 46A 47 47A 48 49 50 51 51A 51B 51C 52 53'],
  ['G', 'Birds', 'a bird', 0x1313f, '1 2 3 4 5 6 6A 7 7A 7B 8 9 10 11 11A 12 13 14 15 16 17 18 19 20 20A 21 22 23 24 25 26 26A 27 28 29 30 31 32 33 34 35 36 36A 37 37A 38 39 40 41 42 43 43A 44 45 45A 46 47 48 49 50 51 52 53 54'],
  ['H', 'Parts of birds', 'a part of a bird', 0x1317f, '1 2 3 4 5 6 6A 7 8'],
  ['I', 'Reptiles and frogs', 'a reptile', 0x13188, '1 2 3 4 5 5A 6 7 8 9 9A 10 10A 11 11A 12 13 14 15'],
  ['K', 'Fish', 'a fish', 0x1319b, '1 2 3 4 5 6 7 8'],
  ['L', 'Small creatures', 'a small creature', 0x131a3, '1 2 2A 3 4 5 6 6A 7 8'],
  ['M', 'Trees and plants', 'a plant', 0x131ad, '1 1A 1B 2 3 3A 4 5 6 7 8 9 10 10A 11 12 12A 12B 12C 12D 12E 12F 12G 12H 13 14 15 15A 16 16A 17 17A 18 19 20 21 22 22A 23 24 24A 25 26 27 28 28A 29 30 31 31A 32 33 33A 33B 34 35 36 37 38 39 40 40A 41 42 43 44'],
  ['N', 'Sky, earth and water', 'sky, earth or water', 0x131ef, '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 18A 18B 19 20 21 22 23 24 25 25A 26 27 28 29 30 31 32 33 33A 34 34A 35 35A 36 37 37A 38 39 40 41 42'],
  ['NL', 'Districts of the north', 'a northern district', 0x13220, '1 2 3 4 5 5A 6 7 8 9 10 11 12 13 14 15 16 17 17A 18 19 20'],
  ['NU', 'Districts of the south', 'a southern district', 0x13236, '1 2 3 4 5 6 7 8 9 10 10A 11 11A 12 13 14 15 16 17 18 18A 19 20 21 22 22A'],
  ['O', 'Buildings', 'a building', 0x13250, '1 1A 2 3 4 5 5A 6 6A 6B 6C 6D 6E 6F 7 8 9 10 10A 10B 10C 11 12 13 14 15 16 17 18 19 19A 20 20A 21 22 23 24 24A 25 25A 26 27 28 29 29A 30 30A 31 32 33 33A 34 35 36 36A 36B 36C 36D 37 38 39 40 41 42 43 44 45 46 47 48 49 50 50A 50B 51'],
  ['P', 'Ships', 'a ship', 0x1329b, '1 1A 2 3 3A 4 5 6 7 8 9 10 11'],
  ['Q', 'Furniture', 'furniture', 0x132a8, '1 2 3 4 5 6 7'],
  ['R', 'Temple emblems', 'a temple emblem', 0x132af, '1 2 2A 3 3A 3B 4 5 6 7 8 9 10 10A 11 12 13 14 15 16 16A 17 18 19 20 21 22 23 24 25 26 27 28 29'],
  ['S', 'Crowns, dress and staves', 'a crown or dress', 0x132d1, '1 2 2A 3 4 5 6 6A 7 8 9 10 11 12 13 14 14A 14B 15 16 17 17A 18 19 20 21 22 23 24 25 26 26A 26B 27 28 29 30 31 32 33 34 35 35A 36 37 38 39 40 41 42 43 44 45 46'],
  ['T', 'War and hunting', 'a weapon', 0x13307, '1 2 3 3A 4 5 6 7 7A 8 8A 9 9A 10 11 11A 12 13 14 15 16 16A 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 32A 33 33A 34 35 36'],
  ['U', 'Farming and crafts', 'a tool', 0x13333, '1 2 3 4 5 6 6A 6B 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 23A 24 25 26 27 28 29 29A 30 31 32 32A 33 34 35 36 37 38 39 40 41 42'],
  ['V', 'Rope and baskets', 'rope', 0x13362, '1 1A 1B 1C 1D 1E 1F 1G 1H 1I 2 2A 3 4 5 6 7 7A 7B 8 9 10 11 11A 11B 11C 12 12A 12B 13 14 15 16 17 18 19 20 20A 20B 20C 20D 20E 20F 20G 20H 20I 20J 20K 20L 21 22 23 23A 24 25 26 27 28 28A 29 29A 30 30A 31 31A 32 33 33A 34 35 36 37 37A 38 39 40 40A 11D', [0x1342f]],
  ['W', 'Vessels', 'a vessel', 0x133af, '1 2 3 3A 4 5 6 7 8 9 9A 10 10A 11 12 13 14 14A 15 16 17 17A 18 18A 19 20 21 22 23 24 24A 25'],
  ['X', 'Bread', 'bread', 0x133cf, '1 2 3 4 4A 4B 5 6 6A 7 8 8A'],
  ['Y', 'Writing, games and music', 'writing or music', 0x133db, '1 1A 2 3 4 5 6 7 8'],
  ['Z', 'Strokes', 'a stroke', 0x133e4, '1 2 2A 2B 2C 2D 3 3A 3B 4 4A 5 5A 6 7 8 9 10 11 12 13 14 15 15A 15B 15C 15D 15E 15F 15G 15H 15I 16 16A 16B 16C 16D 16E 16F 16G 16H'],
  ['AA', 'Signs no one has explained', 'an unexplained sign', 0x1340d, '1 2 3 4 5 6 7 7A 7B 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32'],
];
const H0 = STROKES.length, REAL = [], OF = {};   // REAL: each sign's code point and Gardiner number, from glyph H0 on
for (const [k, , one, first, nums, more] of GARDINER) { const ns = nums.split(' '), run = ns.length - (more || []).length; OF[k] = []; ns.forEach((x, i) => { const g = H0 + REAL.length; OF[k].push(g); REAL.push({ cp: i < run ? first + i : more[i - run], code: k + x, group: k }); W[g] = { g, k: k + x, w: one, c: 'sign' } }) }
const CODE = Object.fromEntries(REAL.map((x, i) => [x.code, H0 + i]));
// some of the Egyptian signs that are words are drawn from these too, and so are no one's own sign
const DRAWN = {}; Object.entries({ 'Ra': 'C2', 'Horus': 'G5', 'Anubis': 'E15', 'Set': 'E20', 'Thoth, the ibis': 'G26', 'Hathor': 'C9', 'Bastet, the cat': 'E13', 'Sekhmet, the lioness': 'E22', 'Sobek, the crocodile': 'I3', 'Bennu, the heron': 'G31', 'scarab of Khepri': 'L1', 'scales of the heart': 'U38', 'raised arms of Heh': 'C11', 'papyrus': 'M13', 'palm rib of years': 'M4', 'seated man': 'A1', 'Eye of Horus': 'D10', 'owl': 'G17' })
  .forEach(([n, c]) => { DRAWN[Object.keys(NAMES).find(g => NAMES[g] === n)] = CODE[c] });
const taken = new Set(Object.values(DRAWN)), pool = (...ks) => ks.flatMap(k => OF[k]).filter(g => !taken.has(g));
// which signs a kind of thing draws its own from
const POOL = { being: pool('A', 'B'), awake: pool('A', 'B'), one: pool('C'), faith: pool('C', 'R'), keeper: pool('T', 'A', 'B'),   // (a Keeper can look like anyone)
   people: pool('S', 'R'), town: pool('O', 'NL', 'NU'), outpost: pool('P'), galaxy: pool('C'), star: pool('N', 'V'), universe: pool('N'),
  planet: pool('O', 'P', 'Q', 'R', 'S', 'T', 'W', 'X', 'X', 'Y'), region: pool('N', 'NL', 'NU', 'U'), plant: pool('M'), cells: pool('AA', 'Z'), land: pool('E', 'F', 'G', 'H'), air: pool('G', 'H', 'E', 'F'), sea: pool('I', 'K', 'L', 'D', 'I', 'K', 'L', 'D', 'E', 'F', 'G', 'H') };
let on = typeof document === 'undefined';   // the pages have to fetch the signs first; without them, nothing has a sign of its own
function kindOf(n, f) {
  if (n !== 'species') return n; const has = k => f.some(x => x[0] === k);
  return has('plant') || has('algae') ? 'plant' : ['vent', 'mat', 'decomposer', 'celleater'].some(has) ? 'cells' : has('air') || has('shore') ? 'air' : has('land') ? 'land' : 'sea';
}
// (the seed was picked so that, as things stood when this was written, no sign is left without something to stand for)
function signOf(kind, name) { const p = POOL[kind]; if (!on || !p || !name) return 0; let h = 2166144180; for (const c of kind + '|' + plain(name)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85EBCA6B) >>> 0; return p[((h ^ h >>> 13) >>> 0) % p.length] }
// what kind of thing a tie leads to, where the sentence says enough to know
function tied(s, k) {
  const as = (s.f.find(x => x[0] === 'as') || [])[1], has = x => s.f.some(f => f[0] === x);
  switch (k) {
    case 'of': return 'people'; case 'led': return 'being'; case 'follows': return 'faith';
    case 'at': return { star: 'galaxy', planet: 'star', region: 'planet', species: 'planet', people: 'planet', glitch: 'town', keeper: 'town', outpost: has('star') ? 'star' : 'planet' }[s.n] || (s.n === 'news' ? { town: 'town', temple: 'town', land: 'town', outpost: 'outpost', galaxy: 'galaxy', air: 'planet' }[as] : null);
    case 'by': return s.n === 'awake' || s.n === 'glitch' ? 'awake' : as === 'galaxy' ? 'galaxy' : as === 'one' ? 'one' : as === 'war' ? (has('to') ? 'being' : 'people') : 'being';
    case 'from': return s.n === 'faith' ? 'faith' : s.n === 'door' ? 'town' : 'people';
    case 'to': return s.n === 'door' ? 'town' : as === 'star' ? 'star' : 'people';
  }
  return null;
}
const ownSign = s => s.sign || (s.name ? signOf(kindOf(s.n, s.f), s.name) : 0);

// ---------------------------------------------------------------- writing
const plain = s => String(s).normalize('NFD').toLowerCase().replace(/[^a-z ]/g, '');
// a name is spelled in both, about two letters in five in Egyptian signs, and always the same way for the same name
function spell(s) {
  const t = plain(s); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  return [...[...t].map((c, i) => { let r = Math.imul(h ^ (i + 1) * 0x9E3779B1, 0x85EBCA6B) >>> 0; r = Math.imul(r ^ r >>> 13, 0xC2B2AE35) >>> 0; r = (r ^ r >>> 16) >>> 0; const e = SIGNS[c]; return e && r % 100 < 42 ? e[(r >>> 8) % e.length] : LETTER[c] }), CART];
}
const digits = s => [...String(s)].map(c => D0 + +c);
function number(n) {
  n = Math.max(0, Math.round(n));
  if (n < 1e4) return digits(n);
  let e = 0, m = Number(n.toPrecision(3)); while (m >= 1000 || m % 10 === 0) { m = Math.round(m / 10); e++ }
  const out = digits(m);
  while (e >= 6) { out.push(BY.million.g); e -= 6 }
  if (e >= 3) { out.push(BY.thousand.g); e -= 3 }
  if (e === 2) out.push(BY.hundred.g); if (e === 1) out.push(BY.ten.g);
  return out;
}
const three = n => { n = Math.max(0, Math.round(n)); return n < 1e4 ? n : Number(n.toPrecision(3)) };
// s: { n: noun, name, f: [[key, value], ...] }; a value is a name, a number, { x: '0042' } for exact digits, or nothing
function encode(s) {
  const out = [BY[s.n].g];
  const own = ownSign(s); if (s.name) out.push(...spell(s.name)); if (own) out.push(own);
  for (const [k, v] of s.f) {
    const w = BY[k]; out.push(w.g);
    if (w.c === 'link') { out.push(...spell(v)); const g = signOf(tied(s, k), v); if (g) out.push(g) }
    else if (w.c === 'as') out.push(BY[v].g);
    else if (v != null) out.push(...(typeof v === 'object' ? digits(v.x) : number(v)));
  }
  out.push(STOP);
  return out;
}

// a sentence with more to say than fits is said as several, each naming its subject again
function split(s, max) {
  if (!s.name || encode(s).length <= max) return [s];
  const sign = ownSign(s), out = []; let cur = { n: s.n, name: s.name, sign, f: [] };
  for (const f of s.f) { const next = { ...cur, f: [...cur.f, f] }; if (cur.f.length && encode(next).length > max) { out.push(cur); cur = { n: s.n, name: s.name, sign, f: [f] } } else cur = next }
  out.push(cur); return out;
}
// a sentence's glyphs in the groups they are read in: a name, a number, or a word
function tokens(gl) {
  const out = []; let i = 0;
  while (i < gl.length) { const named = isSound(gl[i]) && (i === 1 || i > 1 && W[gl[i - 1]].c === 'link' && W[gl[i - 2]].c !== 'as'), g = [gl[i++]], c = W[g[0]].c;
    if (named) { while (i < gl.length && gl[i - 1] !== CART) g.push(gl[i++]); out.push({ g, w: g.filter(x => x !== CART).map(x => SAY[x] || '?').join('').replace(/(^| )[a-z]/g, x => x.toUpperCase()) }) }
    else if (c === 'digit') { while (i < gl.length && ['digit', 'pow'].includes(W[gl[i]].c)) g.push(gl[i++]); out.push({ g, w: say(decode([BY.clock.g, BY.age.g, ...g, STOP]).f[0][1]) }) }
    else out.push({ g, w: W[g[0]].w }) }
  return out;
}

// ---------------------------------------------------------------- reading
// from the glyphs alone. A sentence that is cut short is read as far as it goes (cut: true)
function decode(gl) {
  let i = 0; const s = { n: null, name: '', f: [], cut: false };
  const isDigit = g => g >= D0 && g < S0, isPow = g => W[g] && W[g].c === 'pow';
  const name = () => { let t = ''; while (i < gl.length && gl[i] !== CART) t += SAY[gl[i++]] || '?'; if (i >= gl.length) s.cut = true; else i++; return t.replace(/(^| )[a-z]/g, c => c.toUpperCase()) };
  const num = () => { if (!isDigit(gl[i])) return null; let t = ''; while (i < gl.length && isDigit(gl[i])) t += gl[i++] - D0; let n = +t; while (i < gl.length && isPow(gl[i])) n *= POW.find(p => p[0] === W[gl[i]].k)[1], i++; if (i >= gl.length) s.cut = true; return n };
  const open = W[gl[i++]]; if (!open || open.c !== 'noun') return null;
  s.n = open.k;
  if (isSound(gl[i])) { s.name = name(); if (gl[i] >= H0) s.sign = gl[i++] }   // a sound straight after what a thing is begins its name (what else can follow is a sign or a number)
  while (i < gl.length && !s.cut) {
    const w = W[gl[i++]];
    if (w.c === 'stop') return s;
    if (w.c === 'link') { const v = name(); if (gl[i] >= H0) i++; if (!s.cut) s.f.push([w.k, v]) }
    else if (w.c === 'as') { if (i >= gl.length) break; s.f.push([w.k, W[gl[i++]].k]) }
    else if (w.c === 'is') s.f.push([w.k, null]);
    else { const v = num(); if (!s.cut) s.f.push([w.k, v]) }
  }
  s.cut = true;
  return s;
}

// ---------------------------------------------------------------- in words
const KNOW = ['speech', 'stone tools', 'art and music', 'fire', 'boats', 'farming', 'building in stone', 'writing', 'metalworking', 'the wheel and roads', 'numbers and the stars', 'medicine', 'ocean sailing', 'printing', 'science', 'engines', 'electric power', 'flight', 'thinking machines', 'spaceflight', 'ships between worlds', 'ships to the stars'];
const LIFE = ['no life', 'simple cells', 'cells living on light', 'simple life', 'complex cells', 'creatures in its seas', 'life on land', 'minds'];
const INST = { school: ['a school', 'an academy', 'a great university'], heal: ["a healer's house", 'a house of healing', 'a great hospital'], store: ['a granary', 'storehouses', 'great granaries'], council: ['a council of elders', 'an assembly', 'a great assembly'], temple: ['a shrine', 'a temple', 'a great temple'], guard: ['a war band', 'a garrison', 'a standing army'], law: ['a town watch', 'magistrates and a watch', 'a police force'], art: ['storytellers', 'a theatre', 'a great hall of songs'] };
// what a being or a Keeper has to do with, as the work it does
const WORK = { led: 'leader', town: 'founder', faith: 'prophet', knows: 'inventor', outpost: 'explorer', heal: 'healer', guard: 'warrior', route: 'trader', school: 'sage' };
const OFFICE = { awake: 'the Seer', cycle: 'the Designer', clock: 'the Gardener', heal: 'the Mender', exile: 'the Warden' };
const say = n => { const t = (v, u) => String(+v.toPrecision(3)) + u; return n >= 1e12 ? t(n / 1e12, ' trillion') : n >= 1e9 ? t(n / 1e9, ' billion') : n >= 1e6 ? t(n / 1e6, ' million') : Math.round(n).toLocaleString('en-US') };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
const many = (n, one, more) => `${say(n)} ${n === 1 ? one : more || one + 's'}`;
const townWord = p => p < 400 ? 'camp' : p < 5000 ? 'village' : p < 60000 ? 'town' : p < 1e6 ? 'city' : 'great city';
function tell(s) {
  if (!s) return '';
  const v = k => { const x = s.f.find(f => f[0] === k); return x ? x[1] : undefined }, has = k => s.f.some(f => f[0] === k), all = k => s.f.filter(f => f[0] === k).map(f => f[1]);
  const is = s.f.filter(f => W[BY[f[0]].g].c === 'is').map(f => f[0]), N = s.name, w = k => BY[k].w, of = has('of') ? ` of the ${v('of')}` : '', at = has('at') ? ` on ${v('at')}` : '';
  const age = v('age'), ago = has('age') ? `${many(age, 'year')} ago` : '', S = [];
  const first = keys => is.find(k => keys.includes(k));
  switch (s.n) {
    case 'clock': S.push(`The year is ${v('age') != null ? Math.round(v('age')).toLocaleString('en-US') : '…'}${has('orbit') ? `, ${(v('orbit') / 100).toFixed(1)}% gone` : ''}`); break;
    case 'universe': S.push(`${N}, a universe${has('galaxy') ? ` of ${list([many(v('galaxy'), 'galaxy', 'galaxies'), has('star') && many(v('star'), 'known star'), has('planet') && many(v('planet'), 'known world')].filter(Boolean))}` : ''}`); if (has('life')) S.push(`${many(v('life'), 'world has', 'worlds have')} life`); break;
    case 'source': S.push(`The Source${has('cycle') ? `, in cycle ${v('cycle')}` : ''}${has('ver') ? `, version ${v('ver')}` : ''}`); if (has('alert')) S.push(`Its alert stands at ${v('alert')}%${has('watch') ? ` and its watchfulness at ${v('watch')}%` : ''}`); if (has('choice')) S.push(`It understands ${v('choice')}% of choice`); if (has('keeper')) S.push(`It has ${many(v('keeper'), 'Keeper')}${has('awake') ? ` and hunts ${say(v('awake'))} awakened` : ''}`); if (has('door')) S.push('Its door is hidden'); break;
    case 'galaxy': S.push(`${N}, ${an((first(['dwarf', 'irregular', 'spiral', 'elliptical']) || '') + ' galaxy').replace('  ', ' ')}`.replace(/, an? +galaxy/, ', a galaxy') + (has('mass') ? ` with stars worth ${say(v('mass'))} Suns` : '')); if (has('star')) S.push(`${many(v('star'), 'of its stars is known', 'of its stars are known')}`); break;
    case 'star': { const c = first(['O', 'B', 'A', 'F', 'G', 'K', 'M']), kind = has('ns') ? 'neutron star' : has('bh') ? 'black hole' : has('dwarf') ? 'white dwarf' : `${c ? w(c) : ''}${has('giant') ? ' giant' : ''} star`.trim(); S.push(`${N}, ${an(kind)}${has('at') ? ` in ${v('at')}` : ''}${has('mass') ? `, ${(v('mass') / 100).toFixed(2)} times the Sun's mass` : ''}`); if (has('planet')) S.push(v('planet') ? `${many(v('planet'), 'world circles', 'worlds circle')} it` : 'No worlds circle it'); break }
    case 'planet': { const c = first(['molten', 'scorched', 'hot', 'ice', 'gas', 'icegiant', 'temperate', 'desert', 'barren', 'ocean']); S.push(`${N}, ${c === 'gas' || c === 'icegiant' ? an(w(c)) : an((c ? (c === 'ocean' ? 'ocean' : w(c)) + ' ' : '') + 'world')}${has('at') ? ` circling ${v('at')}` : ''}${has('moons') ? ` with ${many(v('moons'), 'moon')}` : ''}`); if (has('life')) S.push(`It has ${LIFE[v('life')] || 'life'}`); else if (has('hab')) S.push('It could hold life'); if (has('dist')) S.push(`It circles at ${v('dist') / 100} times the Earth's distance`); if (has('orbit')) S.push(`It is ${(v('orbit') / 100).toFixed(1)}% of the way round its star`); break }
    case 'region': S.push(`${N}, ${has('ocean') ? 'a sea' : has('isles') ? 'islands' : 'a land'}${at}${has('share') ? `, ${v('share')}% of its surface` : ''}`); break;
    case 'species': { const k = first(['vent', 'mat', 'decomposer', 'celleater', 'algae', 'plant', 'filter', 'grazer', 'omnivore', 'hunter', 'scavenger']), KW = { vent: 'cells that live on vents', mat: 'mats of cells that live on light', decomposer: 'decomposers', celleater: 'cell-eaters', algae: 'a seaweed', plant: 'a plant', filter: 'a filter-feeder', grazer: 'a grazer', omnivore: 'a forager', hunter: 'a hunter', scavenger: 'a scavenger' }, h = is.filter(x => ['ocean', 'land', 'shore', 'air'].includes(x))[0]; S.push(`The ${N}, ${KW[k] || 'a living thing'}${h ? ` of the ${w(h)}` : ''}${at}`); if (has('amount')) S.push(`They are ${v('amount') ? v('amount') + '%' : 'under 1%'} of the life there`); break }
    case 'people': S.push(`The ${N}, a people${has('kind') ? ` of the ${v('kind')}` : ''}${at}${has('being') ? `: ${say(v('being'))} beings` : ''}`); if (has('led')) S.push(`${v('led')} leads them`); if (has('follows')) S.push(`They follow ${v('follows')}`); if (has('knows')) S.push(`They know ${v('knows')} of the 22 great discoveries`); if (has('war')) S.push('They are at war'); else if (has('peace')) S.push('They are at peace'); break;
    case 'town': S.push(`${N}, ${an(has('being') ? townWord(v('being')) : 'town')}${of}${at}${has('being') ? `: ${say(v('being'))} beings` : ''}`); { const have = Object.keys(INST).filter(has).map(k => INST[k][v(k) - 1]).filter(Boolean); if (have.length) S.push(`It has ${list(have)}`) } if (ago) S.push(`It was founded ${ago}`); break;
    case 'faith': S.push(`${N}, a faith${has('from') ? ` that broke from ${v('from')}` : ''}${ago ? `, ${many(age, 'year')} old` : ''}`); if (has('people')) S.push(v('people') ? `${many(v('people'), 'people follows', 'peoples follow')} it` : 'No people follows it now'); break;
    case 'being': S.push(`${N}${has('as') ? `, ${WORK[v('as')] || 'one'}` : ''}${of}${has('ended') ? ', gone now' : ago ? `, aged ${say(age)}` : ''}`); if (has('legend')) S.push('Their people made them a legend'); break;
    case 'awake': S.push(`${N}${of} is awake${has('by') ? `, woken by ${v('by')}` : ''}${ago ? `, aged ${say(age)}` : ''}`); if (has('ended')) { S.length = 0; S.push(`${N}${of} was one of the awakened, and is gone`) } if (has('refuge')) S.push('They live in the refuge'); else if (has('abroad')) S.push('They are out in the world'); if (has('skill')) S.push(`They have ${v('skill')}% of the skill`); break;
    case 'keeper': S.push(`The Keeper ${N}${has('as') && OFFICE[v('as')] ? `, ${OFFICE[v('as')]}` : ''}${has('ver') ? `, version ${v('ver')}` : ''}`); { const st = first(['active', 'serving', 'recalled', 'exile', 'rogue']); if (has('hidden')) S.push(`It hides among the officers${has('at') ? ` of ${v('at')}` : ''}`); else if (st) S.push({ active: 'It is hunting', serving: 'It is serving the Source', recalled: 'It was recalled', exile: 'It is in exile', rogue: 'It has gone rogue' }[st]) } break;
    case 'one': S.push(`${N}${of}, ${has('ended') ? 'who was' : 'who is'} the One${has('cycle') ? ` of cycle ${v('cycle')}` : ''}`); if (ago) S.push(has('ended') ? `Their life ended ${ago}` : `They are ${say(age)} years old`); break;
    case 'route': S.push(`Trade runs between the ${all('of').join(' and the ')}`); break;
    case 'outpost': S.push(`${N}, an outpost${of} ${has('at') ? `${has('star') ? 'around the star' : 'on'} ${v('at')}` : ''}`.trim()); if (ago) S.push(`It was founded ${ago}`); break;
    case 'glitch': S.push(`A glitch${has('at') ? ` in ${v('at')}` : ''}${ago ? `, ${ago}` : ''}`); S.push(has('by') ? `${v('by')} noticed, and woke` : has('noticed') ? 'Someone noticed' : has('unnoticed') ? 'No one noticed' : ''); break;
    case 'door': S.push(`${v('as') === 'keeper' ? 'A Keeper' : v('as') === 'one' ? 'The One' : v('as') === 'exile' ? 'An exile' : 'The awakened'} went through a backdoor${has('from') ? ` from ${v('from')}` : ''}${has('to') ? ` to ${v('to')}` : ''}`); if (has('noticed')) S.push('The Source noticed'); break;
    case 'news': { const a = v('as'), b = v('by');
      if (s.cut && !has('age')) { S.push(`It is told: ${a ? `something to do with ${w(a)}` : 'something happened'}`); break }
      S.push(a === 'route' ? `${b} opened trade between the ${all('of').join(' and the ')}` : a === 'knows' ? `The ${v('of')} learned ${KNOW[v('knows') - 1] || 'something new'}, through ${b}` : a === 'faith' ? (b ? `${b}${of} founded ${v('follows')}, a new faith` : `The ${v('of')} took up ${v('follows')}`) : a === 'town' ? `${v('at')}${of} grew into a great city` : a === 'temple' ? `${v('at')}${of} built ${Object.keys(INST).filter(has).map(k => INST[k][v(k) - 1])[0] || 'something great'}` : a === 'outpost' ? `The ${v('of')} founded ${v('at')} beyond their world` : a === 'galaxy' ? `The galaxy ${v('by')} swallowed ${v('at')}` : a === 'one' ? `${b}, the One, ${has('ended') ? 'came to their end' : 'was born'}` : a === 'keeper' ? `The Source sent out version ${v('ver')} of its Keepers${has('exile') ? ', and some of the old ones fled into exile' : ''}` : a === 'war' ? (has('to') ? `${b}${of} went to war against the ${v('to')}` : `The ${b} ${has('ended') ? 'wiped out' : has('land') ? 'conquered' : 'defeated'} the ${v('of')}${has('land') ? ', and took their lands' : ''}`) : a === 'peace' ? `The ${all('of').join(' and the ')} made peace` : a === 'store' || a === 'heal' ? `${a === 'store' ? 'Famine struck' : 'A plague swept the towns of'} the ${v('of')}: ${v('share')} in every hundred died` : a === 'people' ? (has('to') ? `The last ${say(v('being'))} of the ${v('of')} joined the ${v('to')}` : `A part of the ${v('from')} broke away under ${b}, and became the ${v('of')}`) : a === 'region' ? `Led by ${b}, settlers of the ${v('from')} found a new land, and became the ${v('of')}` : a === 'land' ? `The ${v('of')} founded ${v('at')}` : a === 'star' ? `A ship of the ${v('of')} left for ${v('to')}, carrying ${b} and thousands more` : a === 'legend' ? `${b}${of} became a legend` : a === 'air' && has('at') ? `The air of ${v('at')} began to warm with the smoke of engines` : a === 'air' ? `The ${v('of')} saw their world warm, and turned to cleaner power` : a === 'door' ? (b ? `${b}${of} mastered keycraft and became the Keymaker` : 'The Keymaker died, and no one carried on the craft') : a === 'skill' ? `${b}${of} began to learn keycraft` : a === 'cycle' ? `A cycle ended${has('cycle') ? `, and cycle ${v('cycle')} began` : ''}` : a === 'refuge' ? (has('ended') ? `The Source destroyed the refuge, ${v('at')}` : `The awakened gathered in a refuge they named ${v('at')}`) : a === 'universe' ? `${many(v('galaxy') || 0, 'galaxy has', 'galaxies have')} formed` : 'Something happened');
      if (ago) S.push(age < 1 ? 'Just now' : cap(ago)); break }
  }
  const t = S.filter(Boolean).map(x => cap(x.trim())).join('. ');
  return t + (s.cut ? '…' : '.');
}

// ---------------------------------------------------------------- the universe, as sentences
// A fact is { make: year => sentence, live }: live facts say something new as the clock runs (an age, a place on an
// orbit, the year itself), so their glyphs change where they stand. ref says what it is about: what kind of thing, its
// id, and the galaxy, star and world it belongs to.
const fact = (make, live, ref) => ({ make, live: !!live, ref: ref || null });
const pct = x => Math.round(Math.max(0, Math.min(1, x || 0)) * 100);
const turn = n => ({ x: String(Math.floor(((n % 1) + 1) % 1 * 1e4)).padStart(4, '0') });   // how much of a turn is done, in ten-thousandths
const since = (y, t) => Math.max(0, Math.floor(y - t));
const alive = p => !!(p.life && p.life.s > 0 && !p.gone);

// the sky: the universe, its galaxies, stars and worlds
function sky(U, sum) {
  const out = [fact(() => ({ n: 'universe', name: U.name, f: [['galaxy', U.galaxies.length], ['star', sum.systems], ['planet', sum.planets], ['life', sum.living || 0]] }), false, { n: 'universe', id: U.id })];
  for (const G of U.galaxies) {
    out.push(fact(() => ({ n: 'galaxy', name: G.name, f: [[G.shape.kind, null], ['mass', G.coh.reduce((a, c) => a + c[1] - c[3] - c[4], 0)], ['star', G.systems.length]] }), false, { n: 'galaxy', id: G.id, g: G.id }));
    for (const S of G.systems) {
      const t = S.star, kind = t.st === 'remnant' ? [[t.rem === 'wd' ? 'dwarf' : t.rem, null]] : [[t.cls, null], ...(t.st === 'giant' ? [['giant', null]] : [])], ps = S.planets.filter(p => !p.gone);
      out.push(fact(() => ({ n: 'star', name: S.name, f: [...kind.filter(k => BY[k[0]]), ['at', G.name], ['mass', t.m * 100], ['planet', ps.length]] }), false, { n: 'star', id: S.id, g: G.id, s: S.id }));
      for (const p of ps) {
        const year = Math.sqrt(p.a ** 3 / Math.max(.05, t.m)), slow = year > 2;   // a year shorter than that goes by too fast to follow
        const f = [...(BY[p.climate] ? [[p.climate, null]] : []), ['at', S.name], ...((p.moons || []).length ? [['moons', p.moons.length]] : []), ['dist', p.a * 100], ...(alive(p) ? [['life', p.life.s]] : p.hab ? [['hab', null]] : [])];
        out.push(fact(y => ({ n: 'planet', name: p.name, f: slow ? [...f, ['orbit', turn((p.ph || 0) / (2 * Math.PI) + y / year)]] : f }), slow, { n: 'planet', id: p.id, g: G.id, s: S.id, p: p.id }));
      }
    }
  }
  return out;
}
const about = (w, n, id) => ({ n, id, g: w.g, s: w.s, p: w.id });
// life: the lands, seas and living things of one world
function life(w) {
  const total = w.sp.reduce((a, s) => a + s.ab, 0) || 1;
  return [...w.regions.map(r => fact(() => ({ n: 'region', name: r.name, f: [[r.kind === 'sea' ? 'ocean' : r.kind, null], ['at', w.name], ['share', pct(r.area)]] }), false, about(w, 'region', r.id))),
    ...w.sp.map(s => fact(() => ({ n: 'species', name: s.name, f: [[s.kind, null], ...(s.hab === 'sea' ? [['ocean', null]] : BY[s.hab] ? [[s.hab, null]] : []), ['at', w.name], ['amount', pct(s.ab / total)]] }), false, about(w, 'species', s.id)))];
}
// minds: the peoples of one world, their towns, faiths, notable beings, trade and outposts
function minds(w, U) {
  const c = w.civ; if (!c) return [];
  const on = a => (a || []).filter(x => !x.gone), P = new Map(c.peoples.map(x => [x.id, x])), F = new Map(c.faiths.map(x => [x.id, x])), B = new Map([...c.beings, ...c.lives].map(x => [x.id, x])), out = [];
  const sp = new Map(w.sp.map(s => [s.id, s])), place = new Map(), home = new Map(); for (const G of U.galaxies) for (const S of G.systems) { place.set(S.id, S.name); home.set(S.id, { g: G.id, s: S.id }); for (const p of S.planets) { place.set(p.id, p.name); home.set(p.id, { g: G.id, s: S.id, p: p.id }) } }
  const link = (k, x) => x ? [[k, x.name]] : [];
  for (const x of on(c.peoples)) out.push(fact(() => ({ n: 'people', name: x.name, f: [...link('kind', sp.get(x.sp)), ['at', w.name], ['being', x.pop], ...link('led', B.get(x.leader)), ...link('follows', F.get(x.faith)), ['knows', x.know.length], [x.atWar ? 'war' : 'peace', null]] }), false, about(w, 'people', x.id)));
  for (const t of on(c.towns)) out.push(fact(y => ({ n: 'town', name: t.name, f: [...link('of', P.get(t.people)), ['being', t.pop], ...Object.keys(INST).filter(k => t.inst && t.inst[k]).map(k => [k, t.inst[k]]), ['age', since(y, t.founded)]] }), true, about(w, 'town', t.id)));
  for (const x of c.faiths) out.push(fact(y => ({ n: 'faith', name: x.name, f: [...link('from', F.get(x.parent)), ['people', on(c.peoples).filter(p => p.faith === x.id).length], ['age', since(y, x.born)]] }), true, about(w, 'faith', x.id)));
  const work = r => { const k = Object.keys(WORK).find(k => WORK[k] === r); return k ? [['as', k]] : [] };
  for (const b of c.beings) out.push(fact(y => ({ n: 'being', name: b.name, f: [...work(b.role), ['of', b.pname], ['age', since(y, b.born)], ...(b.legend ? [['legend', null]] : [])] }), true, about(w, 'being', b.id)));
  for (const b of c.lives) out.push(fact(() => ({ n: 'being', name: b.name, f: [...work(b.role), ['of', b.pname], ['ended', null], ...(b.legend ? [['legend', null]] : [])] }), false, about(w, 'being', b.id)));
  for (const r of c.routes || []) { const [a, b] = r.split('-').map(x => P.get(+x)); if (a && b) out.push(fact(() => ({ n: 'route', name: '', f: [['of', a.name], ['of', b.name]] }), false, about(w, 'route', r))) }
  for (const o of c.outposts || []) out.push(fact(y => ({ n: 'outpost', name: o.name, f: [['of', o.pname], ...(o.star ? [['star', null]] : []), ['at', place.get(o.world || o.star) || w.name], ['age', since(y, o.founded)]] }), true, { n: 'outpost', id: o.name, ...home.get(o.world || o.star) }));
  return out;
}
// the hidden side: the Source, its Keepers, the awakened and the Ones. The door to the Source is never told.
function hidden(X, ones, U) {
  if (!X) return [];
  const s = X.src, held = k => k.state === 'active' || k.state === 'serving', awake = X.awake.filter(a => !a.died), out = [];
  const OF = { seer: 'awake', designer: 'cycle', gardener: 'clock', mender: 'heal', warden: 'exile' };
  out.push(fact(() => ({ n: 'source', name: '', f: [['cycle', s.cycle], ['ver', s.ver], ['alert', pct(s.alert)], ['watch', Math.round(s.watch * 100)], ['choice', pct(s.choice)], ['keeper', X.keepers.filter(held).length], ['awake', awake.length], ['door', null], ['hidden', null]] }), false, { n: 'source', id: U.id }));
  for (const k of X.keepers) if (BY[k.state]) out.push(fact(() => ({ n: 'keeper', name: k.name, f: [...(OF[k.office] ? [['as', OF[k.office]]] : []), ['ver', k.ver], ...(k.cover ? [['hidden', null], ['at', k.cover.tname]] : [[k.state, null]])] }), false, { n: 'keeper', id: k.id }));
  for (const a of X.awake) out.push(a.died ? fact(() => ({ n: 'awake', name: a.name, f: [['of', a.pname], ['ended', null]] }), false, { n: 'awake', id: a.id }) : fact(y => ({ n: 'awake', name: a.name, f: [['of', a.pname], ...(a.by ? [['by', a.by]] : []), [a.where === 'refuge' ? 'refuge' : 'abroad', null], ['skill', pct(a.skill)], ['age', since(y, a.born)]] }), true, { n: 'awake', id: a.id }));
  for (const O of ones || []) if (O.u === U.id) out.push(fact(y => ({ n: 'one', name: O.name, f: [['of', O.pname], ['cycle', O.cycle], ...(O.end ? [['ended', null], ['age', since(y, O.end.y)]] : [['age', since(y, O.born)]])] }), true, { n: 'one', id: O.id }));
  return out;
}
// what happened: the chronicles, read back into facts. A line no pattern knows is left out rather than guessed at.
const NEWS = [
  [/^(\w+) opened trade between the (\w+) and the (\w+)\.$/, m => [['as', 'route'], ['by', m[1]], ['of', m[2]], ['of', m[3]]]],
  [/^The (\w+) learned (.+?), through (\w+)(?:: the first on \w+)?\.$/, (m, alt) => { const i = KNOW.indexOf(alt[m[2]] || m[2]); return i < 0 ? null : [['as', 'knows'], ['knows', i + 1], ['of', m[1]], ['by', m[3]]] }],
  [/^(\w+) of the (\w+) founded (\w+), a faith/, m => [['as', 'faith'], ['by', m[1]], ['of', m[2]], ['follows', m[3]]]],
  [/^The (\w+) took up (\w+)\.$/, m => [['as', 'faith'], ['of', m[1]], ['follows', m[2]]]],
  [/^(\w+) of the (\w+) grew into a great city\.$/, m => [['as', 'town'], ['at', m[1]], ['of', m[2]]]],
  [/^(\w+) of the (\w+) built (.+)\.$/, m => { for (const k in INST) { const i = INST[k].indexOf(m[3]); if (i >= 0) return [['as', 'temple'], ['at', m[1]], ['of', m[2]], [k, i + 1]] } return null }],
  [/^The (\w+) founded (\w+) on \w+/, m => [['as', 'outpost'], ['of', m[1]], ['at', m[2]]]],
  [/^(\w+) swallowed the smaller galaxy (\w+)\.$/, m => [['as', 'galaxy'], ['by', m[1]], ['at', m[2]]]],
  [/^The Source sent out a new version of its Keepers, the (\d+)\w\w\./, m => [['as', 'keeper'], ['ver', +m[1]], ...(/refused, and fled/.test(m.input) ? [['exile', null]] : [])]],
  [/^Seeing their world warm, the (\w+) turned to cleaner power\.$/, m => [['as', 'air'], ['of', m[1]]]],
  [/^(\w+) of the (\w+) mastered keycraft\./, m => [['as', 'door'], ['by', m[1]], ['of', m[2]]]],
  [/^On \w+, (\w+) of the (\w+) began to learn keycraft\.$/, m => [['as', 'skill'], ['by', m[1]], ['of', m[2]]]],
  [/^The Keymaker died old\./, () => [['as', 'door'], ['ended', null]]],
  [/^(\w+), .+ of the (\w+), went to war against the (\w+)\./, m => [['as', 'war'], ['by', m[1]], ['of', m[2]], ['to', m[3]]]],
  [/^The (\w+) (wiped out|conquered|defeated) the (\w+)\b/, m => [['as', 'war'], ['by', m[1]], ['of', m[3]], ...(m[2] === 'wiped out' ? [['ended', null]] : m[2] === 'conquered' ? [['land', null]] : [])]],
  [/^The (\w+) and the (\w+) made peace\b/, m => [['as', 'peace'], ['of', m[1]], ['of', m[2]]]],
  [/^Famine struck the (\w+); (\d+) in every hundred died\.$/, m => [['as', 'store'], ['of', m[1]], ['share', +m[2]]]],
  [/^A plague swept the towns of the (\w+); (\d+) in every hundred died\.$/, m => [['as', 'heal'], ['of', m[1]], ['share', +m[2]]]],
  [/^The last (\d+) of the (\w+) joined the (\w+),/, m => [['as', 'people'], ['of', m[2]], ['to', m[3]], ['being', +m[1]]]],
  [/^A part of the (\w+) broke away under (\w+) and became a people of their own, the (\w+)\./, m => [['as', 'people'], ['of', m[3]], ['from', m[1]], ['by', m[2]]]],
  [/^Led by (\w+), settlers of the (\w+) reached .+ and became the (\w+)\./, m => [['as', 'region'], ['of', m[3]], ['from', m[2]], ['by', m[1]]]],
  [/^The (\w+) founded (\w+)\.$/, m => [['as', 'land'], ['of', m[1]], ['at', m[2]]]],
  [/^A ship of the (\w+) left \w+ for (\w+), carrying (\w+)/, m => [['as', 'star'], ['of', m[1]], ['to', m[2]], ['by', m[3]]]],
  [/^(\w+) of the (\w+)\b.*\bbecame a legend\b/, m => [['as', 'legend'], ['by', m[1]], ['of', m[2]]]],
  [/^The air of (\w+) began to warm\b/, m => [['as', 'air'], ['at', m[1]]]],
  [/^A cycle ended in [\w ]+: .*Cycle (\d+) began\.$/, m => [['as', 'cycle'], ['cycle', +m[1]]]],
  [/The awakened gathered in a refuge they named (\w+)/, m => [['as', 'refuge'], ['at', m[1]]]],
  [/^The Source destroyed the refuge, (\w+)\./, m => [['as', 'refuge'], ['at', m[1]], ['ended', null]]],
  [/^(\d+) galaxies have formed\.$/, m => [['as', 'universe'], ['galaxy', +m[1]]]],
  [/^A One was born: (\w+),/, m => [['as', 'one'], ['by', m[1]]]],
  [/^The life of the One, (\w+), ended/, m => [['as', 'one'], ['by', m[1]], ['ended', null]]],
];
const ALT = { 'the heat of deep vents': 'fire', 'riding the great currents': 'boats', 'metal from the vents': 'metalworking', 'roads along the seabed': 'the wheel and roads', 'crossing the open ocean': 'ocean sailing', 'pressing words into metal': 'printing', 'craft that leave the water': 'flight' };
function newsOf(c) {
  for (const [re, f] of NEWS) { const m = c.t.match(re); if (m) { const r = f(m, ALT); return r && fact(y => ({ n: 'news', name: '', f: [...r, ['age', since(y, c.y)]] }), true) } }
  const g = c.t.match(/^A glitch on (\w+): (.+)$/);
  if (g) { const t = g[2].match(/ (?:in|at|over|of) ([A-Z]\w+)/), w = g[2].match(/([A-Z]\w+) of the \w+ noticed, and woke/); return fact(y => ({ n: 'glitch', name: '', f: [['at', t ? t[1] : g[1]], ...(w ? [['by', w[1]]] : [[/noticed/.test(g[2]) ? 'noticed' : 'unnoticed', null]]), ['age', since(y, c.y)]] }), true) }
  return null;
}
function doorOf(it) {
  const m = it.t.match(/from ([A-Z]\w+)(?: on [A-Z]\w+)? to ([A-Z]\w+)/), who = { keeper: 'keeper', awake: 'awake', exile: 'exile', one: 'one' }[it.who]; if (!who) return null;
  return fact(() => ({ n: 'door', name: '', f: [['as', who], ...(m ? [['from', m[1]], ['to', m[2]]] : []), ...(/Source noticed/.test(it.t) ? [['noticed', null]] : [])] }));
}
const clock = () => fact(y => ({ n: 'clock', name: '', f: [['age', { x: String(Math.floor(y)) }], ['orbit', turn(y)]] }), true);
const news = lines => (lines || []).map(newsOf).filter(Boolean);
const doors = used => (used || []).map(doorOf).filter(Boolean);

// ---------------------------------------------------------------- drawing
const ASPECT = .8, COUNT = H0 + REAL.length, AC = 40, AR = Math.ceil(COUNT / AC), AH = 96, AW = Math.round(AH * ASPECT);
const at10 = c => c >= 'a' ? c.charCodeAt(0) - 96.5 : +c;
async function load() {
  if (on) return true;
  try { const f = new FontFace('Hieroglyphs', 'url(assets/hieroglyphs.woff2)'); await Promise.race([f.load(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]); document.fonts.add(f); on = true } catch (e) {}
  return on;
}
// a real hieroglyph, filling its cell, its lines thickened a little so that they hold up when small
function drawReal(g, n, ox, oy, h) {
  const t = String.fromCodePoint(REAL[n - H0].cp), w = h * ASPECT; g.save(); g.font = `${h}px Hieroglyphs`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const m = g.measureText(t), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, k = Math.min(w * .86 / (l + r), h * .86 / (a + d));
  g.translate(ox + w / 2, oy + h / 2); g.scale(-k, k); g.translate((l - r) / 2, (a - d) / 2); g.strokeStyle = g.fillStyle; g.lineWidth = h * .028 / k; g.lineJoin = 'round'; g.fillText(t, 0, 0); g.strokeText(t, 0, 0); g.restore();
}
// one glyph, in the colour g fills with, in the cell at (ox, oy) of height h
function draw(g, n, ox, oy, h) {
  if (on && DRAWN[n]) n = DRAWN[n]; if (n >= H0) { if (on) drawReal(g, n, ox, oy, h); return }
  const w0 = h * ASPECT, fine = n >= E0 ? .8 : NAMES[n] ? .72 : 1, X = x => ox + w0 * (.87 - .74 * x / 9), Y = y => oy + h * (.12 + .76 * y / 9);
  const dab = (x, y, k) => { k *= fine; g.beginPath(); g.ellipse(X(x), Y(y), h * .054 * k, h * .043 * k, 0, 0, 7); g.fill() };
  for (const s of STROKES[n].split(' ')) {
    if (s[0] === 'o') { const [x, y, a, b] = [...s.slice(1)].map(at10); for (let k = 0; k < 120; k++) dab(x + a * Math.cos(k * Math.PI / 60), y + b * Math.sin(k * Math.PI / 60), .95); continue }
    const curve = s[0] === '~', d = curve ? s.slice(1) : s, p = []; for (let i = 0; i < d.length; i += 2) p.push([at10(d[i]), at10(d[i + 1])]);
    if (p.length < 2) { dab(...p[0], 1.5); continue }
    const m = p.length - 1;
    for (let i = 0; i < m; i++) { const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], e = p[Math.min(i + 2, m)];
      for (let k = 0; k <= 48; k++) { const t = k / 48, q = j => curve ? .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t) : b[j] + (c[j] - b[j]) * t; dab(q(0), q(1), 1.12 - .34 * (i + t) / m) } }   // each stroke tapers
  }
}
function atlas() {
  const cv = document.createElement('canvas'); cv.width = AC * AW; cv.height = AR * AH;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff';
  for (let n = 0; n < COUNT; n++) draw(g, n, (n % AC) * AW, Math.floor(n / AC) * AH, AH);
  return cv;
}

return { get ready() { return on }, STROKES, NAMES, GARDINER, REAL, DRAWN, H0, load, signOf, ownSign, W, BY, SAY, LETTER, CART, STOP, D0, S0, E0, encode, decode, tell, three, plain, split, tokens, sky, life, minds, hidden, news, doors, clock, draw, atlas, townWord, WORK, ASPECT, AC, AR };
});
