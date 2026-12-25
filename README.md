# SSI SCHÄFER · Intralogistik

Die Datei **[index.html](index.html)** enthält die komplette Demo. Auf GitHub über **Download raw file** herunterladen und lokal per Doppelklick öffnen. Ein aktueller Browser mit WebGL 2 und aktivierter Hardwarebeschleunigung ist erforderlich. Die Szene läuft offline.

![Vorschau der Lagerhalle mit SSI Flexi und FastBots](Vorschau.png)

## Rundgang

Klicken aktiviert den Mausblick. Esc gibt den Mauszeiger frei. Falls der Browser die Mausbindung verhindert, funktionieren Ziehen bei gedrückter Maustaste und die Pfeiltasten. WASD bewegt die Kamera, Umschalt beschleunigt. Mit M öffnet und schliesst sich der Hallenplan. Die Ziele sind anklickbar. Q wechselt die Bildqualität zwischen Auto, Sparsam, Niedrig, Mittel, Hoch und Ultra. In der Einstellung Auto wählt die Demo die Stufe anhand der gemessenen Bildzeit. H schaltet die Anzeigen um, F das Vollbild.

| Taste | Ziel |
|---|---|
| 1 | Sichtfenster an der Flexi-Gasse |
| 2 | FastBots-Fahrbereich |
| 3 | Pick Station, erneut drücken für die Aussenansicht |
| 4 | Wareneingang mit geöffnetem Tor WE 09 |
| 5 | Versand |
| 6 | Palettierroboter |
| 7 | Ladestationen |
| 8 | Leitstand. Erneut drücken für die vier Paletten- und Versandmonitore |
| 9 | Besuchergalerie, erneut drücken für den Gegenblick |
| 0 | Sortier- und Verpackungsbereich |
| X | Palettenhochregallager mit drei Exyz-Gassen |
| C | Schmalganglager mit Pickwagen und Niederhubwagen |
| U | Gemeinsame Versandstrecke zum Tor WA 03 |
| F2 | Retoure ab der Hofeinfahrt bis H01 und später zum Versand verfolgen |
| F3 | Westhof vom begehbaren Steg aus beobachten |
| F4 | Ankunft, Beladung und Wechsel der Sattelzüge an WA 03 |
| F6 | Kleinteilelager und Leergut |
| F7 | Versandpuffer mit Tourengassen |
| F8 | Packmittellager und Deckelnachschub |
| F9 | Tourenrutschen: Kartons rutschen vom Sorter und werden in Rollbehälter geladen |
| , | Taschensorter mit Aufgabe, Puffer und Entnahme |
| - | Routenzug an der Haltestelle Konfektionierung |
| F10 | Reserveregal mit Schubmaststapler |
| # | Qualitätsprüfung mit zwei fahrerlosen AMADEUS |
| + | Roboterzelle für einzelne Artikel im Dauertest (Taste rechts neben Ü) |
| ´ (Schweiz: ^) | Ballenpresse: Leerkartons werden zu Ballen gepresst |
| § (Deutschland: ^) | Langgutlager: Kragarmregal, Seitenstapler und Säge |
| ' (Deutschland: ß) | Tiefkühllager: begehbare Zelle bei −24 °C |
| Pos1 | Schwerteile: Hallenkran, Bodenwaage |
| Ende | Staplerschulung |
| < | Kennzahlen: Name, Zustand und Live-Werte über jeder Station, ein Klick führt hin |
| Ä | Behälterwaschanlage: Tunnel mit vier Zonen, Transportroboter tauscht die Rollwagen |
| Ü | Verschieberegalanlage: Regale fahren zur Seite und öffnen die gewünschte Gasse |
| Y | Folienwickler an H01, H02 oder H03 |
| Enter | Rundflug: 26 Einstellungen in rund vier Minuten, Pfeiltasten blättern, Esc beendet |
| . | Tageszeit und Wetter: Nachmittag, Morgen, Abend, Nachtschicht, Regen, Schneefall |
| Z | Räumlichen Ton an- und ausschalten |

Die Galerie erreicht man zu Fuss über die Treppe mit Zwischenpodest am östlichen Ende, auf der Versandseite. Am Westende steht eine alarmgesicherte Fluchttreppe. Die freie Kamera auf dem Weststeg bleibt innerhalb des Geländers. An der Versandstrecke führt eine begehbare Brücke vom grünen Fussweg über die Palettenbahn. Über die Zifferntasten gelangst du zurück in die Halle. Taste H blendet die Oberfläche aus.

### Rundgang durch den Palettenbetrieb

1. **F2** zeigt die Rückwärtsfahrt am Westhof. Zugmaschine, Auflieger und Schleppzug teilen sich den Fahrweg. Die Rampensteuerung wartet auf freien Rangierraum, gesicherten Stand, geöffnetes Tor und die Ladebrücke. Die Retourenpalette hält im Kontrollrahmen. Die Übergabe an WE 01 wartet bei belegter Strecke. Nach der Nachprüfung wird die Palette wieder verfügbar.
2. **E** führt zur Staplerentladung. Die Bewegung von Mast, Gabel, Lenkung und Ladung folgt der Fahrzeugposition. **K** zeigt die Containerentladung. Nutze **V** für die Zeit zwischen zwei Aufträgen.
3. **J** begleitet die Kommissionierung an den bereitgestellten Paletten. Vier Sauger greifen den geschlossenen Behälter oder Karton von oben. Die Griffe bleiben an der Bedienerseite. Mit **Y** siehst du den separaten Weg der Vollpalette durch sechs Wicklungen. Die Folie bleibt bis zur Abfahrt auf der Palette.
4. **O** folgt einer Sendung, **F4** bleibt an WA 03. Je Auftrag reserviert die Steuerung Platz für eine Vollpalette oder vier einzelne Ladeeinheiten. Zuerst werden die vorderen Plätze im Auflieger gefüllt. Bei Platzmangel oder nach einer Wartezeit schliessen die Tore und das Fahrzeug fährt mit der Ladung ins Speditionsgebäude. Beim Fahrzeugwechsel stauen sich Sendungen in den reservierten Pufferplätzen.
5. Drücke zweimal **8**. Auf der zweiten Monitorreihe siehst du die aktiven Palettenplätze, offene Aufträge, Retouren und den Ladeplan des Versandfahrzeugs. Farben markieren die tatsächliche Belegung. Die Zeit ist Simulationszeit.

