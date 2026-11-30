# Price Master Update – Execute slow in app, fast in Postman

## What I found
- The app does not call SAP directly. The path is: browser → app server → ngrok tunnel → your middleware (Windows terminal) → SAP. Postman usually calls SAP directly, so it skips the tunnel and the middleware.
- Before the middleware calls SAP, it first asks the app for the API settings (one extra round trip through the tunnel).
- The app sends **every selected plant** (by default all your active plants) in one request. If Postman sends one plant, SAP has far less work.
- The middleware prints the **full SAP response** to the terminal (raw and parsed – twice). With ~2,000 price rows, printing that much text in a Windows terminal is very slow and can make the terminal look frozen.
- The middleware waits at most 120 seconds for SAP, then gives up – which matches the timeouts seen earlier.

## Plan
1. **Measure each step** in the middleware terminal: request received, settings loaded, SAP call started, SAP answered (with time and size), reply sent. This shows exactly where the time goes.
2. **Stop printing the huge response** for Price Master: log only status, row count, size and the first ~500 characters. Other screens keep their current logging.
3. **Log the exact payload** (plant list and customer) in one short line so you can paste the same body into Postman and compare like-for-like.
4. **Raise the SAP wait limit** for this call to 300 seconds (middleware setting `SAP_REQUEST_TIMEOUT_MS=300000`), so large plant selections don't get cut off.
5. Keep the API, payload, screen design and results unchanged.

## How you test after this
- Run Execute with **one plant**, then with all plants, and read the timing lines in the terminal.
- If "SAP answered" is slow → SAP is slow for that plant list (compare the same body in Postman).
- If SAP answers fast but the screen is slow → it's the tunnel/app side, which the timings will pinpoint.

## Technical details
- `middleware/server.js`: timing logs in `/sap/raw-invoke` + `invokeSapRaw`; truncate raw/parsed logs when body > 20 KB (applies to all raw-invoke calls, only shortens logs).
- `src/lib/imw/price-master.functions.ts`: add server log of plant count and elapsed ms; no payload change.
- You must restart the middleware after updating `server.js`.
