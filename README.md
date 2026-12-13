# SSI SCHÄFER · Intralogistik

Die Datei **[index.html](index.html)** enthält die komplette Demo. Auf GitHub über **Download raw file** herunterladen und lokal per Doppelklick öffnen. Ein aktueller Browser mit WebGL 2 und aktivierter Hardwarebeschleunigung ist erforderlich. Die Szene läuft offline.

![Vorschau der Lagerhalle mit SSI Flexi und FastBots](Vorschau.png)

## Rundgang

Klicken aktiviert den Mausblick. Esc gibt den Mauszeiger frei. Falls der Browser die Mausbindung verhindert, funktionieren Ziehen bei gedrückter Maustaste und die Pfeiltasten. WASD bewegt die Kamera, Umschalt beschleunigt. Mit M öffnet und schliesst sich der Hallenplan. Die Ziele sind anklickbar. Q wechselt zwischen maximaler Qualität und reduzierter Renderauflösung. H schaltet die Anzeigen um, F das Vollbild.

| Taste | Ziel |
|---|---|
| 1 | Sichtfenster an der Flexi-Gasse |
| 2 | FastBots-Fahrbereich |
| 3 | Pick Station, erneut drücken für die Aussenansicht |
| 4 | Wareneingang mit geöffnetem Tor WE 05 |
| 5 | Versand |
| 6 | Palettierroboter |
| 7 | Ladestationen |
| 8 | Leitstand. Erneut drücken für die vier Paletten- und Versandmonitore |
| 9 | Besuchergalerie, erneut drücken für den Gegenblick |
| 0 | Sortier- und Verpackungsbereich |
| X | Palettenhochregallager mit drei Exyz-Gassen |
| C | Schmalganglager mit Pickwagen und Niederhubwagen |
| U | Gemeinsame Versandstrecke zum Tor WA 19 |
| F2 | Retoure ab der Hofeinfahrt bis H01 und später zum Versand verfolgen |
| F3 | Westhof vom begehbaren Steg aus beobachten |
| F4 | Ankunft, Beladung und Wechsel der Sattelzüge an WA 19 |
| Y | Folienwickler an H01, H02 oder H03 |
| Z | Räumlichen Ton an- und ausschalten |

Die Galerie erreicht man zu Fuss über die Treppe am östlichen Ende, auf der Versandseite. Die freie Kamera auf dem Weststeg bleibt innerhalb des Geländers. Über die Zifferntasten gelangst du zurück in die Halle. Taste H blendet die Oberfläche aus.

### Rundgang durch den Palettenbetrieb

1. **F2** zeigt die Rückwärtsfahrt am Westhof. Zugmaschine, Auflieger und Schleppzug teilen sich den Fahrweg. Die Rampensteuerung wartet auf freien Rangierraum, gesicherten Stand, geöffnetes Tor und die Ladebrücke. Die Retourenpalette hält im Kontrollrahmen. Die Übergabe an WE 13 wartet bei belegter Strecke. Nach der Nachprüfung wird die Palette wieder verfügbar.
2. **E** führt zur Staplerentladung. Die Bewegung von Mast, Gabel, Lenkung und Ladung folgt der Fahrzeugposition. **K** zeigt das Umpacken von Seefracht. Nutze **V** für die Zeit zwischen zwei Aufträgen.
3. **J** begleitet die Person-zur-Ware-Kommissionierung. Vier Sauger greifen den geschlossenen Behälter oder Karton von oben. Die Griffe bleiben an der Bedienerseite. Mit **Y** siehst du den separaten Weg der Vollpalette durch sechs Wicklungen. Die Folie bleibt bis zur Abfahrt auf der Palette.
4. **O** folgt einer Sendung, **F4** bleibt an WA 19. Je Auftrag reserviert die Steuerung Platz für eine Vollpalette oder vier einzelne Ladeeinheiten. Zuerst werden die vorderen Plätze im Auflieger gefüllt. Bei Platzmangel oder nach einer Wartezeit schliessen die Tore und das Fahrzeug fährt mit der Ladung ins Speditionsgebäude. Beim Fahrzeugwechsel stauen sich Sendungen in den reservierten Pufferplätzen.
5. Drücke zweimal **8**. Auf der zweiten Monitorreihe siehst du die aktiven Palettenplätze, offene Aufträge, Retouren und den Ladeplan des Versandfahrzeugs. Farben markieren die tatsächliche Belegung. Die Zeit ist Simulationszeit.