### Selbst bedienen

In Reichweite eines Bedienelements erscheint ein Knopf. **Ö**, ein Klick oder ein Tippen löst ihn aus. Am Verschieberegal öffnest du eine Gasse und quittierst einen Schutzhalt, an der Roboterzelle drückst und entriegelst du den Not-Halt, einen AMADEUS hältst du am Fahrzeug an, die Waschanlage am Schaltschrank, die Ballenpresse und die Sägelinie an ihren Bedienpulten. Am Routenzug, am Schubmaststapler, am Seitenstapler und an den FTF heisst der Knopf **Mitfahren**: Du steigst auf, schaust dich frei um und steigst mit derselben Taste oder mit WASD wieder ab. Entfernst du dich weit, geben die Mitarbeitenden Zelle und Fahrzeug wieder frei.

Der Ton ist beim Start aus. **Z** aktiviert prozedurale Motoren, Rollenbahnen, Hubgeräusche, Schritte und Warnsignale. Die Richtung folgt dem Kamerablick. Die Lautstärke hängt von der Entfernung ab. Beim Wechsel in einen inaktiven Tab wird die Wiedergabe ausgesetzt.

## FastBots beobachten

**R** zeigt die Einfahrt im Halbkreis, die Aufnahme, die Fahrt und den Ausfahrbogen. Die fünf silbernen Finger der Übergabestation greifen in die Zwischenräume der sechs Hubrippen. Der Bot hebt den Behälter an, fährt vorwärts aus der Station und senkt die Last für den Transport etwas ab. Vor der Abgabe hebt er den Tisch wieder an. Während sich der Tisch zwischen den Fingern absenkt, übernimmt die Station den Behälter. Der leere FastBot fährt unter dem Band hindurch und kehrt in einem Halbkreis zur parallelen Rückspur zurück. Der modellierte Radius beträgt 1,02 m.

**2** bringt dich zu Fuss ins Fahrfeld. Kreuze mit WASD den Weg eines heranfahrenden Bots. Bei Annäherung bremst er, die Lichtpunkte am Boden wechseln auf Orange. Nach sechs Sekunden im Fahrweg erscheint ein Hinweis, weil ein Stau die ganze Anlage aufhält. Bleibst du im Weg, wartet der Bot mit seiner Ladung. Nach dem Freigeben des Weges fährt er nach einer kurzen Wartezeit wieder an. Auf der Galerie und in der Verfolgerkamera löst die virtuelle Kamera keinen Personenstopp aus.

Die 36 Fahrzeuge haben getrennte Fahrzeiten. Auf überlappenden Wegen warten auch nachfolgende Fahrzeuge. Bei einer langen Blockade kann der gemeinsame Anlagentakt anhalten, sobald kein freies Übergabefenster mehr übrig ist. Die Anzeige meldet dann «Rückstau». Die Fahrzeuge prüfen weiter, ob der Weg frei ist. Die Demo berechnet keine alternativen Fahrwege. Abstände, Reaktionszeiten und Lichtsignale sind für den Rundgang gewählt. Sie sind keine technischen Schutzfeldangaben des Herstellers.

## Einen Auftrag verfolgen

**E** folgt einer LKW-Palette an WE 01 bis 03. Der Stapler fährt über die Ladebrücke in den Auflieger, hebt die vorderste Palette an, setzt zurück, wendet und stellt sie auf die Rollenbahn. **K** zeigt die Containerentladung an WE 04 bis 06: Eine Person nimmt die Ladeeinheiten einzeln aus der Wand und legt sie auf den Teleskopförderer, der dem Stapel nachfährt. Zwischen zwei Aufträgen wartet die Kamera auf die nächste Palette. Das Auftragsfenster zeigt, wann der nächste Auftrag fällig ist. **Zeitraffer 8×** überbrückt die Pause und schaltet danach auf das vorherige Tempo zurück. **V** wechselt das Tempo von Hand.

**I** wählt eine Palette aus dem automatischen Hochregallager. **J** zeigt die Kommissionierung an den bereitgestellten Paletten. Ein weiterer Tastendruck wechselt zur nächsten der vier Ladeeinheiten. Mit **O** kannst du eine Sendung bis zur Verladung verfolgen. Über die Schaltflächen im Auftragsfenster wechselst du zwischen den verfügbaren Ansichten. **T** oder das Kreuz im Auftragsfenster beendet die Verfolgung. **G** oder Ziehen mit der Maus gibt die Kamera frei, ein einfacher Klick nicht. Am Ziel führt derselbe Knopf zum nächsten Auftrag.

Im Norden der Halle stehen H01 bis H03 für das Hochregallager und M01 bis M03 für das bedienergeführte Schmalganglager. Verschiedene Warenströme nutzen WE 01 bis WE 06 und denselben Ausgang WA 03. Die sechs Gassen verwalten je zwölf aktive Palettenplätze, davon einen gesperrten. Die übrigen Regalfüllungen stellen ruhenden Reservebestand dar. In jeder Gasse erzeugt der Bestand unter zwei verfügbaren oder nachbestellten Paletten je Artikel einen Nachschubauftrag. Nach der Eingangskontrolle gelangen ausgewählte Paletten zur Nachprüfung auf einen separaten Sperrplatz. Die Zuordnung zur Nachprüfung ist vorgegeben.

Für den Versand reserviert die Anlage die älteste verfügbare Palette des angeforderten Artikels. H01 bis H03 liefern Vollpaletten. In M01 bis M03 versorgen Schmalgangstapler über eine Rollenbahn je drei Pickplätze. Die Person läuft mit ihrem Wagen zum angezeigten Platz und setzt vier Ladeeinheiten vom Drehtisch um. M01 und M03 verwenden Pickwagen für geschlossene Behälter, M02 einen angetriebenen Hubwagen mit Rollenaufsatz für Kartons. An der Packstation folgen Sichtkontrolle, Scan und Versandetikett. Bei belegter Sammelstrecke wartet die Sendung im Versandpuffer.

