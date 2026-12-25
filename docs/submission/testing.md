# Verification report

Tested implementation commit `cc272915ddb6ace495d53d78ea6e73a59e779f14`. [Successful GitHub Actions run](https://github.com/ctanvi7/RepRealm/actions/runs/51745882079)

| Check | Observed result |
|---|---|
| Vite production bundle | Passed. 62 modules transformed. |
| JavaScript unit tests | 3 passed. Five chapters, rewards, pause/resume, preview isolation, synthetic calibration and debounce. |
| Python suite | 5 passed in 0.081 seconds. CSV/JSON parity, source references, private checkpoint access and conflicts, missing credentials, schema rejection, unreviewed activity exclusion. |
| Release entry point | Production frontend served successfully and /api/health returned ok in the runner. |
| Chrome desktop 1440 × 900 | Created an adult explorer, began The Awakening, activated beacon, paused, reloaded, restored bridge, recovered crystal, restored settlement and verified inventory. Later-chapter preview left the original saved JSON unchanged. |
| Chrome mobile viewport 390 × 844 | Opened research, filtered activities, captured full page and verified document width fit viewport. |
| Runtime errors | Browser journey observed zero uncaught page errors. |
| Sarvam live round trip | Skipped. SARVAM_API_KEY repository secret unavailable. |
| Hardware | No physical webcam or microphone test. Browser journey uses keyboard/buttons. |

[Observed mission screenshot](screenshots/bridge.jpg) · [Full screenshot artifact](https://github.com/ctanvi7/RepRealm/actions/runs/51745882079/artifacts/17832821403)

The artifact includes landing, bridge and mobile research captures. The screenshots are from real Chromium rendering on a hosted runner. Performance and motion accuracy on ordinary laptops have not been measured. The default branch contains the tested implementation plus later documentation and screenshot commits.

## Hosted release

Render marked deploy `dep-dcn1i8ei0phs73ed8rm0` live in Singapore on the free plan. The deployed commit is `5f0144a0`. HTTPS health verification with curl returned 200. The Sarvam key is unconfigured. Chromium completed the hosted first chapter across a reload and verified the sky crystal in inventory without uncaught page errors. This runner required a browser certificate exception for its network proxy. curl used normal TLS verification. [Play the release](https://reprealm-oe5t.onrender.com) · [Hosted screenshot](screenshots/render-bridge.png)
