'use strict';
// A chapter always has two expeditions, a ride, a mission and a finale.
for (const [theme, name, collect, collect1, color] of [
  ['pirate', 'Pirateninsel', 'Schatztruhen', 'Schatztruhe', '#007a92'],
  ['build', 'Baustelle', 'Bauhelme', 'Bauhelm', '#b75b15'],
  ['jungle', 'Dschungel', 'Bananen', 'Banane', '#20844d'],
  ['rail', 'Eisenbahn', 'Fahrkarten', 'Fahrkarte', '#ad4138'],
  ['candy', 'Süßigkeitenland', 'Bonbons', 'Bonbon', '#c63587'],
  ['sky', 'Wolken-Königreich', 'Sonnen', 'Sonne', '#6455c9'],
])
  WORLDS.push({ theme, name, collect, collect1, say: collect1 + ' gefunden!', color });

const CHAPTERS = [
  // Name of companion, ride, mission, finale, action, intro, finale instruction, reward
  [
    'Langhals',
    'Flucht vor dem Vulkan',
    'Im Tal der Nester',
    'Der hungrige T-Rex',
    '🥭',
    'Der Wind hat die 15 Lichter vom Leuchtturm geweht. Hilf den Dinos bei der Suche!',
    'Nimm eine Frucht und wirf sie {throw} in das offene Maul!',
    'Der T-Rex zeigt uns den Weg zur Stadt!',
  ],
  [
    'Feuerwehrauto',
    'Blaulicht am Hafen',
    'Die große Drehleiter',
    'Der Feuer-Riese',
    '🚰',
    'Aus dem Hafen steigt Rauch auf. Die Kätzchen brauchen dich!',
    'Öffne die Hydranten oder spritz den Riesen nass!',
    'Das Feuer ist aus. Ab zum Mond!',
  ],
  [
    'Raumschiff',
    'Durch den Asteroidengürtel',
    'Die Sternenwarte',
    'Das Alien-UFO',
    '🔋',
    'Auf dem Mond ist der Sternenwarte der Strom ausgegangen.',
    'Spring auf das UFO, wenn es sinkt, oder sammle Batterien!',
    'Das UFO bringt uns zum Eis!',
  ],
  [
    'Schlitten',
    'Das Schlittenrennen',
    'Das verlorene Pinguinkind',
    'Der Schnee-Yeti',
    '🐟',
    'Auf dem Eis suchen die kleinen Pinguine ihre Familie.',
    'Bring dem Yeti die Fische. Achtung, Schneebälle!',
    'Der Yeti hat eine Spur zum Meer gefunden.',
  ],
  [
    'U-Boot',
    'Die leuchtende Grotte',
    'Die versunkene Stadt',
    'Rettet die Riesen-Krake',
    '🪢',
    'Tief unten im Meer hat sich eine Krake verfangen.',
    'Schwimm zu den Knoten, um die Krake zu befreien!',
    'Die Krake ist frei und hat ein Zahnrad gefunden!',
  ],
  [
    'Laufroboter',
    'Testfahrt in Halle sieben',
    'Die Reparaturwerkstatt',
    'Der Mega-Roboter',
    '🔧',
    'Alle Roboter spielen verrückt. Kannst du die Werkstatt finden?',
    'Sammle die Schraubenschlüssel für die Reparatur!',
    'Der Roboter baut uns einen Weg zur Burg.',
  ],
  [
    'Drache',
    'Auf Drachenflügeln',
    'Die Zugbrücke',
    'Das Drachenherz',
    '❤️',
    'Auf der Burg fehlt ein kleiner Drache. Flieg mit ihm nach Hause!',
    'Sammle Herzen und freunde dich mit dem Drachen an!',
    'Der Drache ist dein Freund und kennt einen Professor.',
  ],
  [
    'Flugkapsel',
    'Unter dem Mikroskop',
    'Die Farbmischmaschine',
    'Professor Blubb',
    '🧪',
    'Professor Blubb hat die Farben vertauscht. Suche seine Kolben!',
    'Bring die Kolben zurück und weiche dem Schleim aus!',
    'Im Labor ist wieder Ordnung. Wer hat die Juwelen?',
  ],
  [
    'Polizeiauto',
    'Verfolgung bei Nacht',
    'Spuren auf den Dächern',
    'Der Meister-Räuber',
    '🔍',
    'Die Spur der verschwundenen Juwelen führt ins Museum.',
    'Finde die Spuren, um den Räuber zu erwischen!',
    'Die Juwelen sind zurück. Eine Schatzkarte führt aufs Meer!',
  ],
  [
    'Segelboot',
    'Durch die Brandung',
    'Die Schatzkarte',
    'Käpt’n Klabauter',
    '🗝️',
    'Eine Flaschenpost! Auf der Insel ist ein Schlüssel versteckt.',
    'Schnapp dir die Schlüssel, bevor der Käpt’n ablegt!',
    'Im Schatz liegt ein Bauplan.',
  ],
  [
    'Bagger',
    'Bagger im Einsatz',
    'Baut die Brücke!',
    'Der verrückte Abrissroboter',
    '🔩',
    'Für die Brücke zum Urwald fehlen noch ein paar Teile.',
    'Finde die Schrauben für den Roboter!',
    'Die Brücke in den Urwald ist fertig.',
  ],
  [
    'Floß',
    'Stromschnellen',
    'Über den Baumkronen',
    'Der Riesengorilla',
    '🍌',
    'Der Gorilla sucht seine Bananen. Folge dem Fluss!',
    'Bring dem Gorilla die Bananen!',
    'Der Gorilla zeigt uns einen alten Bahnhof.',
  ],
  [
    'Lokomotive',
    'Der Nachtzug',
    'Die letzte Weiche',
    'Die Geisterlok',
    '🎫',
    'Die Geisterlok hat den Fahrplan verloren.',
    'Spring auf die Waggons und schnapp dir die Fahrkarten!',
    'Alle einsteigen ins Land der Süßigkeiten!',
  ],
  [
    'Kekswagen',
    'Rennen am Schokofluss',
    'Die Zuckerbäckerei',
    'König Karamell',
    '🍓',
    'Die Geburtstagstorte ist noch nicht fertig. Die Erdbeeren fehlen!',
    'Sammle Erdbeeren, bau die Torte und kletter hinauf!',
    'Eine Regenbogenbrücke führt in den Himmel.',
  ],
  [
    'Ballon',
    'Im Windkanal',
    'Die Regenbogenbrücke',
    'Der Gewitterriese',
    '☀️',
    'Das letzte Licht steckt in einer Gewitterwolke!',
    'Sammle die Sonnen, bis der Himmel wieder strahlt!',
    'Alle Lichter leuchten. Der Weg nach Hause ist frei!',
  ],
];
const ART_ICONS = ['🦕', '🚒', '🚀', '🐧', '🐙', '🤖', '🏰', '🧪', '🚓', '🏴‍☠️', '🚧', '🦜', '🚂', '🍭', '🌈'];