Der Ton ist beim Start aus. **Z** aktiviert prozedurale Motoren, Rollenbahnen, Hubgeräusche, Schritte und Warnsignale. Die Richtung folgt dem Kamerablick. Die Lautstärke hängt von der Entfernung ab. Beim Wechsel in einen inaktiven Tab wird die Wiedergabe ausgesetzt.

## FastBots beobachten

**R** zeigt die Einfahrt im Halbkreis, die Aufnahme, die Fahrt und den Ausfahrbogen. Die fünf silbernen Finger der Übergabestation greifen in die Zwischenräume der sechs Hubrippen. Der Bot hebt den Behälter an, fährt vorwärts aus der Station und senkt die Last für den Transport etwas ab. Vor der Abgabe hebt er den Tisch wieder an. Während sich der Tisch zwischen den Fingern absenkt, übernimmt die Station den Behälter. Der leere FastBot fährt unter dem Band hindurch und kehrt in einem Halbkreis zur parallelen Rückspur zurück. Der modellierte Radius beträgt 1,02 m.

**2** bringt dich zu Fuss ins Fahrfeld. Kreuze mit WASD den Weg eines heranfahrenden Bots. Bei Annäherung bremst er, die Lichtpunkte am Boden wechseln auf Orange. Bleibst du im Weg, wartet der Bot mit seiner Ladung. Nach dem Freigeben des Weges fährt er nach einer kurzen Wartezeit wieder an. Auf der Galerie und in der Verfolgerkamera löst die virtuelle Kamera keinen Personenstopp aus.

Die 54 Fahrzeuge haben getrennte Fahrzeiten. Auf überlappenden Wegen warten auch nachfolgende Fahrzeuge. Bei einer langen Blockade kann der gemeinsame Anlagentakt anhalten, sobald kein freies Übergabefenster mehr übrig ist. Die Anzeige meldet dann «Rückstau». Die Fahrzeuge prüfen weiter, ob der Weg frei ist. Die Demo berechnet keine alternativen Fahrwege. Abstände, Reaktionszeiten und Lichtsignale sind für den Rundgang gewählt. Sie sind keine technischen Schutzfeldangaben des Herstellers.

## Einen Auftrag verfolgen

**E** folgt einer LKW-Palette an WE 13 bis 15. Der Stapler hält vor der Rollenbahn, hebt an, setzt die Palette ab und zieht die Gabel aus den Palettenöffnungen. **K** zeigt die Containerentladung an WE 16 bis 18. Zwischen zwei Nachschubaufträgen wartet die Kamera auf den nächsten Eingang. **V** beschleunigt die Simulation.

**I** wählt eine Palette aus dem automatischen Hochregallager. **J** zeigt die Person-zur-Ware-Kommissionierung. Ein weiterer Tastendruck wechselt zur nächsten der vier Ladeeinheiten. Mit **O** kannst du eine Sendung bis zur Verladung verfolgen. Über die Schaltflächen im Auftragsfenster wechselst du zwischen den verfügbaren Ansichten. **T** beendet die Verfolgung. **G** schaltet die Kamera frei.

