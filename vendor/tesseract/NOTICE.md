# Tesseract OCR engine (vendored)

TaskForge reads scanned office actions on your own computer with the
Tesseract OCR engine, compiled to WebAssembly. Nothing is sent anywhere.
These files are copied unchanged from the npm registry. They are not built
here.

| File | From | Version | Licence | SHA-256 |
| --- | --- | --- | --- | --- |
| tesseract-core-simd-lstm.cjs | npm `tesseract.js-core`, file `tesseract-core-simd-lstm.js` (renamed to .cjs so Node loads it as CommonJS) | 6.1.2 | Apache-2.0 | see below |
| tesseract-core-simd-lstm.wasm | npm `tesseract.js-core` | 6.1.2 | Apache-2.0 | see below |
| eng.traineddata.gz | npm `@tesseract.js-data/eng`, folder `4.0.0_best_int` (English LSTM model from Tesseract's tessdata_best, integer version) | 1.0.0 | Package MIT; the model data is from the Tesseract project, Apache-2.0 | see below |
| LICENSE | npm `tesseract.js-core` | 6.1.2 | Apache-2.0 | |

Checksums of the files as vendored:

```
be3504705d7111d1d1f3f7f9dff326c26d334031ede36e31c4d3cf883027e982  tesseract-core-simd-lstm.cjs
187d76742dfc0d8929f0b49a619f145bb6370730776c7bd0d3e20c6b2098808d  tesseract-core-simd-lstm.wasm
45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91  eng.traineddata.gz
```

The .cjs file is byte for byte the npm file; only its name differs.

Tesseract: https://github.com/tesseract-ocr/tesseract (Apache-2.0).
tesseract.js-core: https://github.com/naptha/tesseract.js-core (Apache-2.0).
Model packaging: https://github.com/naptha/tessdata.

The licence text in LICENSE applies to the engine files. See
DECISIONS.md, "Reading scanned office actions", for why it is included.
