# Asset sources

## Tarot artwork

The 78 card images are scans of an original 1909 “Roses & Lilies” Rider–Waite–Smith deck, illustrated by **Pamela Colman Smith** under the direction of **Arthur Edward Waite**. **Saskia Jansen** scanned the deck from their personal collection. The scans are hosted on Wikimedia Commons.

- **License:** public domain in the source country and the United States, as documented by Commons. This is not a modern recolored edition.
- **Collection:** https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)
- **Example public-domain notice:** https://commons.wikimedia.org/wiki/File:RWS1909_-_00_Fool.jpeg
- **Original scan source credited by Commons:** https://blog.goo.ne.jp/valet_de_coupe/e/10b39ab41d023e6b44bb7d7b7209c772
- **Source of each card:** [`public/cards/sources.json`](public/cards/sources.json). `retrieved_from` is the URL each file was downloaded from.
- **Mirror:** some files came from https://sparkmxy.github.io/tarot/assets/rws-1909/ while Wikimedia was limiting downloads. Its [image module](https://sparkmxy.github.io/tarot/art.mjs) identifies them as copies of the same scans. Only the public-domain images were used.

Images are resized to 480 pixels wide and saved as WebP, with no cropping or recoloring. Proportions and paper tone vary slightly between scans.

## Fonts

All text uses Noto Serif, with Noto Serif SC for Chinese. The files are variable WOFF2 subsets from Google Fonts, served locally under the **SIL Open Font License 1.1**, which allows redistribution and web embedding.

| Font | Local file | Weights / style | License |
| --- | --- | --- | --- |
| Noto Serif | `public/fonts/noto-serif-latin.woff2` | 400–700, normal | `public/fonts/NotoSerif-OFL.txt` |
| Noto Serif | `public/fonts/noto-serif-italic-latin.woff2` | 400–700, italic | Same license |
| Noto Serif SC | `public/fonts/noto-serif-sc.woff2` | 400–700, normal | `public/fonts/NotoSerifSC-OFL.txt` |

- Noto Serif: https://github.com/google/fonts/tree/main/ofl/notoserif
- Noto Serif SC: https://github.com/google/fonts/tree/main/ofl/notoserifsc

The Chinese file holds every character used in `src/` plus the 3,755 common GB2312 characters. Other characters use a serif font installed on the device. After adding rare characters to the text, delete the file and run the script below.

## Downloading the assets again

Run [`scripts/acquire-assets.py`](scripts/acquire-assets.py) with Python, Pillow, fonttools, and brotli. It contains the exact font URLs, builds the subsets, and downloads only missing files. Add `--mirror` to get the cards from the mirror.

## Music

`public/audios/for.mp3` and `public/audios/lorn.mp3` were generated with [Suno](https://suno.com) on its free plan.

**Non-commercial use only.** Suno owns songs made on the free plan and allows them only for personal, non-commercial use. This website is a personal, non-commercial project. The songs cannot be sold or monetized, and the repository's MIT License does not cover them. Remove or replace both files before any commercial use. Upgrading to a paid Suno plan later does not grant commercial rights to these songs by default.

- Suno terms: https://suno.com/terms
- Free plan rights: https://help.suno.com/en/articles/9601601
- Song ownership: https://help.suno.com/en/articles/2746945
- Rights after upgrading: https://help.suno.com/en/articles/2425729
