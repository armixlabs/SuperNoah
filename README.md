# Super Noah 3.0 – Die 15 Lichter des Leuchtturms

Ein Sturm hat die Lichter des Leuchtturms verstreut. Noah sucht sie auf dem Rücken eines Langhalses, im Bauch eines Schiffswracks und hoch über den Wolken. In jeder der **15 Welten** wartet ein Licht. Wer in allen **75 Levels** die drei Schätze findet, bringt **225 Schätze** nach Hause.

[**Super Noah 2.0 herunterladen**](https://github.com/armixlabs/SuperNoah/releases/download/v2.0.0/Super-Noah-2.0.html) · [Versionshinweise](https://github.com/armixlabs/SuperNoah/releases/tag/v2.0.0)

**English** · Super Noah is a German-language platform game for kids. Explore 15 worlds and 75 levels in 2D or 3D, play solo or share a keyboard with a friend. Download the HTML file above and open it in your browser to play offline. No installation or account is required.

> **Vorabstand von 3.0** – Dieser Quellcode enthält den neuen 3D-Modus. Veröffentlicht ist bisher Version 2.0, auf sie zeigt der Download oben. Zum Ausprobieren von 3.0 dient die Datei [Super-Noah-3.0.html](dist/Super-Noah-3.0.html).

![Titelbild von Super Noah](docs/screenshots/titel-2.png)

## Neu in 3.0: der 3D-Modus

Alle 75 Level lassen sich jetzt in 2D **oder** in 3D spielen. Der Knopf **2D / 3D** auf der Landkarte schaltet um, bevor du ein Level betrittst. Sterne, Schätze und Münzen zählen in beiden Modi für denselben Spielstand.

![Noah läuft in 3D durch das Dino-Tal](docs/screenshots/3d-dino-tal.jpg)

![Der Schalter 2D / 3D neben Los! auf der Landkarte](docs/screenshots/3d-karte.jpg)

In 3D läuft Noah auch nach hinten und nach vorn. Er weicht Gegnern seitlich aus und sammelt Münzen quer über den Weg. Der Ring unter seinen Füßen zeigt, wo er landet. Im Finale weist ein gelber Pfeil am Ring zur nächsten Aufgabe.

| Eis-Land · 4-2 | Ritterburg · 7-1 |
|---|---|
| ![Eis-Land in 3D](docs/screenshots/3d-eis-land.jpg) | ![Ritterburg in 3D](docs/screenshots/3d-ritterburg.jpg) |
| **Süßigkeitenland · 14-2** | **Finale im Dino-Tal · 1-5** |
| ![Süßigkeitenland in 3D](docs/screenshots/3d-suessigkeitenland.jpg) | ![Der T-Rex in 3D](docs/screenshots/3d-trex.jpg) |

Der 3D-Modus braucht einen Browser mit WebGL 2. Fehlt es, bleibt das Spiel bei 2D und sagt Bescheid. Auf langsameren Geräten nimmt das Spiel Schatten und Unschärfe von selbst zurück. Geheimzimmer und Zuhause bleiben in 2D.

## Seit 2.1 dabei

- **Kostüme mit Fähigkeiten** – Jedes kaufbare Kostüm kann etwas anderes. Die Liste steht unter [Kostüme](#kostüme).
- **Sechs neue Gegner** – Jede der Welten 10 bis 15 hat einen eigenen. Wie man mit ihnen umgeht, steht unter [Neue Gegner](#neue-gegner).
- **Drei neue Finales** – Der T-Rex fängt Früchte mit dem Maul, die Geisterlok fährt durch die Arena und König Karamell bekommt eine Torte zum Klettern.
- **Sechs eigene Melodien** für die Welten 10 bis 15.

![Die Geisterlok im Finale von Level 13-5](docs/screenshots/geisterlok-2.png)

Spielstände aus 2.0 gelten weiter.

## Spielen

Öffne die heruntergeladene HTML-Datei per Doppelklick im Browser. Falls du das gesamte Projekt als ZIP heruntergeladen hast, entpacke es zuerst und öffne dann [index.html](index.html). Wähle **Spielen → Neues Spiel**, gib einen Namen ein und drücke auf der Karte **Los!** Für unterwegs reicht die einzelne Datei [Super-Noah-3.0.html](dist/Super-Noah-3.0.html). Beide Fassungen laufen ohne Installation und Internet.

Die Pfeile am Kartenrand blättern durch fünf Seiten mit je drei Welten. Auch verschlossene Level kannst du dir auf der Karte ansehen. Mit dem Zurück-Pfeil rechts unten springst du zum ersten offenen, noch nicht abgeschlossenen Level. Ein Zieleinlauf schaltet das nächste Level frei. Fehlende Schätze kannst du später holen.

Auf Handy und Tablet im Querformat spielen. Falls das Gerät lokale HTML-Dateien nur als Vorschau öffnet, kann das Spiel auch von einem statischen Webserver geladen werden.

## Steuerung

| Aktion | Tastatur | Touch | Gamepad |
|---|---|---|---|
| Bewegen | ← und → | Pfeile | Steuerkreuz oder Stick |
| Springen, steigen, schwimmen | Leertaste oder ↑ | Roter Pfeil | A |
| Werkzeug, Fahrzeugfunktion oder Werfen | X | Blauer Knopf | X |
| Pause | P oder Esc | ⏸ | Start |

**Im 3D-Modus**

| Aktion | Tastatur | Touch | Gamepad |
|---|---|---|---|
| Laufen in alle Richtungen | W A S D oder Pfeiltasten | Runder Knüppel | Stick |
| Springen, steigen, schwimmen | Leertaste | Roter Pfeil | A |
| Werkzeug, Werfen oder Flitzen | E oder X | Blauer Knopf | X |

- Längeres Drücken lässt Noah höher springen. Halte die Taste im Wasser, beim Fliegen und auf Leitern gedrückt, um aufzusteigen.
- An einer Fahne füllen sich die Herzen wieder auf. Nach zwei Fehlversuchen im selben Abschnitt kannst du den **Helfer** einschalten. Der Stern schützt Noah und hilft über Lücken.
- Unter **Einstellungen → Zweiter Spieler** kannst du zu zweit an einer Tastatur spielen. Eine Person bewegt Noah mit den Pfeiltasten. Die andere fliegt mit **W A S D** als Stern, auch in 3D, sammelt Münzen und gibt Noah bei Berührung einen Schutzschild.
- Die Sprachausgabe liest Schilder und Tipps vor, sofern eine passende Stimme auf dem Gerät verfügbar ist. Geräusche, Musik, Vorlesen und Touch-Knöpfe lassen sich einzeln einstellen.

## Die Reise

Zwei Erkundungen führen in jede Welt ein. Im dritten Level fährt, reitet oder fliegt Noah. Im vierten erledigt er einen Auftrag. Im Finale helfen ihm passende Gegenstände. Den T-Rex fütterst du, wenn er das Maul aufreißt. Die Krake steckt in Seilen fest. Bei der Geisterlok springst du auf die Waggons, und für König Karamell baust du mit Erdbeeren eine Torte.

| Nr. | Welt | Unterwegs mit | Auftrag im vierten Level | Finale |
|---|---|---|---|---|
| 1 | Dino-Tal | Langhals | Früchte zum Nest bringen | T-Rex |
| 2 | Feuerwehr-Stadt | Feuerwehrauto | Die Drehleiter erklimmen | Feuer-Riese |
| 3 | Weltraum | Raumschiff | Die Sternenwarte mit Strom versorgen | Alien-UFO |
| 4 | Eis-Land | Schlitten | Fische für den Pinguin finden | Schnee-Yeti |
| 5 | Tiefsee | U-Boot | Knoten in der versunkenen Stadt lösen | Riesen-Krake |
| 6 | Roboter-Station | Laufroboter | Roboter reparieren | Mega-Roboter |
| 7 | Ritterburg | Drache | Die Zugbrücke öffnen | Feuer-Drache |
| 8 | Chemielabor | Flugkapsel | Rot und Gelb mischen | Professor Blubb |
| 9 | Polizei-Einsatz | Polizeiauto | Spuren auf den Dächern finden | Meister-Räuber |
| 10 | Pirateninsel | Segelboot | Schlüssel für die Schatztruhe suchen | Käpt’n Klabauter |
| 11 | Baustelle | Bagger | Eine Brücke bauen | Abrissroboter |
| 12 | Dschungel | Floß | Bananen im Baumhaus finden | Riesengorilla |
| 13 | Eisenbahn | Lokomotive | Weichen stellen | Geisterlok |
| 14 | Süßigkeitenland | Kekswagen | Erdbeeren für die Torte holen | König Karamell |
| 15 | Wolken-Königreich | Ballon | Die Regenbogenbrücke bauen | Gewitterriese |

![Noah taucht unter das Schiffsdeck in Level 5-2](docs/screenshots/schiffswrack-2.png)

**Tipp für 5-2** – Schwimm von unten gegen die rissigen Planken. Über Deck wartet ein violettes Portal. Im Geheimzimmer bleiben neun Sekunden, um die Münzen zu holen. Mit der Sprungtaste kommst du früher zurück.

| Feuerwehr-Stadt · 2-4 | Pirateninsel · 10-3 |
|---|---|
| ![Noah auf der Drehleiter](docs/screenshots/drehleiter-2.png) | ![Noah im Segelboot](docs/screenshots/segelboot-2.png) |
| **Baustelle · 11-3** | **Süßigkeitenland · 14-5** |
| ![Der Bagger räumt mit X Steine weg](docs/screenshots/baustelle-2.png) | ![Die Torte von König Karamell](docs/screenshots/karamell-2.png) |

<details>
<summary>Die zehn weiteren Welten in Bildern</summary>

| **Dino-Tal · 1-3** | **Weltraum · 3-3** |
|---|---|
| ![Noah auf dem Langhals](docs/screenshots/level-1-3.png) | ![Raumschiff im Asteroidengürtel](docs/screenshots/level-3-3.png) |
| **Eis-Land · 4-3** | **Roboter-Station · 6-1** |
| ![Noah auf dem Schlitten](docs/screenshots/level-4-3.png) | ![Noah über den goldenen Kisten](docs/screenshots/level-6-1.png) |
| **Ritterburg · 7-3** | **Chemielabor · 8-1** |
| ![Drachenflug zwischen den Türmen](docs/screenshots/level-7-3.png) | ![Noah im Schrumpftunnel](docs/screenshots/level-8-1.png) |
| **Polizei-Einsatz · 9-2** | **Dschungel · 12-1** |
| ![Im Juwelen-Museum](docs/screenshots/level-9-2.png) | ![Baumhäuser im Dschungel](docs/screenshots/level-12-1.png) |
| **Eisenbahn · 13-3** | **Wolken-Königreich · 15-3** |
| ![Die Fahrt mit der Lokomotive](docs/screenshots/level-13-3.png) | ![Mit dem Ballon über dem Regenbogen](docs/screenshots/level-15-3.png) |

</details>

## Neue Gegner

| Welt | Gegner | So geht es |
|---|---|---|
| 10 · Pirateninsel | Krabbe | Sie flitzt los und macht dann Pause. Spring ihr auf den Rücken. |
| 11 · Baustelle | Bohr-Roboter | Er schickt Wellen über den Boden. Hüpf darüber. |
| 12 · Dschungel | Affe | Er wirft Bananen. Gefangene Bananen bringen Münzen, auf den Schalen rutschst du aus. |
| 13 · Eisenbahn | Geist | Er kommt nur näher, wenn du wegschaust. |
| 14 · Süßigkeitenland | Gummibär | Sein Bauch federt dich hoch in die Luft. |
| 15 · Wolken-Königreich | Gewitterwolke | Oben fliegst du mit. Wenn sie blinkt, schlägt unten ein Blitz ein. |

## Zuhause

Auf der Karte führt **Zuhause** zum Leuchtturm. Lauf nach rechts zum Aquarium, zum Schatzregal und zur Garage. Jedes abgeschlossene dritte Level bringt einen neuen Begleiter oder ein Fahrzeug in die Garage. Mit den Münzen kannst du das Haus einrichten oder im Kleiderschrank Kostüme kaufen.

![Schatzregal und Garage bei vollständiger Sammlung](docs/screenshots/garage-2.png)

### Kostüme

| Kostüm | Münzen | Fähigkeit |
|---|---|---|
| Feuerwehr | – | Der Klassiker zum Start |
| Astronaut | 80 | Schwebt, solange du die Sprungtaste hältst |
| Dino | 120 | Zerstampft Steine von oben |
| Eis | 150 | Rutscht nicht auf Eis |
| Lava | 180 | Übersteht heiße Lava, einmal je Fahne |
| Taucher | 200 | Schwimmt schneller |
| Ritter | 220 | Hat vier Herzen |
| Roboter | 250 | Springt in der Luft noch einmal |
| Forscher | 260 | Ein Pfeil zeigt zum Schatz |
| Polizei | 300 | Wird beim Laufen immer schneller |
| Gold | 500 | Zieht Münzen an |

Der Kleiderschrank zeigt die Fähigkeit und liest sie vor.

## Spielstände mitnehmen

Der Browser speichert drei Spielstände lokal. Beim Öffnen oder Importieren eines Spielstands aus Version 1 wandern die alten Bosslevel von Platz 3 auf Platz 5 der jeweiligen Welt. Sterne, Bestzeiten, Münzen, Kostüme und bereits erreichte Welten bleiben erhalten. Die neuen dritten und vierten Level kannst du nachholen.

Vor einem Geräte-, Browser- oder Dateipfadwechsel auf der Karte **Spielstand → Als Datei exportieren** wählen. Dann im Zielspiel über **Spielen → Spielstand importieren** die Datei mit der Endung `.supernoah.json` und einen freien Platz auswählen. Das gilt auch beim Wechsel zwischen `index.html` und der einzelnen Offline-Datei, da Browser für verschiedene lokale Dateien getrennte Speicher verwenden können.

## Entwicklung

Das Spiel verwendet klassisches JavaScript, Canvas und Web Audio. Die Grafiken entstehen beim Spielen, die Bildschirmfotos dienen nur dieser Anleitung.

- [data.js](js/data.js) enthält Physik, Kostüme, Level-Bausteine und die übernommenen Strecken. [adventures.js](js/adventures.js) legt die Reihenfolge aller 75 Level, Fahrten, Aufträge und Finales fest.
- [game.js](js/game.js) steuert Bewegung, Gegner und Kamera. [quest.js](js/quest.js) enthält Aufträge, Helfer, Geheimzimmer, Karte und Zuhause.
- [foes.js](js/foes.js) enthält die Fähigkeiten der Kostüme, die Gegner der Welten 10 bis 15 und die drei neuen Finales.
- [d3-logic.js](js/d3-logic.js) ergänzt die Spielregeln um die Tiefe, [d3-models.js](js/d3-models.js) baut Figuren und Kulissen, [d3-view.js](js/d3-view.js) zeichnet sie und liest die 3D-Steuerung. Beide Modi nutzen dieselben Leveldaten.
- [three.min.js](js/three.min.js) ist ein verkleinertes Bündel von [three.js](https://threejs.org) aus [three-entry.js](scripts/three-entry.js). Es wird erst geladen, wenn jemand 3D einschaltet.
- [scenery.js](js/scenery.js) zeichnet die Landschaften, das Schiffswrack, Fahrzeuge und weitere Motive. Die drei Render-Dateien liefern Figuren, Gegenstände und Effekte. [fx.js](js/fx.js) ergänzt Licht und Übergänge.
- [ui.js](js/ui.js), [save.js](js/save.js) und [audio.js](js/audio.js) betreuen Menüs, Spielstände und Ton.

Mit Node.js im Projektordner lassen sich die Tests und der Export ohne zusätzliche Pakete ausführen.

```sh
node tests/game.cjs
node tests/reachability.cjs
node tests/d3.cjs
node scripts/offline.cjs
```

Der erste Test prüft unter anderem die 225 Schätze, alle Finales, Freischaltungen, Spezialaktionen, Kostüme, Gegner und die Übernahme alter Spielstände. Er setzt Noah dafür gezielt an Testpositionen. Der zweite sucht mit der Bewegungsphysik Wege über Schätze und Pflichtaufgaben bis zum Ziel oder zur Arena. Er lässt Gegner aus und behandelt die zerbrechlichen Hindernisse in 5-2 und 11-3 als geöffnet. Der erste Test prüft das Durchbrechen separat. Der dritte prüft in 3D alle Level, Schätze und Finales sowie die Rückkehr zu 2D. Mit `node tests/d3.cjs wege` sucht er zusätzlich Wege durch die Level. Das letzte Kommando erneuert die einzelne HTML-Datei in `dist`.

## Lizenz

Super Noah ist ein eigenständiges Spiel von ARMIX Labs und steht unter der [MIT-Lizenz](LICENSE). Der 3D-Modus verwendet [three.js](https://github.com/mrdoob/three.js), ebenfalls MIT-Lizenz.
