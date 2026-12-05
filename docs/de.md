# Paprika

Rezepte, Menüplan und Einkaufsliste aus dem [Paprika Recipe Manager](https://www.paprikaapp.com) in Gladys. Der Dienst läuft über die Paprika-Cloud: Die Integration braucht Internet und ändert deine Daten nie (nur Lesezugriff).

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **Paprika** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffne den Reiter **Konfiguration** und fülle aus:

- **E-Mail** und **Passwort** deines Paprika-Kontos (das der Paprika-Apps; die Integration nutzt den inoffiziellen Synchronisationsdienst der Apps, da Paprika keine öffentliche API bietet);
- **Aktualisierungsintervall**: wie oft Paprika gelesen wird (mindestens 5 Minuten, standardmäßig 15).

Klicke auf **Verbindung testen**, um die Zugangsdaten zu prüfen: Die Meldung zeigt Rezepte, heutige Mahlzeiten und Artikel zum Kaufen.

## Nutzung

Füge das Gerät **Paprika** im Reiter Erkennung hinzu. Seine Funktionen:

- **Rezepte**, **Heute geplante Mahlzeiten**, **Einzukaufende Artikel**: Zähler;
- **Menü heute** und **Menü morgen**: Text mit den Namen der Mahlzeiten im Plan.

## Szenen und Dashboards

**Auslöser**

- **Mahlzeit geplant**: Eine Mahlzeit wird für heute oder später im Plan hinzugefügt. Filter nach Mahlzeit (Frühstück, Mittagessen, Abendessen, Snack). Variablen: `name`, `meal_type`, `date`.
- **Einkaufsartikel hinzugefügt**: Ein Artikel wird der Liste hinzugefügt. Variable: `name`.

Das erste Lesen nach einem Start speichert nur den aktuellen Stand: Für Vorhandenes wird kein Ereignis ausgelöst.

**Aktionen**

- **Paprika aktualisieren**: liest Paprika sofort. Ausgaben: `recipes`, `meals_today`, `groceries_to_buy`.
- **Menü abrufen**: die Mahlzeiten von heute oder morgen. Ausgaben: `menu` (Namen getrennt durch ·), `meals` (Anzahl). Praktisch, um das Menü morgens anzusagen.

**Widget**

**Paprika-Menü**: die heutigen Mahlzeiten, die drei Zähler und ein Knopf **Aktualisieren**.

## Hilfe

Eine Frage oder ein Problem? Frag im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-paprika/issues).
