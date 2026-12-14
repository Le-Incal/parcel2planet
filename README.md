# Parcel to Planet

*What's Invisible, What's Connected, and How to See It*

A book by Kyle MertensMeyer. This repository is the book's site, [parcel2planet.com](http://parcel2planet.com).

[![Translationship: the node Parcels in hand on a street corner in Phoenix, with the links it receives and conducts](assets/translationship.png)](http://parcel2planet.com/#translationship)

> Every space we inhabit is governed by connections: continuous, mutual, and mostly invisible. A thread pulled at any point moves everything it touches.

## The idea

The book looks at what passes between things. Its word for that is translationship:

> A continuous, bidirectional, constitutive connection between objects where each is transformed by the exchange.

Eight types of content conduct between objects: energy, memory, data, constraint, intent, validation, reasoning, judgment. Each can be amplified, suppressed, or neutralized. The examples are ordinary ones:

> A variance neutralizes a setback on one parcel while the constraint holds everywhere else.

Seven lenses show seven different worlds at the same site: Bio-Physical, Observable Reality, Cyber-Physical, Logic / Knowledge, Agentic Intelligence, Socio-Economic, Governance. The book calls its footing a flat ontology:

> All objects receive equal analytical consideration. A parcel, a satellite, a root bed, and an algorithm enter the frame on equal footing.

The book is a narration of the [Atlas for Urban Intelligence](https://urbanintelligence.app), which holds 244 objects and 1,187 links across those seven lenses. In the author's words: "The book teaches you what to see. The Atlas reveals where to see it."

## The instrument

Translationship, the instrument on the page, is where the book and the Atlas meet. It has two views.

**Section.** One street corner in Phoenix, 32nd Street and Indian School Road, cut just west of the intersection and drawn looking east. Sixty objects from the Atlas sit where they act: in the ground, on the street, in the building. What acts from somewhere else (a model, an agent, a regulator) is a ring in the sky.

**Chord.** The whole Atlas, laid out as the Atlas lays it out.

Take an object in hand and the page lists what it receives and what it conducts, grouped by operation. Every link has a conductor and a receiver. Where the corner needs something the Atlas does not hold yet (two satellites and twenty-seven links), it is drawn, and the page says it is drafted.

## How it is built

- **One file is served.** `index.html` carries the markup, styles, script, fonts, drawing and data. About 530 KB. No framework, no dependencies, no third-party requests. It is built from readable source in `src/` and never edited by hand.
- **The page quotes the book.** Every passage of prose is copied word for word from `content/` and names its source. A test checks each one against the text, so the page cannot drift into paraphrase.
- **The drawing is code.** `scripts/figure.js` draws the corner in about 10,800 line segments. It follows drafting convention: what the section cuts is tone, what stands beyond it is line. Nothing is dashed.
- **The Atlas is pinned.** `content/atlas.json` is a snapshot of the Atlas at one commit and is never edited by hand. `content/section.json` says where sixty of its objects sit on the corner.
- **Color is checked by computation.** The lenses wear the Atlas's own colors. Tests hold their contrast, and how far apart they stay under simulated color blindness, in the light theme and the dark.
- **It works without a pointer.** The arrow keys walk from object to object, and the page honors reduced motion.
- **More than 150 checks hold these rules.** A change begins as a failing check.

## Run it

Node and Python 3. Nothing to install.

```bash
npm run dev            # serve the page on http://localhost:8000
npm test               # structure, access, word budget, provenance, color
npm run check:deploy   # domain, links, what the site serves
npm run sync           # build index.html from src/ and content/
npm run build          # write the site to dist/: the page and what it serves, nothing else
```

To change what the page says, edit the file in `content/`, run `npm run sync`, then `npm test`. The tests list every quotation that no longer matches.

## Where things are

```
src/page.html          the markup
src/styles.css         the styles
src/page.js            spacing, folding on a phone, the theme
src/instrument.js      Translationship
src/terms.js           the key terms
src/cover.js           the cover's field of points
src/reader.js          the sample reader
content/               the book's text as the page quotes it, the pinned Atlas,
                       and where its objects sit on the corner
scripts/figure.js      the drawing of the corner
scripts/figure-kit.js  the drawing's vocabulary: people, vehicles, plants, hatching
scripts/sync.js        builds index.html from src/, content/ and the drawing
scripts/site.js        writes the site to dist/ for hosting
test/                  the checks
index.html             the page, as built
```

## Rights

© 2026 Kyle MertensMeyer. All rights reserved. See [LICENSE](LICENSE).

The book's text in `content/`, the drawing, the cover and the design of the page are published here to be read. They are not licensed for reuse. To quote at length or to reuse any of it, ask the author.

The typefaces (EB Garamond, Sora, JetBrains Mono) are other people's work, under the SIL Open Font License 1.1. Their notices are in [`assets/fonts/`](assets/fonts/). The data in `content/atlas.json` is a copy of the Atlas for Urban Intelligence, by the same author.

## The author

Kyle MertensMeyer is a technologist and three-time founder. He is co-founder and chief product officer of Algoma.

- [Atlas for Urban Intelligence](https://urbanintelligence.app)
- [Essays](https://kylemertensmeyer.substack.com)
