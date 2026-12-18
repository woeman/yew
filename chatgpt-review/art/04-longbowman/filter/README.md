# Frame cleanup for Yew

This optional post-process runs after a Cycles render without its built-in denoising pass. On macOS, install the command-line tools for clang++ and Blender 5.3.1 in Applications. The filter links against the copy of Open Image Denoise installed with Blender. Rebuild on a new machine with `sh build.sh`.

From this directory, with all frames in a separate folder, run

```sh
sh denoise.sh ../frames ../clean -4
```

The input should contain one matching-size sequence of sequentially numbered JPG or PNG files. Use a fresh, separate output directory. Matching output names are replaced. Outputs are JPEGs in sRGB with the original dimensions.

| Mode | Processing |
|---|---|
| -4 | OIDN balanced with a restrained blend of edge-preserving detail from the noisy original. Recommended for this shoot. |
| 4 | OIDN balanced only. More effective on very noisy shadows but can soften the linen. |
| 0 | Quick guided smoothing only. Keeps the most texture, including some grain. |
| -5 | Higher quality OIDN plus guided detail. A slower option for stills. |

The filter reuses a single CPU model and buffers across the sequence. Each frame is processed independently so the moving bowstring will not pick up trailing images from earlier frames.