Die 18 Holzpaletten aus den manuellen Gassen fahren unter den Pickplätzen zurück zur Containerentladung. Der Portalgreifer setzt die ankommenden Behälter oder Kartons auf die Leerpalette. Die Paletten-ID bleibt über den Wechsel des Nachschubauftrags erhalten. Die Auftragsansicht bietet getrennte Kameras für die zurücklaufende Palette und die ausgehende Ware. Der gelbe Pfad in der Karte markiert den Rückweg.

38 Figuren arbeiten im Materialfluss: an 12 Advanced Pick Stations, auf drei Schmalgangstaplern und drei Entladestaplern, zwei beim Beladen an WA 09 und 11, drei beim Entladen der Container, an drei mobilen Pickplätzen und drei Kontrollplätzen. Dazu kommen zwei Kommissionierende im Kleinteilelager, zwei Staplerfahrende, zwei Personen für Rollbehälter, je eine für die Tourenrutschen und den Deckelnachschub sowie eine in der Werkstatt. An den Zusatzstationen wie Waschanlage, Ballenpresse, Langgutlager oder Qualitätsprüfung arbeiten weitere Personen. Die vier Grundfiguren verwenden jeweils 55 Knochen. Die Gelenke folgen den Kontaktpunkten an den Geräten. Die übrigen Bewegungen beruhen auf vorgegebenen Fahrwegen und Bewegungsprofilen.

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

1. An WE 07 bis 09 fördern die angedockten Auflieger Paletten mit je 32 Artikeln zur Umpackstation. Der Greifer setzt jeden Artikel in einen zurückgekehrten Mehrwegbehälter. Die frei gewordene Holzpalette fährt über die Hochbahn zum Palettierroboter.
2. Ein Heber am hinteren Gassenende übergibt den Behälter an ein Shuttle. Das Shuttle stellt ihn ins reservierte Fach und holt ihn nach 54,5 Sekunden wieder ab. Pro Gasse sind vier Ebenen mit je zwei Wechselplätzen für diese Aufträge vorgesehen.
3. Der vordere Heber dreht den Behälter längs zur Fahrtrichtung und senkt ihn auf die Übergabebahn. Einer von 36 FastBots bringt ihn zur zugeordneten Pick Station. Dort dreht ein Drehteller den Behälter wieder quer.
4. An der oberen Position kippt der Behälter zum Bediener. Eine erhöhte Einlage bringt das leichte, abwurffähige Produkt zur Vorderkante. Die Person hebt es mit beiden Händen über den Rand, macht einen Seitschritt und lässt es in den darunterstehenden Karton fallen. Für einen Auftrag mit zwei oder drei Positionen bleibt der Karton offen, während weitere Behälter eintreffen. Gezeigt wird je Behälter der letzte Griff: Jeder verfolgte Behälter enthält genau einen Artikel und fährt danach leer zurück. Im Regelbetrieb gehen angebrochene Behälter wieder ins Flexi. Der leere Behälter fährt per Heber und Hochbahn zurück zur Leerkontrolle und anschliessend zu einer der drei Umpackstationen. Jeder der 227 Behälter hat eine feste ID.
5. Erst der vollständige Karton erreicht über eine Hochbahn eine von vier Packlinien. Eine zusätzliche Prüfung kann vier oder acht Sekunden dauern. Nachfolgende Kartons warten an bis zu drei Pufferplätzen, bis die nächste Position frei ist. Die Kartons bekommen einen Deckel mit Versandetikett und fahren in reservierten Zeitfenstern zur Sortierung.
6. Einzelpakete fahren zu WA 09 oder 11. Ein Viertel der Aufträge von Packlinie 3 verlässt den Sorter vorher über vier Tourenrutschen und wird von Hand in Rollbehälter geladen (siehe Nebenflächen). An den Toren mit Förderstrecke (WE 04 bis 09, WA 09 bis 11) endet der feste Teil vor der Ladebrücke. Von dort reicht bei Paketen und Behältern ein dreistufiger Teleskopförderer mit Gurt ins Fahrzeug, bei Paletten ein angetriebenes Rollenbett auf Laufrollen als automatisches Be- und Entladesystem. An WA 09 und 11 nimmt je eine Person jedes Paket vom Gurt und stapelt es zu Wänden, der Förderer weicht dabei Wand um Wand zurück. Ist das Fahrzeug voll oder leer, fährt der Förderer ein, das Tor schliesst, und ein anderes Fahrzeug dockt an. Pakete warten so lange auf der Strecke. Bei Palettenaufträgen setzt einer der drei aktiven Roboter vier Kartons auf eine Palette. An der gemeinsamen Umreifungsstation hält sie zweimal und bekommt zwei Bänder. Danach fährt sie zusammen mit den Kartons in den Auflieger an WA 10 und rückt dort bis an die letzte Palette auf. An Rechtecken der Fördertechnik übernimmt ein Riemenumsetzer den Behälter oder Karton quer.

## Modellumfang

Die durchgehende Halle misst 160 × 228 m bei 20 m Höhe. Der Wareneingang liegt mit elf Toren im Westen, der Versand mit zwölf Toren im Osten. Von Nord nach Süd folgen das Palettenlager, zwölf Flexi-Gassen, das FastBots-Feld, die Pick Stations mit dem Leitstand auf der Galerieebene darüber, Verpackung und Palettierung. Neben den Flexi-Gassen liegen das Kleinteilelager mit Vertikalliften, Leerbehälter und Leerpaletten, im Süden Packmittel, Batterieladestation und Werkstatt. Auch diese Nebenflächen haben einen eigenen Materialfluss (siehe unten). Layout, Abmessungen und Takte sind für die Demo entworfen. Exyz, die bedienergeführten Fahrzeuge und die Deckelmaschine mit vorgeformten Stülpdeckeln sind eigene Annäherungen. Der Palettenbereich hat einen eigenen Bestandskreislauf. Die Behälteranlage mit Flexi, FastBots und APS hat ihren eigenen Wareneingang und die Versandtore WA 08 bis WA 11. Es gibt keine Umpackverbindung zwischen den beiden Systemen. Die ersten vier Leitstandmonitore betreffen die Behälteranlage. Ihre Balken zeigen die letzten 60 Simulationssekunden in Fünf-Sekunden-Intervallen.

