# Open Graph fonts

Read by `../route.tsx` for the `/og` card. Satori needs static TTF or OTF, not woff2 or variable fonts, so these are separate from the site's `next/font` files. Both are under the SIL Open Font License 1.1.

| File                              | Source                                                                                                                  | Kept                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `newsreader-600-opsz36-latin.ttf` | [Newsreader](https://github.com/productiontype/Newsreader) at `cfcb4f7`, `fonts/variable/ttf/Newsreader[opsz,wght].ttf` | wght 600, opsz 36, Latin |
| `ibm-plex-mono-500-latin.ttf`     | IBM Plex Mono                                                                                                           | static 500, Latin        |

Titles are set at 600 like the site's headings. Optical size 36 is the cut the site's largest titles get (`--text-display` tops out at 2.25rem, and `font-optical-sizing` follows the font size); it also holds up when a feed shows the 1200px card at half size. The Latin range is the one in `src/app/(frontend)/fonts/README.md`:

```sh
fonttools varLib.instancer -o newsreader-600.ttf 'Newsreader[opsz,wght].ttf' wght=600 opsz=36
pyftsubset newsreader-600.ttf --unicodes="$LATIN" --layout-features='*' --no-hinting --desubroutinize \
  --output-file=newsreader-600-opsz36-latin.ttf
```