const PAGESIZE = 15;
const TRACKS = [
  'gCfmSgWm',
  'fCfWfSfg',
  'uodUvoDU',
  'SwgmCSwg',
  'oDUvuodU',
  'wCsgmCwS',
  'UvodudVo',
  'vuoDVuov',
  'wgmCswmg',
  'mSgwmgsC',
  'bgCbbSgb',
  'mgsWgCms',
  'gwCsmgWc',
  'sSgScmWs',
  'duVoUovD',
];
const ROUTES = {
  '8-1': ['Die Schrumpfkur', 'qbZ hca VbT', 'Sammle den Trank und schlüpf durch den Tunnel.'],
  '9-1': ['Gauner am Kai', 'ahR wFc kHT', 'Hol dir das Fangnetz aus der goldenen Kiste.'],
  '9-2': ['Das Juwelen-Museum', 'ldH dkV dvR', 'Die Lupen öffnen die Türen im Museum.'],
  '10-1': ['An der Kokosbucht', 'agk PmR rFH', 'Die Münzen zeigen dir den Weg.'],
  '10-2': ['Wracks im Mondlicht', 'ymT cgw HrP', 'Schau dich oben auf den Masten um!'],
  '11-1': ['Die erste Baugrube', 'cbH mwR kaT', 'Fahr auf den Kränen nach oben.'],
  '11-2': ['Die Kranparade', 'mhP wVm Tkb', 'Auf dem Förderband kannst du weit springen!'],
  '12-1': ['Am Wasserfall', 'ysk gHT mPa', 'Die Lianen schwingen hin und her. Spring auf die Blätter!'],
  '12-2': ['Die Baumhausstadt', 'PyR skF maV', 'Spring von Baumhaus zu Baumhaus!'],
  '13-1': ['Am Bahnsteig', 'wkT qmg cRH', 'Über den Waggons funkeln Fahrkarten.'],
  '13-2': ['Auf dem Schnellzug', 'gwm kPV wlR', 'Lauf mit den Pfeilen und hüpf über die Lücken.'],
  '14-1': ['Puddinghügel', 'sTs cRs gbP', 'Der Wackelpudding katapultiert dich in die Luft!'],
  '14-2': ['Schokolade in Sicht', 'ksH sbP scV', 'Auf dem Pudding springst du bis zu den Wolken.'],
  '15-1': ['Wo der Wind wohnt', 'vmP ygs TwH', 'Der Wind trägt dich ganz hoch.'],
  '15-2': ['Der Wolkengarten', 'yHs Pym gFT', 'Folge den Münzbögen über den Wolken.'],
};
const MISSIONS = [
  'akH mRs wgP',
  'fhD fDg mrD',
  'vmT gPk hlV',
  'krP mgV scH',
  'ouU uoO ooI',
  'wlV kHw lqT',
  'hPk gmy HVc',
  'bZk Vzb bhT',
  'arH Pcl qVg',
  'yPm krT cHg',
  'mVw qbk HTm',
  'ykP myH rVs',
  'wTl mgw RHk',
  'sPk sRb Tgs',
  'PmV yHg Fks',
];
const APPROACH = [
  'agHmT',
  'fRfkH',
  'mVglP',
  'kTsgR',
  'oUouI',
  'wHlmV',
  'yTgkP',
  'bZwcH',
  'dHqgV',
  'mPywT',
  'cVbmH',
  'yHsyP',
  'wTmgR',
  'sRksT',
  'gPyvH',
];
const TASKS = [
  'Sammle die Früchte für das Nest.',
  'Auf die Leiter stellen und Springen halten!',
  'Lade die Sternenwarte mit Batterien auf.',
  'Bring dem Pinguin Fische.',
  'Löse die Knoten.',
  'Repariere die Roboter mit den Werkzeugen.',
  'Sammle Herzen für die Zugbrücke.',
  'Hole die beiden Farben. Der dritte Kolben mischt sie.',
  'Finde die Lupen auf den Dächern.',
  'Sammle die Schlüssel für die Schatztruhe.',
  'Hole die Schrauben. Dann baut sich die Brücke.',
  'Finde die Bananen im Baumhaus.',
  'Die Fahrkarten stellen die Weichen.',
  'Finde die Erdbeeren für die Torte.',
  'Die Sonnen bauen eine Regenbogenbrücke.',
];
// Each symbol is a hand-placed section. Sections share a safe floor at either end.
function section(L, x, code, world) {
  const ground = (a, b) => L.ground(x + a, x + b);
  const deck = (a, y, n) => L.plat(x + a, y, n);
  const top = (a, y) => L.star(x + a, y);
  const lift = (a, y, dx, dy) => L.mplat(x + a, y, 3, { dx, dy });
  if ('gmFy'.includes(code)) {
    ground(0, 2);
    ground(code === 'g' ? 6 : 11, 13);
    if ([0, 6, 7, 9, 13].includes(world)) L.lava(x + 3, x + (code === 'g' ? 5 : 10));
  } else ground(0, 13);
  switch (code) {
    case 'g':
      L.coinArc(x + 2, 9, 5);
      break;
    case 'm':
      lift(4, 10, 4, 0);
      L.coinArc(x + 4, 8, 6);
      break;
    case 'y':
      lift(3, 10, 5, -2);
      L.coins(x + 5, 6, 4);
      break;
    case 'F':
      deck(4, 10, 2);
      deck(8, 8, 2);
      L.coins(x + 7, 6, 3);
      break;
    case 'a':
      L.blocks(x + 3, 8, 'bqwqb');
      L.walker(x + 11, 11);
      break;
    case 'f':
      L.fire(x + 4, 11);
      L.fire(x + 5, 11);
      L.fire(x + 10, 11);
      break;
    case 'k':
      L.walker(x + 5, 11);
      L.spiky(x + 11, 11);
      break;
    case 'c':
      L.stairs(x + 3, 4);
      deck(8, 7, 3);
      L.coins(x + 7, 6, 5);
      break;
    case 'q':
      L.blocks(x + 5, 9, 'bqrqb');
      L.urchin(x + 11, 11);
      break;
    case 'w':
      L.conv(x + 2, x + 10, 12, 1);
      L.coins(x + 3, 10, 7);
      break;
    case 'l':
      L.laser(x + 4, 4, 11);
      L.laser(x + 10, 4, 11, 1.6);
      break;
    case 'v':
      lift(3, 11, 0, -6);
      deck(8, 5, 4);
      L.coins(x + 8, 4, 4);
      break;
    case 's':
      L.spring(x + 4, 11);
      deck(5, 5, 5);
      L.coins(x + 6, 4, 4);
      break;
    case 'd':
      deck(1, 9, 4);
      L.e('task', x + 3, 8, { gate: x + 10 });
      L.rect(x + 10, 0, 1, 12, 'X');
      break;
    case 'h':
      L.ground(x + 3, x + 6, 10);
      L.ground(x + 7, x + 10, 8);
      L.flyer(x + 9, 5);
      break;
    case 'b':
    case 'z':
    case 'Z':
      if (world !== 7) {
        L.blocks(x + 5, 9, 'bwhb');
        L.coins(x + 6, 8, 2);
        break;
      }
      L.e('potion', x + 2, 11);
      L.rect(x + 5, 0, 5, 11);
      L.coins(x + 5, 11, 3);
      if (code === 'Z') top(8, 11);
      break;
    case 'R':
    case 'r':
      L.stairs(x + 1, 3);
      deck(5, 7, 4);
      if (code === 'R') top(7, 6);
      else L.flyer(x + 7, 5);
      break;
    case 'D':
      L.e('ladder', x + 4, 11);
      deck(5, 4, 6);
      L.fire(x + 6, 3);
      top(9, 3);
      break;
    case 'P':
      L.spring(x + 4, 11);
      deck(5, 5, 6);
      top(8, 4);
      break;
    case 'H':
    case 'S':
      deck(2, 9, 4);
      deck(7, 6, 4);
      top(9, 5);
      break;
    case 'V':
      lift(4, 11, 0, -6);
      deck(9, 5, 3);
      top(10, 4);
      break;
    case 'T':
      L.ground(x + 3, x + 7, 10);
      deck(8, 7, 4);
      top(10, 6);
      L.walker(x + 6, 9);
      break;
    case 'o':
    case 'O':
      L.rect(x + 5, 0, 2, 8);
      L.jelly(x + 10, 5);
      if (code === 'O') top(8, 9);
      break;
    case 'u':
    case 'U':
      L.rect(x + 6, 6, 2, 6);
      L.urchin(x + 3, 11);
      if (code === 'U') top(7, 3);
      break;
    case 'I':
      L.rect(x + 4, 5, 1, 7);
      L.rect(x + 9, 5, 1, 7);
      top(6, 10);
      break;
    default:
      throw Error('Unknown section ' + code);
  }
}
function expedition(world, n, name, route, hint) {
  const boss = n === 5,
    mission = n === 4;
  const parts = route.replaceAll(' ', '').split('');
  const end = 10 + parts.length * 14;
  return {
    id: world + 1 + '-' + n,
    world,
    name,
    boss,
    mission,
    w: end + (boss ? 39 : 19),
    phys: { 2: 'space', 3: 'ice', 4: 'water', 14: 'space' }[world],
    startPower: world === 1 ? 'hose' : 'none',
    build(L) {
      L.ground(0, 9);
      L.sign(3, 11, hint);
      L.blocks(6, 8, 'qwq');
      parts.forEach((code, i) => {
        const x = 10 + i * 14;
        section(L, x, code, world);
        if (world === 14 && ['g', 'm', 'F', 'y'].includes(code)) L.e('wind', x + 5, 11);
        if (i % 3 === 2 && i !== parts.length - 1) L.check(x, 11);
        if (mission && i % 3 === 2) {
          // Put the objective on a reachable side path, separate from the flag.
          const above = ['H', 'R', 'P', 'V', 'T', 'D'].includes(code);
          const y = above ? (code === 'D' ? 3 : code === 'P' || code === 'V' ? 4 : code === 'H' ? 5 : 6) : 11;
          if (above) L.plat(x + 10, y + 1, 3);
          L.e('task', x + 12, y, { gate: i === 8 ? end + 4 : x + 13 });
        }
        if (mission && i % 3 === 2) L.rect(i === 8 ? end + 4 : x + 13, 0, 1, 12, 'X');
        if (!boss && i === 3 && !'bzZ'.includes(code)) {
          L.plat(x + 1, 9, 2);
          L.e('secret', x + 1, 7);
        }
      });
      L.ground(end, end + (boss ? 38 : 18));
      if (boss) {
        L.check(end + 1, 11);
        L.boss(end + 4, end + 27, end + 17, world === 2 ? 4 : world === 4 ? 6 : 11);
      }
      if (boss && world === 12) for (const x of [4, 16]) L.plat(end + 4 + x, 8, 3);
      if (boss && world === 13) L.plat(end + 6, 8, 3);
      if (world >= 9) addFoes(L, world, n, parts);
      L.goal(end + (boss ? 32 : 11), 11);
    },
  };
}
// Die Welten 10 bis 15 haben je einen eigenen Gegner.
const FOES = { 9: 'crab', 10: 'drill', 11: 'monkey', 12: 'ghost', 13: 'gummy', 14: 'cloud' };
const FOE_TIPS = {
  crab: 'Eine Krabbe! Sie flitzt los und macht dann Pause. Spring ihr auf den Rücken!',
  drill: 'Der Bohr-Roboter schickt Wellen über den Boden. Hüpf darüber!',
  monkey: 'Der Affe wirft Bananen. Fang sie auf! Auf den Schalen rutschst du aus.',
  ghost: 'Der Geist ist schüchtern. Er kommt nur, wenn du wegschaust!',
  gummy: 'Ein Gummibär! Spring auf seinen Bauch und flieg ganz hoch.',
  cloud: 'Auf der Wolke kannst du mitfliegen. Wenn sie blinkt, kommt unten ein Blitz!',
};
// Sucht in jedem zweiten Abschnitt einen freien Platz auf festem Boden (Wolken brauchen mehr Platz, daher überall).
function addFoes(L, world, n, parts) {
  const kind = FOES[world], side = kind === 'cloud' ? 2 : 1, top = kind === 'cloud' ? 6 : 9;
  const free = (x) => {
    for (let i = x - side; i <= x + side; i++) {
      if (L.grid[12][i] !== 'G') return false;
      for (let y = top; y < 12; y++) if (L.grid[y][i] !== '.') return false;
    }
    return !L.ents.some((e) => e.type !== 'coin' && e.y >= top && Math.abs(e.x - x) <= side + 1);
  };
  let first = true;
  parts.forEach((code, i) => {
    if (i % 2 === 0 && (kind !== 'cloud' || i === 0)) return;
    const x0 = 10 + i * 14;
    for (const a of [8, 9, 7, 10, 6, 5, 4]) {
      if (!free(x0 + a)) continue;
      const sign = [4, 5, 3].map((d) => x0 + a - d).find((x) => L.grid[12][x] === 'G' && L.grid[11][x] === '.' && !L.ents.some((e) => Math.abs(e.x - x) < 2 && e.y > 8 && e.type !== 'coin'));
      L.e('foe', x0 + a, kind === 'cloud' ? 8 : 11, { kind, tip: first && n === 1 && !sign });
      if (first && n === 1 && sign) L.sign(sign, 11, FOE_TIPS[kind]);
      first = false;
      break;
    }
  });
}
const FLIGHT = [2, 4, 6, 7, 14];
function rideLevel(world) {
  const flight = FLIGHT.includes(world),
    track = TRACKS[world],
    name = CHAPTERS[world][1];
  return {
    world,
    name,
    id: world + 1 + '-3',
    w: 153,
    ride: true,
    flight,
    phys: flight ? 'flight' : world === 3 ? 'ice' : 'normal',
    startPower: world === 1 ? 'hose' : 'none',
    build(L) {
      L.ground(0, 11);
      L.sign(
        3,
        11,
        flight
          ? 'Halte Springen zum Steigen. Lass los zum Sinken.'
          : world === 10
            ? 'Fahre an die Steine und drück den blauen Knopf oder X zum Graben.'
            : world === 5
              ? 'Mit X oder dem blauen Knopf räumst du die Strecke frei.'
              : world === 1
                ? 'Fahre los und lösche die Feuer mit Wasser!'
                : 'Los geht’s! Spring über die Hindernisse.',
      );
      [...track].forEach((ch, i) => {
        const x = 12 + i * 16,
          treasure = [1, 4, 7].includes(i);
        if (flight) {
          L.ground(x, x + 15);
          if (ch.toLowerCase() === 'o') L.rect(x + 5, 0, 3, 7);
          else if (ch.toLowerCase() === 'u') L.rect(x + 5, 8, 3, 4);
          else if (ch.toLowerCase() === 'd') {
            L.rect(x + 4, 0, 4, 4);
            L.rect(x + 4, 9, 4, 3);
          } else L.flyer(x + 6, 6);
          let y = ch.toLowerCase() === 'o' ? 9 : ch.toLowerCase() === 'u' ? 4 : 6;
          L.coins(x + 3, y, 5);
          if (treasure) L.star(x + 10, y);
          if (world === 2 && i % 2 === 0) L.meteors(x + 3, 10);
          if (world === 4) L.jelly(x + 13, 6);
          else if (i % 2) L.flyer(x + 12, 9);
        } else {
          L.ground(x, x + 15);
          switch (ch.toLowerCase()) {
            case 'g':
              L.rect(x + 5, 12, 3, 2, '.');
              L.coinArc(x + 4, 9, 5);
              break;
            case 'm':
              L.ground(x + 5, x + 9, 10);
              L.coins(x + 6, 9, 4);
              break;
            case 'f':
              L.fire(x + 6, 11);
              L.fire(x + 7, 11);
              break;
            case 'w':
              L.conv(x + 1, x + 13, 12, 1);
              L.urchin(x + 8, 11);
              break;
            case 's':
              L.spring(x + 4, 11);
              L.coins(x + 6, 5, 5);
              break;
            case 'b':
              L.rect(x + 6, 7, 2, 5, 'B');
              break;
            default:
              L.walker(x + 6, 11);
              L.coins(x + 9, 10, 3);
          }
          if (treasure) L.star(x + 13, 9);
        }
        if (i === 2 || i === 5) L.check(x + 15, 11);
      });
      L.ground(140, 152);
      L.goal(146, 11);
    },
  };
}
PHYSICS.flight = { ...PHYSICS.water, run: 300, jump: 300, g: 850, maxFall: 275 };
const LEVELS = WORLDS.flatMap((w, i) => {
  const first = [1, 2].map((n) => {
    const id = i + 1 + '-' + n;
    return CLASSIC.find((l) => l.id === id) || expedition(i, n, ...ROUTES[id]);
  });
  return [
    ...first,
    rideLevel(i),
    expedition(i, 4, CHAPTERS[i][2], MISSIONS[i], TASKS[i]),
    expedition(i, 5, CHAPTERS[i][3], APPROACH[i], CHAPTERS[i][6]),
  ];
});
for (const def of CLASSIC) {
  const build = def.build;
  def.build = (L) => {
    build(L);
    if (def.id === '1-1') L.e('secret', 59, 3);
    if (def.id === '5-2') L.e('secret', 64, 4);
    if (def.id === '2-2') L.e('ladder', 93, 11);
  };
}
const LEVEL_IDS = LEVELS.map((l) => l.id);
