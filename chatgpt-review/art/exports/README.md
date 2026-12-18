# Yew art exports · Batches 01–03

The eight full-resolution paintings and all three production boards are available directly in [the art folder](../). To view the latest designs, start with [the longbowman](../03-direction/03A-Longbowman.jpg), [the pavilion](../03-direction/03B-Pavilion.jpg) and [the menu states](../03-direction/03C-Menu-States.jpg).

## Rebuild the downloadable editions

From the root of the review branch, run the following with Python 3.9 or later and Pillow installed.

```sh
python3 chatgpt-review/art/exports/build.py yew-art-exports
```

Choose a fresh destination to avoid overwriting an earlier export. The script reads the committed PNGs locally and writes the following files.

| File | Contents |
| --- | --- |
| Yew-Concepts.zip | Eight full-resolution paintings in letter order, with the corrected plain linen costumes |
| Yew-Concepts.pdf | Two comparison sheets with the title and campaign studies |
| Yew-Art-Direction.pdf | Three production sheets with the portrait layouts, costume, pavilion and menu states |

Each `.pdf.in` template retains the original layout, typography, vector graphics and embedded fonts. The script fills its image slots from the neighbouring folders. This keeps the same paintings from being stored three times in Git.

The script prints a SHA-256 comparison against each delivered file. All three matched byte for byte on the reference machine with zlib 1.2.12. A different compressor can change the PDF bytes while preserving the image pixels and layout.