In der Halle hinter dem Leitstand stehen H01 bis H03 für das Hochregallager und M01 bis M03 für das bedienergeführte Schmalganglager. Verschiedene Warenströme nutzen WE 13 bis WE 18 und denselben Ausgang WA 19. Die sechs Gassen verwalten je zwölf aktive Palettenplätze, davon einen gesperrten. Die übrigen Regalfüllungen stellen ruhenden Reservebestand dar. In jeder Gasse erzeugt der Bestand unter zwei verfügbaren oder nachbestellten Paletten je Artikel einen Nachschubauftrag. Nach der Eingangskontrolle gelangen ausgewählte Paletten zur Nachprüfung auf einen separaten Sperrplatz. Die Zuordnung zur Nachprüfung ist vorgegeben.

Für den Versand reserviert die Anlage die älteste verfügbare Palette des angeforderten Artikels. H01 bis H03 liefern Vollpaletten. In M01 bis M03 versorgen Schmalgangstapler über eine Rollenbahn je drei Pickplätze. Die Person läuft mit ihrem Wagen zum angezeigten Platz und setzt vier Ladeeinheiten vom Drehtisch um. M01 und M03 verwenden Pickwagen für geschlossene Behälter, M02 einen angetriebenen Hubwagen mit Rollenaufsatz für Kartons. An der Packstation folgen Sichtkontrolle, Scan und Versandetikett. Bei belegter Sammelstrecke wartet die Sendung im Versandpuffer.

Die 18 Holzpaletten aus den manuellen Gassen fahren unter den Pickplätzen zurück zur Containerentladung. Der Portalgreifer setzt die ankommenden Behälter oder Kartons auf die Leerpalette. Die Paletten-ID bleibt über den Wechsel des Nachschubauftrags erhalten. Die Auftragsansicht bietet getrennte Kameras für die zurücklaufende Palette und die ausgehende Ware. Der gelbe Pfad in der Karte markiert den Rückweg.

Die 30 Figuren verteilen sich auf 18 Advanced Pick Stations, drei Schmalgangstapler, drei Entladestapler, drei mobile Pickplätze und drei Kontrollplätze. Die vier Grundfiguren verwenden jeweils 55 Knochen. Die Gelenke folgen den Kontaktpunkten an den Geräten. Die übrigen Bewegungen beruhen auf vorgegebenen Fahrwegen und Bewegungsprofilen.

Mit **T** oder dem Knopf **Auftrag verfolgen** wählst du einen gerade eintreffenden Behälter für eine Palettensendung aus. Die Kamera wechselt je nach Station den Blickwinkel. Der Auftrag läuft währenddessen in derselben Halle auf derselben Uhr weiter. Im Hallenplan ist der Artikelweg türkis markiert, der Leergutrücklauf gelb.

**P** bringt dich direkt zu einem laufenden Sammelauftrag. Du siehst in der oberen Anzeige die Artikelnummern und den jeweiligen Standort. Klicke auf einen verfügbaren Artikel, um dessen Weg im selben Auftrag zu verfolgen. Die gelbe Umrandung markiert die Auswahl. Grün bedeutet, dass der Artikel eingelegt wurde. Artikel mit dem Status «Avisiert» sind noch nicht im Wareneingang angekommen.

| Taste | Funktion |
|---|---|
| T | Verfolgung beginnen oder beenden |
| P | Zu einer laufenden Kommissionierung mit mehreren Artikeln wechseln |
| R | Einen FastBot von der Aufnahme zur Abgabe begleiten |
| L | Deckelaufnahme, Zentrierung, Anpressen und anschliessende Etikettierung verfolgen |
| N | Zwischen einem neu eintreffenden Paketauftrag und einem Palettenauftrag wechseln |
| B | Direkt einen leeren Behälter bis zur Wiederbefüllung verfolgen. Bei aktivem Artikel zwischen Artikel und Behälter wechseln. |
| G | Zwischen freiem Rundgang und Verfolgerkamera wechseln. WASD und die Zifferntasten lösen die Kamera ebenfalls vom Auftrag. |
| V | Geschwindigkeit der gesamten Anlage zwischen 1×, 3× und 8× wechseln |
| Leertaste | Anlage anhalten oder weiterlaufen lassen. Der Rundgang bleibt möglich. |

### Warenweg

