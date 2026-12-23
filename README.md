# Mesh Gradient

Web-Tool zum Gestalten von Mesh-Gradients mit Export als PNG oder JPG. Gebaut mit Vue 3, TypeScript und WebGL2. Alles läuft im Browser, es gibt kein Backend.

Live: https://jasperbischof.github.io/mesh-gradient-tool/

## Starten

```bash
npm install
npm run dev
```

`npm run build` prüft die Typen und baut nach `dist/`, `npm test` startet die Tests.

## Bedienung

| Aktion | Eingabe |
| --- | --- |
| Punkt setzen | Klick auf eine freie Stelle |
| Punkt verschieben | Ziehen oder Pfeiltasten (mit Shift in größeren Schritten) |
| Radius ändern | Am Ring des ausgewählten Punkts ziehen |
| Punkt löschen | Entf oder Rücktaste |
| Auswahl aufheben | Esc |
| Rückgängig / Wiederholen | Cmd/Strg+Z / Cmd/Strg+Shift+Z |
| Oberfläche ein-/ausblenden | H |
| Regler zurücksetzen | Doppelklick |

## Aufbau

- `src/lib/shaders.ts`: der Gradient selbst. Vorschau und Export nutzen denselben Shader.
- `src/lib/view.ts`: Umrechnung zwischen Bildschirm und Dokument. Koordinaten beziehen sich auf die Rahmenmitte, 1 entspricht der Rahmenhöhe.
- `src/composables/useGradient.ts`: Zustand, Undo/Redo und Speichern im `localStorage`.

## Branches

- `dev`: hier wird entwickelt. Jeder Push wird getestet und gebaut, aber nicht veröffentlicht.
- `live`: der veröffentlichte Stand. Jeder Push wird getestet, gebaut und auf GitHub Pages deployt.

Veröffentlichen: Pull Request von `dev` nach `live` öffnen und mergen.