Senkrechtförderer haben Schutzgitter bis 2,3 m, an den Packlinien mit Lichtvorhang an der Einlauföffnung. Die abgehängten Kartonstrecken haben Führungsleisten und, wo sie über Arbeitsplätze und Wege führen, ein Auffangblech. Not-Halt-Leinen enden vor jeder Einmündung. `guides()` in `warehouse.js` setzt Leisten und Leinen aus der Liste aller Förderstrecken, damit neue Einmündungen automatisch frei bleiben. Etiketten tragen eine von 32 Nummern aus einem gemeinsamen Bild. Die Anlagenuhr startet um 13:15 Uhr.

### Waren, Personen und Einrichtung

- **Waren:** In den Reserveregalen, im Palettenlager und auf Stellplätzen stehen sechzehn Ladungsarten: Kartons in fünf Ausführungen, Säcke, Kästen, Getränke, gewickelte Paletten, Fässer, Eimer, Papierrollen, Reifen, Oktabins, IBC und Gitterboxen. An den Pick Stations gibt es acht Artikelformen, alle mit demselben Griffmass.
- **Personen:** Jede Person hat eigene Statur, Hautfarbe, Frisur, Kleidung und Kopfbedeckung. Zwei gehen auf dem grünen Fussweg, eine zählt den Bestand in den Reserveregalen, eine Führung zeigt drei Gästen die Halle.
- **Pausenbereich und Konfektionierung** liegen südlich des Kleinteilelagers. Dort werden Verkaufsdisplays gebaut. Eine Reinigungsmaschine fährt ihre Bahnen und wartet, wenn jemand im Weg steht.
- **Routenzug:** Ein Schlepper mit zwei Rollenbahn-Anhängern pendelt zwischen Nachschub und Konfektionierung. Volle Behälter rollen über eine Klappe auf den ersten Anhänger, leere kommen auf dem zweiten zurück. An beiden Haltestellen setzt eine Person die Behälter um. Gefüllt und geleert werden sie im verdeckten Teil des Regals.
- **Piece Picking:** Ein sechsachsiger Roboter mit Sauggreifer legt elf Artikel einzeln von einem Behälter in den anderen und danach wieder zurück. Weil es ein Dauertest ist, bleibt der Bestand in der Zelle. Er schafft rund 550 Griffe pro Stunde, etwa jeder zwanzigste sitzt erst im zweiten Anlauf. Der Bildschirm zeigt die Lage der tatsächlich noch vorhandenen Artikel. Die Zelle ist frei gestaltet und kein Nachbau eines bestimmten SSI-Produkts.
- **Tiefkühllager:** Eine begehbare Zelle mit Schnelllauftor, das sich beim Nähern öffnet. Eine Person in Kälteschutzkleidung lagert je Runde acht Kartons ein, entnimmt acht andere, zieht die Thermohaube über den Wagen und wärmt sich draussen auf (im Zeitraffer). Bei offenem Tor steigt die Temperatur auf der Anzeige. Dieselben 44 Kartons laufen im Kreis; eine Kälteschleuse vor dem Tor ist nicht gebaut, dort hängt nur ein Luftschleier.
- **Schwerteile:** Ein freistehender Brückenkran (3,2 t) trägt fünf Schwerteile zur Bodenwaage und stellt sie auf einen freien Platz zurück (Inventurwägung). Ein Kranführer schlägt an jeder Ecke eine Kette an, hält Abstand und folgt der Last. Die Last pendelt gedämpft. Wer der hängenden Last zu nahe kommt, hält den Kran an.
- **Staplerschulung:** Eine Person übt die Achterfahrt um Pylonen, zuerst leer, dann mit einer Übungslast. Ein Ausbilder und zwei Teilnehmende sehen zu. Der Stapler hält, wenn jemand in seinem Weg steht.
- **Langgutlager:** Ein Vierwege-Seitenstapler holt Stangen von sechs Metern Länge aus dem Kragarmregal und legt sie auf den Sägetisch. Die Säge schneidet vier Stücke zu 1,45 m, eine Person belädt damit die Wagen. Nachschub und Abholung sind nicht zu sehen: Regal und Wagen wechseln ihren Bestand, wenn du weit weg bist.
- **Ballenpresse:** Leere Kartons vom Umpackplatz WE 09 rutschen in Sammelwagen. Eine Person tauscht die Wagen, füllt die Presse und bindet nach 120 Bögen einen Ballen ab. Abwärts fährt der Stempel nur bei geschlossener Klappe und Tür. Die Abholung der Ballen ist nicht zu sehen: Das Lager leert sich, wenn du weit weg bist.
- **Behälterwaschanlage:** Eine Person setzt verschmutzte Behälter kopfüber auf das Band. Der Tunnel wäscht vor, wäscht, spült und bläst ab. Am Auslauf stapelt eine zweite Person die sauberen Behälter. Ein flacher Transportroboter unterfährt die Rollwagen und tauscht sie im Behälterpool. 40 Behälter laufen im Kreis, rund 270 pro Stunde. Rote Wagen tragen nur verschmutzte, grüne nur saubere Behälter. Hinter dem geschlossenen Tor des Pools werden saubere Behälter wieder zu verschmutzten.
- **Verschieberegal:** Sechs doppelseitige Regale teilen sich eine einzige Gasse. Die vier mittleren fahren auf Bodenschienen, höchstens 8,5 cm pro Sekunde. Eine Person lagert Behälter zwischen den Gassen um. Betritt jemand während der Fahrt die Gasse, halten alle Regale an und fahren erst nach dem Quittieren weiter.
- **Qualitätsprüfung mit FTF:** Zwei fahrerlose Hochhubwagen nach dem Vorbild des AMADEUS classic von DS AUTOMOTION versorgen einen Prüfplatz. Fahrzeug 01 holt die Palette, deren Prüfung am längsten zurückliegt. Eine Rollenbahn bringt sie durch das Prüfportal, eine Person scannt, erfasst und beklebt sie. Fahrzeug 02 lagert sie als «freigegeben» oder getrennt davon als «gesperrt» wieder ein. Elf Paletten wechseln zwischen 18 Plätzen. In der Regalgasse fährt immer nur ein Fahrzeug, vor Personen halten beide an.
- **Schubmaststapler:** Er bringt Paletten vom Übergabeplatz ins Reserveregal und holt andere heraus. Vier Paletten wechseln dabei zwischen sechs Fächern.
- **Taschensorter:** 540 Träger hängen an einer Förderstrecke mit fünf parallelen Pufferbahnen. Sechs Träger bilden einen Auftrag. Weichen leiten jeden Auftrag in eine Bahn, dort stehen die Taschen dicht gestaut, bis der Auftrag abgerufen wird, und zwar in anderer Reihenfolge als beim Einlauf. Zwei Personen füllen Taschen, zwei entnehmen die Artikel. Jeder sechste Träger ist ein Kleidungsstück am Bügel.
- **Inventurdrohne:** Sie fliegt die Rückseite des Reserveregals ab, liest 36 Platzetiketten und lädt danach auf ihrem Landeplatz. Die Zone ist mit einer Kette abgesperrt.
- **Packtische** sind je nach Linie anders ausgestattet: Klebeband, Etikettendrucker und Scanner, Polstermaterial oder Paketwaage.
- **Wartung und Warenannahme:** Hubarbeitsbühne mit Absperrung, Annahmepult mit nummerierten Stellplätzen, Entsorgungswagen.
- **Aussen:** Personalparkplatz im Westhof, Raucherbereich mit Fahrradständer, Mulde, Strassenverkehr und Sattelzüge in verschiedenen Farben.
- **Hofdienst:** Eine Kehrmaschine fährt ihre Runde im Westhof. Bei Schneefall trägt sie Räumschild und Streuer und hält eine Spur frei. Vor Besuchenden hält sie an.
- **Licht und Wetter:** Sechs Stimmungen mit eigenem Himmel, eigener Beleuchtung und angepasster Uhrzeit auf den Anzeigen. Bei Regen spiegelt der Hof, bei Schneefall sind die Bäume kahl und die Fahrspuren matschig. Bei Dunkelheit fahren Autos, Lastwagen und Hoffahrzeuge mit Licht.

