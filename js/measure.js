// Feet or meters, and the language of the main buttons. Words on the page are changed just before they are drawn, so every screen follows.
import { G } from './util.js';
const N = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? String(Math.round(v)) : String(+v.toFixed(1)), num = s => +s.replace(/,/g, '');
const len = v => v >= 1609 ? [v / 1609.34, 'mi'] : [v * 3.28084, 'ft'];
const CONV = { m: len, km: v => len(v * 1000), cm: v => [v / 2.54, 'in'], mm: v => [v / 25.4, 'in'], kg: v => [v * 2.20462, 'lb'], t: v => [v * 1.10231, 'tons'], L: v => [v * .264172, 'gal'], 'm/s': v => [v * 2.23694, 'mph'], 'km/h': v => [v * .621371, 'mph'], 'kg/m²': v => [v * .204816, 'lb/ft²'] };
// A number, perhaps a second number before it ("20 to 40 m", "4 × 6 m"), then the unit. Caliber names such as "155 mm howitzer" keep their millimeters.
const RE = /(-?\d[\d,]*(?:\.\d+)?)(?:(\s?(?:to|×|x|by|and|-|–)\s?)(\d[\d,]*(?:\.\d+)?))?\s(kg\/m²|km\/h|m\/s|km|cm|mm|kg|m|t|L)(?![\w²\/])(?!\s(?:howitzer|gun|cannon|mortar|shell|round|rocket|illum|smoke|recoilless|autocannon|grenade|launcher)s?\b)/g;
export const imperial = t => t.replace(RE, (all, a, j, b, u) => { const f = CONV[u], B = b === undefined ? null : f(num(b)), A = f(num(a)); if (!B) return `${N(A[0])} ${A[1]}`; const k = B[1] === A[1] ? A[0] : num(a) * (B[0] / num(b)); return `${N(k)}${j}${N(B[0])} ${B[1]}`; });
export const LANG = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch' };
// English | Spanish | French | German
const WORDS = `Build|Construir|Construire|Bauen
Scout|Explorar|Éclairer|Aufklären
Defend|Defender|Défendre|Verteidigen
Strike|Atacar|Frapper|Angreifen
Supply|Suministros|Logistique|Nachschub
Views|Vistas|Vues|Ansichten
Lab|Laboratorio|Labo|Labor
Menu|Menú|Menu|Menü
Pause|Pausa|Pause|Pause
Paused|En pausa|En pause|Pausiert
Resume|Reanudar|Reprendre|Weiter
Start now|Empezar ya|Commencer|Jetzt starten
Begin|Empezar|Commencer|Beginnen
Save Game|Guardar partida|Sauvegarder|Spiel speichern
Save|Guardar|Enregistrer|Speichern
Load|Cargar|Charger|Laden
Close|Cerrar|Fermer|Schließen
Close map|Cerrar mapa|Fermer la carte|Karte schließen
Undo|Deshacer|Annuler|Rückgängig
Redo|Rehacer|Rétablir|Wiederholen
Demolish|Demoler|Démolir|Abreißen
Remove|Quitar|Retirer|Entfernen
Turn|Girar|Tourner|Drehen
Mirror|Reflejar|Miroir|Spiegeln
Place|Colocar|Placer|Setzen
Done|Listo|Terminé|Fertig
Cancel|Cancelar|Annuler|Abbrechen
Walls|Muros|Murs|Mauern
Towers|Torres|Tours|Türme
Buildings|Edificios|Bâtiments|Gebäude
Structure|Estructura|Structure|Struktur
Weapons|Armas|Armes|Waffen
Sensors|Sensores|Capteurs|Sensoren
Traps|Trampas|Pièges|Fallen
Lasers|Láseres|Lasers|Laser
Obstacles|Obstáculos|Obstacles|Hindernisse
Support|Apoyo|Soutien|Unterstützung
Utilities|Servicios|Réseaux|Versorgung
Access|Accesos|Accès|Zugänge
Airfield|Aeródromo|Aérodrome|Flugplatz
Countermeasures|Contramedidas|Contre-mesures|Gegenmaßnahmen
Infantry|Infantería|Infanterie|Infanterie
Vehicles|Vehículos|Véhicules|Fahrzeuge
Drones|Drones|Drones|Drohnen
Aircraft|Aeronaves|Aéronefs|Luftfahrzeuge
Artillery|Artillería|Artillerie|Artillerie
Place pieces|Colocar piezas|Placer des pièces|Teile setzen
Dig and shape|Cavar y moldear|Creuser et modeler|Graben und formen
Day Mode|Modo día|Mode jour|Tagmodus
Always bright|Siempre claro|Toujours clair|Immer hell
Light|Luz|Lumière|Licht
Speed|Velocidad|Vitesse|Tempo
Helper|Ayudante|Assistant|Helfer
Performance|Rendimiento|Performances|Leistung
Performance and battery|Rendimiento y batería|Performances et batterie|Leistung und Akku
Battery Saver|Ahorro de batería|Économie de batterie|Energiesparen
Balanced|Equilibrado|Équilibré|Ausgewogen
Controls and comfort|Controles y comodidad|Commandes et confort|Steuerung und Komfort
Fortress desk|Mesa de la fortaleza|Bureau de la forteresse|Festungszentrale
Repair and restock|Reparar y reabastecer|Réparer et ravitailler|Reparieren und auffüllen
Gap sweep|Buscar huecos|Chercher les failles|Lücken suchen
Building timeline|Cronología de obras|Chronologie|Bauverlauf
Copy a sector|Copiar un sector|Copier un secteur|Abschnitt kopieren
Report card|Calificaciones|Bulletin|Zeugnis
Challenges|Desafíos|Défis|Herausforderungen
Victory|Victoria|Victoire|Sieg
Defeat|Derrota|Défaite|Niederlage
Play again|Jugar otra vez|Rejouer|Noch einmal
Play|Jugar|Jouer|Spielen
Restart|Reiniciar|Recommencer|Neu starten
Main menu|Menú principal|Menu principal|Hauptmenü
Fire|Fuego|Feu|Feuer
Zoom|Zoom|Zoom|Zoom
Up|Subir|Monter|Hoch
Down|Bajar|Descendre|Runter
Weapon|Arma|Arme|Waffe
Vision|Visión|Vision|Sicht
Camera|Cámara|Caméra|Kamera
Map|Mapa|Carte|Karte
Leave control|Dejar el control|Rendre les commandes|Steuerung abgeben
Take control|Tomar el control|Prendre les commandes|Steuern
Hold|Mantener|Tenir|Halten
Attack|Atacar|Attaquer|Angreifen
Move|Mover|Déplacer|Bewegen
Concrete|Hormigón|Béton|Beton
Steel|Acero|Acier|Stahl
Timber|Madera|Bois|Holz
Fuel|Combustible|Carburant|Treibstoff
Power|Energía|Énergie|Strom
Rifle squad|Escuadra de fusileros|Groupe de fusiliers|Schützengruppe
Hold the ford|Defiende el vado|Tenir le gué|Haltet die Furt
Eyes first|Primero, ojos|Voir d'abord|Erst aufklären
Creative sandbox|Modo creativo|Bac à sable|Kreativmodus
War room|Sala de guerra|Salle de guerre|Lagezentrum
Theater of war|Teatro de guerra|Théâtre de guerre|Kriegsschauplatz
Defense|Defensa|Défense|Verteidigung
Recon and assault|Reconocimiento y asalto|Reconnaissance et assaut|Aufklärung und Sturm
No limits|Sin límites|Sans limites|Ohne Grenzen
New here? Start with a lesson|¿Primera vez? Empieza con una lección|Nouveau ? Commencez par une leçon|Neu hier? Mit einer Lektion beginnen
Build the fortress. Find the enemy first. Then hold on.|Construye la fortaleza. Encuentra primero al enemigo. Luego resiste.|Bâtissez la forteresse. Trouvez l'ennemi d'abord. Puis tenez bon.|Baue die Festung. Finde den Feind zuerst. Dann halte durch.
Build your defense|Construye tu defensa|Bâtissez votre défense|Baue deine Verteidigung
Destroy the enemy command post|Destruye el puesto de mando enemigo|Détruisez le poste de commandement ennemi|Zerstöre den feindlichen Gefechtsstand
Undone|Deshecho|Annulé|Rückgängig gemacht
Autosaved|Guardado automático|Sauvegarde automatique|Automatisch gespeichert
Share|Compartir|Partager|Teilen
Settings|Ajustes|Réglages|Einstellungen
How to play|Cómo jugar|Comment jouer|Spielanleitung
Field manual|Manual de campo|Manuel de terrain|Feldhandbuch
Search everything|Buscar todo|Tout chercher|Alles durchsuchen`.split('\n').map(l => l.split('|'));
const COL = { es: 1, fr: 2, de: 3 }, dict = {}; for (const k in COL) dict[k] = new Map(WORDS.map(w => [w[0], w[COL[k]]]));
export const words = WORDS.length;
export const U = G.units_ = { imp: false, lang: 'en' };
export function say(t) { if (!t) return t; const d = dict[U.lang]; if (d) { const s = t.trim(), q = d.get(s); if (q) return t.replace(s, q); } return U.imp && /\d/.test(t) ? imperial(t) : t; }
// Text already on screen remembers what it said, so switching back and forth is exact.
const was = new WeakMap(); let ob = null;
const one = n => { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('[data-raw]')) return; const o = was.get(n), t = o && n.data === o[1] ? o[0] : n.data, s = say(t); if (s !== n.data) n.data = s; if (s !== t) was.set(n, [t, s]); else was.delete(n); };
const all = e => { if (e.nodeType === 3) return one(e); if (e.nodeType !== 1) return; const w = document.createTreeWalker(e, 4); while (w.nextNode()) one(w.currentNode); };
export function applyWords() {
  ob?.disconnect(); ob = null; document.documentElement.lang = U.lang; all(document.body); if (!U.imp && U.lang === 'en') return;
  ob = new MutationObserver(l => { for (const m of l) { if (m.type === 'characterData') one(m.target); else for (const n of m.addedNodes) all(n); } ob.takeRecords(); }); ob.observe(document.body, { childList: true, subtree: true, characterData: true });
}
// Words drawn on a canvas go through the same change.
export function patchCanvas() { const P = CanvasRenderingContext2D.prototype; for (const k of ['fillText', 'strokeText', 'measureText']) { const f = P[k]; P[k] = function (t, ...a) { return f.call(this, U.imp || U.lang !== 'en' ? say(String(t)) : t, ...a); }; } }
