# AB Travels — Blood (Classic app copy)

`blood/` mein ab Classic app ka ditto copy he. `blood/index.html` root `index.html` (Classic) ki exact copy he aur wahi saare features, UI aur browser data store (`travelOfficeHisab`) use karta he. Dono `/travel-office-hisab/` aur `/travel-office-hisab/blood/` same origin par hain, is liye Blood copy aur Classic ka data same rehta he.

Path: `/travel-office-hisab/blood/` (Classic: `/travel-office-hisab/`)

## Assets

Classic ki relative files Blood folder mein bhi rakhi gayi hain: `logo.png`, `pdf.worker.min.js`, `airlines/`, `data/sasta/`.

## Update

Classic app `app/` sources + `tools/embed_worker.py` se build hota he. Jab root `index.html` update ho to use `blood/index.html` par bhi copy karein aur assets (`logo.png`, `pdf.worker.min.js`, `airlines/`, `data/`) sync rakhein. `OFFICE_TEST` path check dono `/travel-office-hisab/` aur `/travel-office-hisab/blood/` ko published app maanta he.

Release checks workflow ab `blood/index.html` ko root `index.html` se byte par byte compare karta he — copy out of date ho to CI red ho kar yaad dilata he.

## Legacy core files

Purane experimental Blood shell/core files (`app.js`, `app.css`, `src/sales.blood`, `smoke.mjs`, `ab_travels_blood.wasm`) folder mein mojood hain aur Blood CI workflow inko check karta he, lekin `blood/index.html` ab Classic app copy use karta he.
