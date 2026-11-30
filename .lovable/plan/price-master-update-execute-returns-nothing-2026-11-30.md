# Price Master Update: Execute returns nothing

## What the logs show (today, 30 Nov)
- 09:26–09:33: every Execute failed with "The endpoint drilling-situation-chewing.ngrok-free.dev is offline" — the middleware tunnel was down.
- 09:36 and 09:40: the tunnel was up, but SAP did not answer within 120 seconds, so the middleware stopped waiting ("SAP request timed out after 120000ms").
- 09:37: ngrok returned "invalid or incomplete HTTP response" (the tunnel dropped mid-request).
- Other screens (Plant F4) worked at the same time, so the connection itself is fine; only this request is slow.
- The last success (Sept) took 7.7 s and returned 1,928 rows.

## Why Postman works
Postman calls SAP directly with no 120-second limit and usually with one plant. The app sends every plant selected in the top card (all active plants by default) through the ngrok middleware, so the SAP request is much bigger and runs past the limit.

## Steps
1. Retest in the app with only plant 3601 selected (same as Postman). If it loads, the cause is request size, not the code.
2. On the middleware server, raise the SAP timeout (SAP timeout setting in middleware/.env, and MIDDLEWARE_TIMEOUT_MS on the frontend side) to e.g. 300000 and restart the middleware; keep the ngrok tunnel running.
3. App change: when SAP times out or the tunnel is offline, show a clear message in the popup ("SAP took too long to respond — try fewer plants" / "Middleware is offline") instead of an empty result.

No change to the payload, API settings or other screens.
