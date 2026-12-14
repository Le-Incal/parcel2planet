# Typefaces

Three typefaces, each under the SIL Open Font License, Version 1.1. They are
not the author's work and are not covered by the LICENSE at the root of this
repository. Each family's license, as its authors publish it, is beside it here.

| Files | Family | Copyright | License |
|---|---|---|---|
| eb-garamond-400.woff2, eb-garamond-400-italic.woff2, eb-garamond-500.woff2 | EB Garamond | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) | [EB-Garamond-OFL.txt](EB-Garamond-OFL.txt) |
| sora-400.woff2, sora-600.woff2 | Sora | Copyright 2019 The Sora Project Authors (https://github.com/sora-xor/sora-font) | [Sora-OFL.txt](Sora-OFL.txt) |
| jetbrains-mono-400.woff2 | JetBrains Mono | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) | [JetBrains-Mono-OFL.txt](JetBrains-Mono-OFL.txt) |

## What was changed

The files are subsets, which the license counts as modified versions. They keep
Basic Latin, curly quotes, the ellipsis, the en dash, the degree sign, the
middle dot and the multiplication sign. EB Garamond also keeps its small caps
and old-style figures. None of the three families declares a Reserved Font
Name, so the subsets keep the families' names.

`npm run sync` embeds the files into `index.html`. The page carries the same
copyright notices and names the license.
