# RUTA – Website

Offizielle Website von Ruta e.V., Berlin: https://ruta-berlin.github.io/

- Statische Website (Astro), veröffentlicht über GitHub Actions auf GitHub Pages
- Inhalte werden mit [Pages CMS](https://pagescms.org) gepflegt (Anmeldung über GitHub)
- Sprachen: Deutsch, Englisch, Russisch
- Sicherheitsmeldungen: siehe [SECURITY.md](SECURITY.md)

Betriebsanleitung und interne Unterlagen liegen beim Vorstand und sind nicht Teil dieses öffentlichen Repositorys.

```bash
npm ci --ignore-scripts
npm run build          # Website nach dist/
npm test               # Build, Inhalts- und Linkprüfung
npm run check:launch   # Startprüfung: keine unbestätigten Angaben [[…]]
npm run test:e2e       # Browser-Tests (Playwright, lokales Chrome)
npm run test:blocks    # alle Bausteine mit Beispielinhalten aus tests/fixtures
npm run test:cms       # simulierte Speicherungen aus Pages CMS
```