1. An WE 03 bis 05 fördern die angedockten Auflieger Paletten mit je 48 Artikeln zur Umpackstation. Der Greifer setzt jeden Artikel in einen zurückgekehrten Mehrwegbehälter. Die frei gewordene Holzpalette fährt über die Hochbahn zum Palettierroboter.
2. Ein Heber am hinteren Gassenende übergibt den Behälter an ein Shuttle. Das Shuttle stellt ihn ins reservierte Fach und holt ihn nach 54,5 Sekunden wieder ab. Pro Gasse sind vier Ebenen mit je zwei Wechselplätzen für diese Aufträge vorgesehen.
3. Der vordere Heber dreht den Behälter längs zur Fahrtrichtung und senkt ihn auf die Übergabebahn. Einer von 54 FastBots bringt ihn zur zugeordneten Pick Station. Dort dreht ein Drehteller den Behälter wieder quer.
4. An der oberen Position kippt der Behälter zum Bediener. Eine erhöhte Einlage bringt das leichte, abwurffähige Produkt zur Vorderkante. Die Person hebt es einhändig über den Rand und lässt es in den darunterstehenden Karton fallen. Die Füsse bleiben stehen. Für einen Auftrag mit zwei oder drei Positionen bleibt der Karton offen, während weitere Behälter eintreffen. Der leere Behälter fährt per Heber und Hochbahn zurück zur Leerkontrolle und anschliessend zu einer der drei Umpackstationen. Jeder der 376 Behälter hat eine feste ID.
5. Erst der vollständige Karton erreicht über eine Hochbahn eine von sechs Packlinien. Eine zusätzliche Prüfung kann vier oder acht Sekunden dauern. Nachfolgende Kartons warten an bis zu drei Pufferplätzen, bis die nächste Position frei ist. Die Kartons bekommen einen Deckel mit Versandetikett und fahren in reservierten Zeitfenstern zur Sortierung.
6. Einzelpakete fahren zu WA 09 oder 11. Bei Palettenaufträgen setzt einer der drei aktiven Roboter vier Kartons auf eine Palette. Diese fährt zusammen mit den Kartons in den Auflieger an WA 10.

## Modellumfang

Die durchgehende Halle misst 160 × 222 m bei 20 m Höhe. Layout, Abmessungen und Takte sind für die Demo entworfen. Exyz, die bedienergeführten Fahrzeuge und die Deckelmaschine mit vorgeformten Stülpdeckeln sind eigene Annäherungen. Der Palettenbereich hat einen eigenen Bestandskreislauf. Die Behälteranlage mit Flexi, FastBots und APS hat ihren eigenen Wareneingang und ihre bisherigen Versandtore. Es gibt keine Umpackverbindung zwischen den beiden Systemen. Die ersten vier Leitstandmonitore betreffen die Behälteranlage. Ihre Balken zeigen die letzten 60 Simulationssekunden in Fünf-Sekunden-Intervallen.

Rangieren und Fahrzeugwechsel sind an R01 und WA 19 simuliert. An den anderen Toren beginnt oder endet der Materialfluss im angedockten Fahrzeug. Das Abtragen tieferer Containerlagen und der externe Transport hinter den Nachbargebäuden sind nicht abgebildet. Die Prüfentscheidung an R01 ist vorgegeben. Das Schleppzuggespann im Hof hat eine eigene Umlaufstrecke. Die Leerpaletten der manuellen Gassen bleiben in der Halle. Je acht Behälter ergeben pro Gasse vier Aufträge mit jeweils einem bis drei Artikeln. Die Reihenfolge der Auftragsgrössen unterscheidet sich zwischen den Gassen. Jede Position behält ihr eigenes 3D-Objekt und einen festen Platz im gemeinsamen Karton. Speicherplätze werden erst nach der Ausfahrt wiederverwendet.

