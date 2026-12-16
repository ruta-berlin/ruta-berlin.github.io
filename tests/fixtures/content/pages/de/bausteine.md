---
title: Bausteine (Entwurf)
description: Übersicht aller Bausteine. Diese Seite ist nicht veröffentlicht.
published: false
sections:
- _block: text
  eyebrow: Text mit Bild
  heading: Text und Bild nebeneinander
  body: Ein Textbaustein kann ein Bild links oder rechts zeigen.
  image: /uploads/images/beispiel-1.svg
  image_alt: Abstrakte Grafik
  layout: image-right
- _block: gallery
  eyebrow: Galerie
  heading: Bildergalerie
  images:
  - image: /uploads/images/beispiel-1.svg
    alt: Abstrakte Grafik 1
    caption: Bildunterschrift 1
  - image: /uploads/images/beispiel-2.svg
    alt: Abstrakte Grafik 2
    caption: Bildunterschrift 2
  - image: /uploads/images/beispiel-3.svg
    alt: Abstrakte Grafik 3
    caption: Bildunterschrift 3
  - image: /uploads/images/beispiel-4.svg
    alt: Abstrakte Grafik 4
    caption: Bildunterschrift 4
- _block: video
  tone: dark
  eyebrow: Video
  heading: Eigenes Video (Datei)
  url: ''
  file: /uploads/videos/beispiel.mp4
  poster: ''
  caption: Videodateien werden direkt von dieser Website ausgeliefert.
- _block: video
  eyebrow: Video
  heading: YouTube-Video (erst nach Klick)
  url: https://www.youtube.com/watch?v=XXXXXXXXXXX
  file: ''
  poster: ''
  caption: 'Platzhalter-Link: im CMS durch einen echten Link ersetzen.'
- _block: quote
  tone: tint
  text: Ein Zitat oder eine Kernaussage in großer Schrift.
  author: Name, Funktion
- _block: cards
  style: grid
  eyebrow: Karten
  heading: Karten mit Links
  intro: ''
  items:
  - title: Karte mit Link
    text: Führt auf eine interne Seite.
    link: /about/
    image: ''
  - title: Externe Karte
    text: Führt auf eine externe Website.
    link: https://github.com/
    image: ''
- _block: list
  collection: documents
  eyebrow: Liste
  heading: Dokumente
  intro: ''
  limit: null
  show: ''
  more_link: ''
- _block: contact
  tone: tint
  heading: Kontakt-Baustein
  text: Zeigt die Kontaktdaten aus den Einstellungen.
seo:
  title: ''
  image: ''
  noindex: true
---