Diese Einrichtung dient dem Rundgang. Displays, Reserveregal, Routenzug, Taschensorter, Piece Picking, Verschieberegal, Qualitätsprüfung, Waschanlage, Ballenpresse, Langgutlager, Tiefkühllager, Schwerteile und Staplerschulung haben eigene Kreisläufe und sind nicht mit den gezählten Aufträgen verbunden. Der Taschensorter ruft die Bahnen in einem festen Muster ab, nicht nach echten Aufträgen, und hat keine Umlaufstrecke für nicht zugeordnete Taschen.

### Materialfluss der Nebenflächen

`ancillary.js` führt Buch über jeden Behälter, jede Palette, jeden Rollbehälter und jeden Deckelbund. `annex.js` zeigt genau diesen Zustand.

- **Kleinteile:** Zwei Personen holen je vier Leerbehälter, sammeln Artikel an Vertikallift und Fachbodenregal und setzen die Behälter auf Palette oder Rollbehälter ab. Der Lift tauscht dabei das Tablar.
- **Versandpuffer:** Volle Paletten fährt Stapler 1 in die Tourengassen, Rollbehälter werden von Hand geschoben. Ist eine Tour vollständig, wird sie an WA 07 (Paletten) oder WA 08 (Rollbehälter) verladen.
- **Tourenrutschen:** An jeder Rutsche hebt ein Riemenumsetzer den Karton vom Sorter ab. Er rutscht auf eine Rollenbahn und staut sich vor dem Anschlag. Jede Rutsche sammelt einen Stopp der Tour. Eine Person stapelt die Kartons in vier Rollbehälter mit je zwölf Plätzen. Ab 42 Kartons, oder wenn vor einem vollen Behälter mehr als zwei warten, ist die Tour bereit. Eine zweite Person sichert und verlädt sie an WA 08 und stellt leere Rollbehälter bereit. Ab der Rutsche wird jeder Karton bis in den Auflieger gezählt. Ist eine Rutsche voll, laufen weitere Kartons im Sorter um; diese Runde ist nicht dargestellt.
- **Übergänge:** Zwei begehbare Treppen führen in der Palettenhalle über die Sammelstrecke zu den Stellplätzen am Osttor. Eine dritte quert in der Haupthalle die Palettenstrecke.
- **Leergut:** Die Auflieger bringen Leerbehälter, Leerpaletten und leere Rollbehälter zurück. Sie versorgen wieder die Kommissionierung.
- **Packmittel:** Deckelzuschnitte kommen an WE 15 an, liegen in vier Blockgassen und werden an die vier Packlinien gestellt. Jeder verschlossene Karton der Behälteranlage verbraucht einen Zuschnitt. Nachgefüllt wird von Hand in Bunden zu 40 Stück.
- **Laden und Werkstatt:** Beide Stapler laden nach Akkustand. FastBot 270 fährt regelmässig zur Wartung auf die Hebebühne und zurück.

Jedes Fahrzeug reserviert seinen Weg vor der Abfahrt und wartet, solange er belegt ist. Vor Besuchenden hält es an. Eine Tour umfasst in der Demo nur vier Ladungsträger, dann wechselt der Auflieger. In Wirklichkeit fasst er rund 33 Paletten oder 45 Rollbehälter. Vereinfacht sind der Aufliegerwechsel (hinter geschlossenem Tor), Akkuverbrauch und Ladezeit (gerafft), das Aufrichten der Deckel und der Regalbestand, der nicht mitgezählt wird. Weitere geparkte Stapler und Reservepaletten bleiben stehen, ebenso die angelieferten Maschinenteile auf der Montagefläche neben dem Taschensorter.