Die Demo wiederholt ein Auftragsmuster von 96 Sekunden. Sie berechnet vor dem Start die Wartezeiten, Belegung der Förderplätze und Übergaben aus der Reihenfolge der Kartons und der Dauer der Prüfungen. Die Kontrollwägung ist als zusätzlicher Zeitbedarf modelliert. Die Anlage simuliert weder Messfehler noch spontane Ausfälle. Kartonrohlinge und Deckel kommen aus lokalen Magazinen. Nicht enthalten sind die Nachversorgung dieser Magazine, die Entladung von Mischpaletten und eine Anbindung an eine echte Lagerverwaltung. Die Demo ist keine validierte Durchsatzplanung.

## Quellen

- Produktlogo und Referenzfotos von SSI SCHÄFER für [SSI Flexi](https://www.ssi-schaefer.com/de-ch/produkte/lagerung/automatisierte-lagerung/lagermaschinen/ssi-flexi-1123930), [FastBots](https://www.ssi-schaefer.com/de-ch/produkte/foerdern-transportieren/fastbots-solution) und [Advanced Pick Station](https://www.ssi-schaefer.com/de-de/produkte/kommissionierung-handling/halbautomatische-kommissionierung/advanced-pick-station-1027644).
- [SSI Exyz von SSI SCHÄFER](https://www.ssi-schaefer.com/de-de/produkte/lagerung/automatisierte-lagerung/automatisierte-lagersysteme-fuer-paletten/regalbediengeraet-ssi-exyz-1026848) als Grundlage für die automatische Palettenlagerung. Der verlinkte YouTube-Film war nicht abrufbar.
- Der Film zur Advanced Pick Station zeigt bei 00:25 bis 00:28 den einhändigen Griff und bei 00:35 bis 00:38 die Körperhaltung bei der Entnahme abwurffähiger Artikel.
- Für die Finger, Bandneigung und Unterfahrt wurden die Ansichten im FastBots-Film bei 01:04 bis 01:06 sowie 01:10 bis 01:16 herangezogen.
- Im bereitgestellten FastBots-Film zeigen 00:59 bis 01:06 das Gehäuse und die Abgabe, 01:14 bis 01:16 die Übergabefinger und 01:32 bis 01:39 reale Fahrten an den Förderenden. Die Geometrie ist anhand dieser Ansichten modelliert.
- [Smooth Concrete Floor](https://polyhaven.com/a/smooth_concrete_floor) von Dimitrios Savva, Poly Haven, CC0. Die Diffus- und Rauheitskarten sind in concrete.json aufbereitet.
- Figuren aus [MakeHuman](https://download.makehumancommunity.org/mpfb/faq/is_it_really_free.html). Körper-, Rig-, Bekleidungs- und Texturdaten stammen aus dem [Datenbestand von VRM Avatar Maker](https://github.com/ffunch/vrm-avatar-maker/tree/1435345c66da752e0e7a3b6cbae2c09bb1766c98), CC0. Arbeitskleidung, Helm, Bewegungssteuerung und Geräte sind für die Demo angepasst.
- [Poly Haven](https://polyhaven.com/) liefert die CC0-Oberflächen [Hallenboden](https://polyhaven.com/a/hangar_concrete_floor), [Asphalt](https://polyhaven.com/a/clean_asphalt), [Sperrholz](https://polyhaven.com/a/plywood) und das [HDR-Panorama](https://polyhaven.com/a/lot_02).
- [Karton](https://ambientcg.com/view?id=Cardboard004), [Metall](https://ambientcg.com/view?id=Metal009) und [gebürstetes Metall](https://ambientcg.com/view?id=Metal049B) von ambientCG, CC0.
- [Three.js](https://threejs.org), MIT. Die Laufzeitbibliothek ist lokal eingebunden.

## Entwicklung

`stock.js` verwaltet Bestände und Reservierungen. `wing.js` setzt sie im erweiterten Hallenbereich um. `node stock-test.cjs` prüft 15 Minuten Betrieb in Schritten von 50 Millisekunden. `mechanics.cjs` prüft die Abstände der Arbeitsbewegungen an der APS und wird von `test.cjs` ausgeführt. Weitere Tests prüfen die Gabelhöhe, das Absetzen auf den Rollen, den Freiraum der gedrehten Kartons und die Identität von Behältern und Paletten beim Auftragswechsel. `node coplanar.cjs` meldet mögliche Überlagerungen verschiedenfarbiger achsenparalleler Flächen statischer Quader.

Die Blender-Dateien `studio/Schicht.blend` und `studio/Flurfoerderzeuge.blend` enthalten geriggte Personen sowie Fahrzeugteile. Für die Runtime werden sie aus den Quelldaten mit `studio/crew.py` und `studio/machines.py` erzeugt. Die Bewegung wird im Browser berechnet. Das Skript `npm run studio` erzeugt die Blender-Dateien, komprimierten Geometriedaten, Texturpakete und die HTML-Datei neu. Vor manueller Bearbeitung eine Kopie anlegen, da der Export die generierten Dateien ersetzt. `studio/compile.ps1` nutzt die portable Installation von Blender 4.5.10 unter `%LOCALAPPDATA%\ssi-studio` oder einen per Parameter `-BlenderPath` gewählten Pfad. Der normale HTML-Build verwendet die bereits exportierten Daten.

`rig-test.cjs`, `driving-test.cjs` und `handling-test.cjs` prüfen verformte 3D-Modelle bei Greif- und Lenkbewegungen. Die Tests lassen wenige Millimeter für den Kontakt der Handschuhe zu. `yard-test.cjs` und `dispatch-test.cjs` prüfen je 20 simulierte Minuten in 50-ms-Schritten, darunter Wartezeiten, Verriegelungen, Ladungsabstände und Übergänge. `conveyor-test.cjs` prüft Kettenumsetzer und Folienverlauf. `audio-test.cjs` rendert Stereo-Prüfsignale und prüft Ereignisse der Simulation.

Für den Palettenbereich erzeugt `$env:STOCK=1; node render.cjs yard-182 truck-207 wrap-240 yard-258 shipping-268` in PowerShell Ansichten der neuen Abläufe. Der Bestand startet mit einer Vorlaufzeit von 182 Simulationssekunden.

Nach `npm ci` erzeugt `npm run build` die eigenständige HTML-Datei. `flow.js` enthält die Fahrpläne und Bewegungsprofile. `warehouse.js` baut die Halle und verknüpft die 3D-Objekte mit den Aufträgen.

`transit.js` führt die einzelnen Fahrzeuguhren, die Wegbelegung und den Personenstopp. `node pedestrian-test.cjs` prüft Blockaden bei Aufnahme, Fahrt und Abgabe sowie den anschliessenden Wiederanlauf. In `test.cjs` kreuzt eine Kamera mit derselben WASD-Bewegung wie im Rundgang einen beladenen Bot.

`npm test` prüft Bewegung, Objektidentität, Übergaben, Fahrzeugabstände, Kamerasteuerung und Treppe. Die Tests prüfen Positionen in Zeitschritten und vereinfachte Kollisionskörper. Der Test gegen feste Hindernisse berücksichtigt achsenparallele Quader der Halle. Diese Tests können einzelne Berührungen zwischen den Stichproben oder an komplexen Bauteilen übersehen.

`node render.cjs 2 4 6 9` erzeugt GPU-Prüfbilder ohne Bedienelemente. In PowerShell wählt `$env:FLOW=5` einen Palettenauftrag in Gasse 06. Danach erzeugt `node render.cjs in stock bot pick drop back back2 back3 seal arm out` Bilder der einzelnen Stationen. Die Auflösung lässt sich über die Umgebungsvariable `WIDTH` einstellen.

`node release-test.cjs` lädt nach dem Build das eingebettete Skript direkt aus der fertigen HTML-Datei und prüft die Bedienelemente mit einem lokalen WebGL-2-Kontext. Das ersetzt keinen Leistungstest im Zielbrowser.


