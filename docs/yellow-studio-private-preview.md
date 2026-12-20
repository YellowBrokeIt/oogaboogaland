# Personal Yellow Studio prototype (fork only)

This isolated experiment is for YellowBrokeIt's own driven character. It is not a proposed upstream feature or a deployment to the shared game. The normal game, cast registry, remotely driven actors, and character-repository publication are unchanged.

## Preview flow

A compatible fork preview served on `https://yellowbrokeit.github.io/oogaboogaland/` can opt in by adding `?yellowStudio=1&studioOrigin=<URL-encoded-private-Site-origin>` to its URL. The private Site address is supplied per session, not embedded in this public fork. The control is hidden without that flag. It offers **Connect Yellow Studio**; an explicitly opened, authenticated private Studio window must be linked by its owner. The experimental appearance is local to the person driving Yellow. The Studio's selected reaction ID, not arbitrary geometry or code, is sent to the game. A selected model has no authority over gameplay, equipment permissions, account identity or other players.

There are 23 IDs: exact Preview Five (default), exact pre-Preview Five OG Yellow, and 21 new stylized native 3D reaction interpretations. The two exact models are detached, on-demand templates, not a global cast replacement. The 21 looks change local face geometry and accessories; they do not alter gameplay animation/pose or claim pixel-identical recreation of the reference art. A deliberate wardrobe change takes priority over the experiment. Disconnect, missing heartbeat, popup closure or expired lease resets the local appearance to Preview Five. Relinquishing the driven character restores its ordinary public build.

## Pairing and limitations

The in-browser popup bridge checks the exact Studio origin, opened window instance, per-session random nonce, message type, allowlisted preset ID, fresh timestamp, sequence, and lease. The Studio sends to the exact fork origin. No account credentials or platform bypass token are in the client. The private Site still requires the owner's sign-in. This architecture is same-device/same-browser only, and browser popup isolation or login redirects could prevent it from working. It does not show the reaction to other players or support cross-device control. Those capabilities need a separately designed authenticated game relay, approved by the game maintainers if used upstream. The experimental branch needs a deployed fork preview and an actual authenticated popup test before anyone calls the end-to-end live flow ready.

## Local verification

- `npm run build`
- `node test/yellow-studio-bridge.mjs`
- `node test/yellow-studio-reactions.mjs`
- `node test/yellow-studio-local.mjs`
- `npm run test:unit`

The focused tests exercise the real native engine in a VM: exact character hashes, native validators, all IDs, geometry and transform validity, bounded repeated switching and per-clone isolation, local model swap/reset, remote and public model isolation, and the message protocol's rejection paths. A simulated sender/receiver does not replace a real private-browser sign-in or a mobile test. The public/OogaBooga character source is available as before; no private access keys are required for these tests.