Rangieren und Fahrzeugwechsel sind an R01 und WA 03 simuliert. An WA 07, WA 08 und WE 15 wechselt der Auflieger hinter geschlossenem Tor. An WE 01 bis 09 und WA 09 bis 11 leert oder füllt sich das Fahrzeug sichtbar Stück für Stück und wird danach getauscht, ebenfalls hinter geschlossenem Tor. An den Toren WE 01 bis 09 fasst ein Fahrzeug in der Demo weniger als in Wirklichkeit. Der externe Transport hinter den Nachbargebäuden ist nicht abgebildet. Die Ballen der Presse, die Wagen und das Material des Langgutlagers werden abgeholt oder ergänzt, wenn niemand in der Nähe ist. Die Prüfentscheidung an R01 ist vorgegeben. Das Schleppzuggespann im Hof hat eine eigene Umlaufstrecke. Die Leerpaletten der manuellen Gassen bleiben in der Halle. Je acht Behälter ergeben pro Gasse vier Aufträge mit jeweils einem bis drei Artikeln. Die Reihenfolge der Auftragsgrössen unterscheidet sich zwischen den Gassen. Jede Position behält ihr eigenes 3D-Objekt und einen festen Platz im gemeinsamen Karton. Speicherplätze werden erst nach der Ausfahrt wiederverwendet.

Die Demo wiederholt ein Auftragsmuster von 96 Sekunden. Sie berechnet vor dem Start die Wartezeiten, Belegung der Förderplätze und Übergaben aus der Reihenfolge der Kartons und der Dauer der Prüfungen. Die Kontrollwägung ist als zusätzlicher Zeitbedarf modelliert. Die Anlage simuliert weder Messfehler noch spontane Ausfälle. Kartonrohlinge kommen aus lokalen Magazinen. Nicht enthalten sind deren Nachversorgung und eine Anbindung an eine echte Lagerverwaltung. Die Eingangspaletten an WE 07 bis 09 sind Mischpaletten mit 32 Artikeln. Die Demo ist keine validierte Durchsatzplanung.

Im Palettenlager begrenzen Nennfahrt und Beschleunigung jede Bewegung: Regalbediengerät 4 m/s und 0,8 m/s², Schmalgangstapler 2,8 m/s und 0,6 m/s², Palettenförderer rund 1 m/s, Folienwickler höchstens 13 Umdrehungen pro Minute. Das ergibt etwa 90 Paletten pro Stunde. Gerafft bleiben die Standzeit des Aufliegers an WA 03 (einreihig beladen, wie ein Pendelverkehr zur Spedition) und die Rückwärtsfahrten. An R01 bringt jeder LKW nur eine Palette. Die Behälterförderer laufen auf den Verteilstrecken mit 3,15 m/s, und die FastBots nehmen Kurven beladen mit 2,5 m/s. Beides ist schneller als üblich und folgt aus dem Takt von zwölf Sekunden pro Gasse. Die 36 FastBots im Umlauf laden in der Demo nicht nach. Fluchttüren, Fluchttreppe, Regalsprinkler und Schutzzäune sind dargestellt, ersetzen aber kein Brandschutz-, Flucht- oder Sicherheitskonzept.

## Quellen

