# ਸ਼ਬਦ ਜੋੜ

The game runs directly from `index.html`. Keep this directory together when serving it on GitHub Pages. The game uses relative URLs and requires no build step or runtime API.

## Dictionary

`words.js` contains 43,574 distinct entries from the [Punjabi words CSV](https://github.com/hgcd/punjabi/blob/main/data/punjabi_words.csv). Only the `gurmukhi` column is used. Entries are trimmed, normalized to NFC, and filtered to single words of 2–13 tiles. The game treats ਡ਼ and ੜ as equivalent and deduplicates the result. Phrases, punctuation, mixed scripts and unattached marks are excluded. Membership reflects the source list, so uncommon spellings can appear.

## Font

`gurmukhi.ttf` is the [Noto Sans Gurmukhi variable font](https://github.com/google/fonts/tree/main/ofl/notosansgurmukhi), distributed under the [SIL Open Font License](OFL.txt).

## Opponent

`simran.jpg` was generated using the built-in image generation tool and exported as a 480-pixel JPEG. The generation prompt was

> Square game avatar. Original headshot of a smiling Punjabi woman in her early thirties, warm brown skin, long dark side-parted hair, little gold jhumkas and a glimpse of a teal Punjabi suit and coral dupatta. Friendly direct gaze, bright natural smile. Softly retouched studio photograph with the gently airbrushed realism of a classic casual word-game opponent portrait. Smooth pale blue-gray backdrop, soft front lighting. Center her face large in frame, full hairline with a little headroom and shoulders just visible, suitable for circular cropping. Full bleed square, no frame, graphics or text.
