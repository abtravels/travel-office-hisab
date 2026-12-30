# AB Travels — Blood edition (sales register)

Classic app (`index.html` at repo root) se bilkul alag app. Ye folder sirf Blood edition ka he; Classic ki koi file ya data is se nahi badalta.

Path: `/travel-office-hisab/blood/` (Classic: `/travel-office-hisab/`)

## Milestone 1: sales register

- Blood core: `src/sales.blood` + tests `src/sales_tests.blood`
- Compiles to `wasm32-unknown-unknown` cdylib (`ab_travels_blood.wasm`)
- Browser shell (`index.html`, `app.js`, `app.css`) koi framework nahi — wasm load karta he, UI dikhata he, aur state `localStorage` mein `ab_blood_sales_v1` key se rakhta he (Classic se alag).
- Features: sale add / list / edit / delete, selected month ke total sales, cost aur profit (Blood wasm se), apna version badge aur "Blood (experimental)" label.

Wasm ABI:

```
ab_sales(input_ptr, input_len, out_ptr, out_len) -> bytes written (u32; 0xFFFFFFFF = out too small)
```

Request/response JSON (`src/sales.blood` ke `Request` / `Response` structs dekhein). State hamesha browser ke paas rehta he; Blood har action par naya state + totals return karta he.

## Local build / test

Blood 0.0.28 chahiye (Clang 16+, `wasm-ld` / `lld`):

```sh
cd blood
blood check
blood test
blood build --target wasm32-unknown-unknown --emit cdylib -o ab_travels_blood.wasm
node smoke.mjs ab_travels_blood.wasm
```

CI (`.github/workflows/blood-app.yml`) wahi steps chalata he, `blood/ab_travels_blood.wasm` commit karta he aur Pages build trigger karta he.

## Classic fallback

Header mein "Classic app" link (`../`) Classic app kholta he. Classic ka data (`travelOfficeHisab` key / uska GitHub sync) is Blood app se touch nahi hota.