- Produktlogo und Referenzfotos von SSI SCHÄFER für [SSI Flexi](https://www.ssi-schaefer.com/de-ch/produkte/lagerung/automatisierte-lagerung/lagermaschinen/ssi-flexi-1123930), [FastBots](https://www.ssi-schaefer.com/de-ch/produkte/foerdern-transportieren/fastbots-solution) und [Advanced Pick Station](https://www.ssi-schaefer.com/de-de/produkte/kommissionierung-handling/halbautomatische-kommissionierung/advanced-pick-station-1027644).
- [SSI Exyz von SSI SCHÄFER](https://www.ssi-schaefer.com/de-de/produkte/lagerung/automatisierte-lagerung/automatisierte-lagersysteme-fuer-paletten/regalbediengeraet-ssi-exyz-1026848) als Grundlage für die automatische Palettenlagerung. Der verlinkte YouTube-Film war nicht abrufbar.
- [AMADEUS von DS AUTOMOTION](https://www.ds-automotion.com/en-us/vehicles/vehicles-for-transport-solutions/amadeus/) als Vorlage für Form, Farben und Bauart des fahrerlosen Hochhubwagens. Die Masse 2,21 × 0,95 × 2,36 m nennt [mobile-robots.com](https://www.mobile-robots.com/?p=289), bis 1,8 m/s und 2,8 m Hub nennt [SSI SCHÄFER](https://www.ssi-schaefer.com/fi-fi/products/conveying-transport/autimaattitrukit-ja-mobiilirobotit/industrial-robots-for-pallets-and-large-load-carriers/autonomous-high-lift-truck-amadeus-). Die Geometrie ist nach Ansichten nachgebaut, keine Herstellerdaten.
- Der Film zur Advanced Pick Station zeigt bei 00:25 bis 00:28 den einhändigen Griff (die Demo zeigt abweichend davon einen beidhändigen Griff mit Seitschritt) und bei 00:35 bis 00:38 die Körperhaltung bei der Entnahme abwurffähiger Artikel.
- Für die Finger, Bandneigung und Unterfahrt wurden die Ansichten im FastBots-Film bei 01:04 bis 01:06 sowie 01:10 bis 01:16 herangezogen.
- Im bereitgestellten FastBots-Film zeigen 00:59 bis 01:06 das Gehäuse und die Abgabe, 01:14 bis 01:16 die Übergabefinger und 01:32 bis 01:39 reale Fahrten an den Förderenden. Die Geometrie ist anhand dieser Ansichten modelliert.
- [Smooth Concrete Floor](https://polyhaven.com/a/smooth_concrete_floor) von Dimitrios Savva, Poly Haven, CC0. Die Diffus- und Rauheitskarten sind in concrete.json aufbereitet.
- Figuren aus [MakeHuman](https://download.makehumancommunity.org/mpfb/faq/is_it_really_free.html). Körper-, Rig-, Bekleidungs- und Texturdaten stammen aus dem [Datenbestand von VRM Avatar Maker](https://github.com/ffunch/vrm-avatar-maker/tree/1435345c66da752e0e7a3b6cbae2c09bb1766c98), CC0. Arbeitskleidung, Helm, Bewegungssteuerung und Geräte sind für die Demo angepasst.
- [Poly Haven](https://polyhaven.com/) liefert die CC0-Oberflächen [Hallenboden](https://polyhaven.com/a/hangar_concrete_floor), [Asphalt](https://polyhaven.com/a/clean_asphalt) und [Sperrholz](https://polyhaven.com/a/plywood). Himmel, Bäume, Asphalt und Pfützen werden zur Laufzeit berechnet.
- [Karton](https://ambientcg.com/view?id=Cardboard004), [Metall](https://ambientcg.com/view?id=Metal009) und [gebürstetes Metall](https://ambientcg.com/view?id=Metal049B) von ambientCG, CC0.
- [Three.js](https://threejs.org), MIT. Die Laufzeitbibliothek ist lokal eingebunden.

## Entwicklung

`stock.js` verwaltet Bestände und Reservierungen. `wing.js` setzt sie im erweiterten Hallenbereich um. `node stock-test.cjs` prüft 15 Minuten Betrieb in Schritten von 50 Millisekunden. `mechanics.cjs` prüft die Abstände der Arbeitsbewegungen an der APS und wird von `test.cjs` ausgeführt. Weitere Tests prüfen die Gabelhöhe, das Absetzen auf den Rollen, den Freiraum der gedrehten Kartons und die Identität von Behältern und Paletten beim Auftragswechsel. `node coplanar.cjs` meldet mögliche Überlagerungen verschiedenfarbiger achsenparalleler Flächen statischer Quader.

Die Blender-Dateien `studio/Schicht.blend` und `studio/Flurfoerderzeuge.blend` enthalten geriggte Personen sowie Fahrzeugteile. Für die Runtime werden sie aus den Quelldaten mit `studio/crew.py` und `studio/machines.py` erzeugt. Die Bewegung wird im Browser berechnet. Das Skript `npm run studio` erzeugt die Blender-Dateien, komprimierten Geometriedaten, Texturpakete und die HTML-Datei neu. Vor manueller Bearbeitung eine Kopie anlegen, da der Export die generierten Dateien ersetzt. `studio/compile.ps1` nutzt die portable Installation von Blender 4.5.10 unter `%LOCALAPPDATA%\ssi-studio` oder einen per Parameter `-BlenderPath` gewählten Pfad. Der normale HTML-Build verwendet die bereits exportierten Daten.

`rig-test.cjs`, `driving-test.cjs` und `handling-test.cjs` prüfen verformte 3D-Modelle bei Greif- und Lenkbewegungen. Die Tests lassen wenige Millimeter für den Kontakt der Handschuhe zu. `ftf-test.cjs` prüft drei Stunden Betrieb der fahrerlosen Hochhubwagen: Abstände, Plätze, Tempo und Halt vor Personen. `pickcell-test.cjs` prüft zwei Stunden Einzelstück-Griffe: Bestand, Reichweite, Gelenktempo und freie Behälterränder. `mobilerack-test.cjs` prüft drei Stunden Verschieberegal: Abstände, Bestand und Stillstand, sobald jemand in der Gasse steht. `washer-test.cjs` prüft zwei Stunden Waschanlage: Bestand, Abstände, Tor und Halt vor Personen. `training-test.cjs` prüft drei Stunden Staplerschulung: Fahrspur, Pylonen, Personen und Übungslast. `heavylift-test.cjs` prüft drei Stunden Kranbetrieb: Plätze, Abstand des Kranführers, Pendeln und Halt. `freezer-test.cjs` prüft drei Stunden Tiefkühllager: Kartons, Plätze, Tor und Wege. `longgoods-test.cjs` prüft drei Stunden Langgut: Stangen, Zuschnitte und Abstände. `baler-test.cjs` prüft drei Stunden Kartonkreislauf: jeden Bogen, Abstände und Verriegelung der Presse. `yard-test.cjs` und `dispatch-test.cjs` prüfen je 20 simulierte Minuten in 50-ms-Schritten, darunter Wartezeiten, Verriegelungen, Ladungsabstände und Übergänge. `ancillary-test.cjs` prüft 40 Minuten Nebenflächen: Bestand, Abstände, Wartezeiten und Deckelvorrat. `supply-test.cjs` prüft Schubmaststapler, Routenzug, Taschensorter, Hofdienst und Drohne: nichts geht verloren, springt oder stösst an. `conveyor-test.cjs` prüft Kettenumsetzer und Folienverlauf. `audio-test.cjs` rendert Stereo-Prüfsignale und prüft Ereignisse der Simulation.

Für den Palettenbereich erzeugt `$env:STOCK=1; node render.cjs yard-182 truck-207 wrap-240 yard-258 shipping-268` in PowerShell Ansichten der neuen Abläufe. Der Bestand startet mit einer Vorlaufzeit von 182 Simulationssekunden.

Nach `npm ci` erzeugt `npm run build` die eigenständige HTML-Datei. `flow.js` enthält die Fahrpläne und Bewegungsprofile. `plan.js` hält den Grundriss: Hallen- und Hofgrenzen, Tore und die Lage des Leitstands. `support.js` baut die Einrichtung der Nebenflächen und die Gebrauchsspuren am Boden, `ancillary.js` steuert deren Materialfluss, `annex.js` stellt ihn dar. `warehouse.js` baut die Halle und verknüpft die 3D-Objekte mit den Aufträgen. `landscape.js` enthält Himmel und Bepflanzung, `forecourt.js` den Aussenbereich mit Fahrbahn und Gegengebäude, `palletizer.js` den Palettierroboter, `leitstand.js` den Leitstand und `quality.js` die Qualitätsstufen. `goods.js` enthält die Ladungsarten, `extras.js` Pausenbereich, Konfektionierung, Reinigungsmaschine, Fussgänger und Autos. `reachtruck.js`, `routetrain.js` und `carrier.js` enthalten Schubmaststapler, Routenzug und Taschensorter, `service.js` Hofdienst und Inventurdrohne. Je eine Datei haben auch `amadeus.js`, `pickcell.js`, `mobilerack.js`, `washer.js`, `baler.js`, `longgoods.js` , `freezer.js`, `heavylift.js` und `training.js`: Ablauf zuerst, 3D-Modell danach. Weiter enthalten `tour.js` die Einstellungen des Rundflugs, `operate.js` die Bedienung durch Besuchende, `ride.js` das Mitfahren, `insight.js` die Kennzahlen, `daytime.js` die Tageszeiten und das Wetter.

### Laden, Leistung und mobile Geräte

`npm run build` packt Code, Modelle und Bilder gzip-komprimiert in eine einzige HTML-Datei (rund 12,8 MB). Fotos und Reliefs werden dabei als WebP gespeichert, die Quelldaten in `studio/` bleiben unverändert. Der Ladebalken zeigt echten Fortschritt: geladene Teile der Datei, Entpacken, Aufbau der Bereiche (`//@step` in `warehouse.js`) und übersetzte Shader. Nötig ist ein Browser mit WebGL 2 und `DecompressionStream` (Chrome/Edge 80, Safari 16.4, Firefox 113 oder neuer).

Handys und Tablets starten mit der Stufe „Sparsam“ und steigen höchstens bis „Mittel“. Linker Daumen: gehen, rechter Daumen: umsehen. Knöpfe oben rechts: Pause, Tempo, Hallenplan, Menü (mit Ton und Grafikstufe). Beim Verfolgen löst erst ein Ziehen die Kamera, „Kamera folgen“ schliesst sie wieder an. Im Hallenplan führt ein Tippen oder Klicken auf eine Nummer direkt dorthin.

Pro Bild werden nur Teile neu berechnet, die sich bewegt haben. Reine Positionsgruppen liegen in flachen Zahlenfeldern (`loose` in `warehouse.js`) und werden vom Renderer nicht mehr besucht. Ladungen und Personen haben je eine einfache Ausführung für die Ferne. Personen ausserhalb des Bildes werden nicht gezeichnet.

### Bildberechnung

`lighting.js` nimmt beim Start Halle, Leitstand und Hof als HDR-Rundumbilder auf und beleuchtet damit alle Oberflächen. Es werden keine fremden HDRI-Dateien geladen. Spiegelungen berücksichtigen die Raumform. Derselbe Baustein gibt jedem Material Normalen, Rauheit, gerundete Kanten und Staub in metrischem Massstab.

`post.js` enthält die Bildkette: Bewegungsvektoren, Umgebungsverdeckung, Kontaktschatten zur Sonne, Lichtschächte und Luftperspektive, zeitliche Kantenglättung, Bewegungsunschärfe, Bloom, Belichtungsanpassung und eine ACES-Filmkurve. Die Stufen Sparsam und Niedrig lassen Bewegungsunschärfe und Kontaktschatten weg.

Das Bild wird auf jeder Stufe in voller Bildschirmauflösung ausgegeben (über 2,1 Megapixeln je nach Stufe etwas darunter). Gerechnet wird ein kleineres inneres Bild, mindestens 0,8 Megapixel. Der zeitliche Filter setzt daraus über mehrere Bilder die volle Auflösung zusammen, ähnlich wie FSR 2 oder DLSS, aber ohne Zusatzbibliothek. Dafür liefern alle Stufen Bewegungsvektoren. `quality.js` unterscheidet, was bremst: Bei der Grafikkarte sinkt die innere Auflösung, beim Prozessor werden Schatten und Spiegelung seltener neu gezeichnet und Kleinteile früher ausgeblendet.

 Bei der Systemeinstellung «Bewegung reduzieren» entfällt die Unschärfe auf allen Stufen.

`loading.js` rechnet die Tore: Wer nimmt welches Paket, wo steht es in der Wand, wann wechselt das Fahrzeug. `docks.js` zeichnet es. `node loading-test.cjs` prüft, dass an den Toren kein Karton, keine Palette und keine Containerlage verschwindet oder springt.

`transit.js` führt die einzelnen Fahrzeuguhren, die Wegbelegung und den Personenstopp. `node pedestrian-test.cjs` prüft Blockaden bei Aufnahme, Fahrt und Abgabe sowie den anschliessenden Wiederanlauf. In `test.cjs` kreuzt eine Kamera mit derselben WASD-Bewegung wie im Rundgang einen beladenen Bot.

`npm test` prüft Bewegung, Objektidentität, Übergaben, Fahrzeugabstände, Kamerasteuerung und Treppe. Die Tests prüfen Positionen in Zeitschritten und vereinfachte Kollisionskörper. Der Test gegen feste Hindernisse berücksichtigt achsenparallele Quader der Halle. Diese Tests können einzelne Berührungen zwischen den Stichproben oder an komplexen Bauteilen übersehen.

`node render.cjs 2 4 6 9` erzeugt GPU-Prüfbilder ohne Bedienelemente. In PowerShell wählt `$env:FLOW=3` einen Palettenauftrag in Gasse 04. Danach erzeugt `node render.cjs in stock bot pick drop back back2 back3 seal arm out` Bilder der einzelnen Stationen. Die Auflösung lässt sich über die Umgebungsvariable `WIDTH` einstellen.

`node release-test.cjs` lädt nach dem Build das eingebettete Skript direkt aus der fertigen HTML-Datei und prüft die Bedienelemente mit einem lokalen WebGL-2-Kontext. Das ersetzt keinen Leistungstest im Zielbrowser.


