# Fonts

Self-hosted through `next/font/local` in `../fonts.ts`. All are under the SIL Open Font License 1.1; the licence texts sit next to the files.

| File                                             | Source                                                                                           | Kept                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `ibm-plex-sans-variable-latin.woff2`             | IBM Plex Sans                                                                                    | wght 400–700, Latin                                  |
| `ibm-plex-mono-{400,500,600}-latin.woff2`        | IBM Plex Mono                                                                                    | static, Latin                                        |
| `newsreader-{roman,italic}-variable-latin.woff2` | [Newsreader](https://github.com/productiontype/Newsreader) at `cfcb4f7`, `fonts/variable/ttf`    | wght 400–700, opsz 18–72, Latin, all layout features |
| `noto-sans-armenian-variable-armenian.woff2`     | [Noto Sans Armenian](https://github.com/notofonts/armenian) v2.008, `unhinted/slim-variable-ttf` | wght 400–700, Armenian only                          |

Newsreader, Noto and Plex Sans were cut with fontTools:

```sh
LATIN='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+2260,U+FEFF,U+FFFD'
fonttools varLib.instancer -o roman.ttf 'Newsreader[opsz,wght].ttf' wght=400:700 opsz=18:72
pyftsubset roman.ttf --unicodes="$LATIN" --layout-features='*' --flavor=woff2 --no-hinting --desubroutinize \
  --output-file=newsreader-roman-variable-latin.woff2
# The italic is cut the same way from 'Newsreader-Italic[opsz,wght].ttf'.
fonttools varLib.instancer -o armenian.ttf 'NotoSansArmenian[wght].ttf' wght=400:700
pyftsubset armenian.ttf --unicodes='U+0530-058F,U+FB13-FB17' --layout-features='*' --flavor=woff2 --no-hinting \
  --output-file=noto-sans-armenian-variable-armenian.woff2
# Plex Sans: nothing on the site is lighter than 400, so the light half goes.
fonttools varLib.instancer -o plex.ttf ibm-plex-sans-variable-latin.woff2 wght=400:700
fonttools ttLib.woff2 compress -o ibm-plex-sans-variable-latin.woff2 plex.ttf
```

Optical sizes below 18 are dropped: nothing is set in the serif below 14px, and the 18pt master covers it; it saves a quarter of each file.
