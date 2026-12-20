// Private fork preview only. Studio messages affect only the Ooga this page drives.
(() => {
  "use strict";
  const BL = window.BL, bridge = BL.yellowStudio;
  const params = new URLSearchParams(location.search), loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const fork = location.origin === bridge.GAME_ORIGIN && (location.pathname === "/oogaboogaland" || location.pathname.startsWith("/oogaboogaland/"));
  const enabled = params.get("yellowStudio") === "1" && (fork || loopback);
  let body = null, publicBase = null, rigBase = null, previewTemplate = null, ogTemplate = null;
  const pending = new Set(), failed = new Set();
  let pendingUntil = 0, applied = "default", error = "", button, status, lastText = "", lastButton = "";
  const yellow = cave => !!cave && cave.humanControlled === true && !cave.remoteControlled && cave.traits?.name === "YellowBrokeIt";
  const isPrivate = cave => !!rigBase && (cave?.template === previewTemplate || cave?.template === ogTemplate);
  const refreshControl = () => {
    if (!button) return;
    const linked = bridge.connected(), waiting = !linked && pendingUntil > Date.now();
    if (linked) pendingUntil = 0;
    else if (!waiting && pendingUntil) { pendingUntil = 0; bridge.disconnect(); }
    const label = linked || waiting ? "Disconnect Studio" : "Connect Yellow Studio";
    const message = error || (linked ? (!body ? "Drive Yellow to use reactions" : `Local preview: ${applied === "default" ? "Preview Five" : applied === "og" ? "OG Yellow" : "reaction active"}`)
      : waiting ? "Waiting for private Studio" : !fork ? "Pairing requires your fork preview URL" : !bridge.STUDIO_ORIGIN ? "Set your private Studio URL in studioOrigin" : "Not connected");
    if (label !== lastButton) { button.textContent = lastButton = label; button.setAttribute("aria-pressed", String(linked || waiting)); }
    if (message !== lastText) status.textContent = lastText = message;
  };
  const loadModel = kind => {
    if (pending.has(kind) || failed.has(kind)) return;
    pending.add(kind);
    Promise.resolve().then(() => BL.deferred.load(`yellow-studio-${kind}`)).then(() => {
      const data = (kind === "og" ? BL.yellowStudioOG : BL.yellowStudioPreview)();
      if (BL.characterBaked.validate(data) || data.character.handle !== "YellowBrokeIt") throw new Error("Invalid Yellow export");
      // Detached template: do not register or cache the private model under the public avatar's name.
      const traits = (BL.contributors || BL.characters).traitsFor("YellowBrokeIt");
      const template = BL.characterBaked.restore(data, traits);
      if (kind === "og") ogTemplate = template; else previewTemplate = template;
    }).catch(() => { failed.add(kind); }).finally(() => { pending.delete(kind); });
  };
  const swap = (cave, target) => {
    if (cave.template === target) return true;
    BL.yellowReactions.reset(cave);
    const hat = BL.characterEquipment?.detach(cave);
    const ok = BL.characterWardrobe.rebuild(cave, rigBase, target);
    if (hat) BL.characterEquipment.apply(cave, hat.selection, hat.size);
    if (ok) BL.crew.refreshBody(cave);
    return ok;
  };
  const ensurePreview = cave => {
    if (isPrivate(cave)) return true;
    if (!previewTemplate) { loadModel("preview"); error = failed.has("preview") ? "Preview Five model unavailable" : "Loading Preview Five"; return false; }
    if (BL.characterWardrobe.wearing(cave)) { error = "Private preview needs the original wardrobe"; return false; }
    // Never use a template that did not actually supply the clone's native rig (e.g. a live publication won).
    if (BL.models.templateNode(cave.root) !== cave.template.root || !BL.characterWardrobe.reset(cave)) {
      error = "Re-enter Yellow to use the private preview"; return false;
    }
    publicBase = rigBase = cave.template;
    if (!swap(cave, previewTemplate)) { publicBase = rigBase = null; error = "Preview Five rig swap was refused"; return false; }
    return true;
  };
  const release = cave => {
    if (!cave || cave !== body) return;
    BL.yellowReactions.reset(cave);
    // The returned NPC (or next scene) must retain its ordinary public build. A native publication that already
    // won is not overwritten. Disconnect while still driving Yellow instead restores the private Preview Five.
    if (publicBase && isPrivate(cave) && !swap(cave, publicBase)) error = "Public rig reset was refused";
    else error = "";
    body = null; publicBase = rigBase = null; applied = "default";
    refreshControl();
  };
  const update = cave => {
    if (!enabled) return;
    if (body && (body !== cave || !yellow(cave))) release(body);
    if (!yellow(cave)) { refreshControl(); return; }
    body = cave;
    const id = bridge.current();
    if (id !== "og") failed.delete("og");
    if (!ensurePreview(cave)) { applied = "default"; refreshControl(); return; }
    if (id === "og") {
      if (!ogTemplate) { loadModel("og"); error = failed.has("og") ? "OG model unavailable" : "Loading OG Yellow"; }
      else if (swap(cave, ogTemplate)) { applied = "og"; error = ""; }
      else error = "OG rig swap was refused";
    } else {
      if (!swap(cave, previewTemplate)) { error = "OG reset was refused"; refreshControl(); return; }
      if (id === "default") { BL.yellowReactions.reset(cave); applied = "default"; error = ""; }
      else {
        BL.yellowReactions.apply(cave, id);
        applied = BL.yellowReactions.active(cave) === id ? id : "default";
        error = applied === id ? "" : "Reaction unavailable on this rig";
      }
    }
    refreshControl();
  };
  // An intentional equipment/wardrobe change wins over our cosmetic preview. Restore the public model before
  // the existing equipment system applies its saved pieces; the next frame refuses preview while borrowed.
  const beforeWardrobe = (cave, wardrobe) => {
    if (enabled && cave === body && wardrobe && Object.keys(wardrobe).length) release(cave);
  };
  if (enabled) {
    const panel = document.getElementById("yellow-studio-control");
    button = document.getElementById("yellow-studio-button"); status = document.getElementById("yellow-studio-status");
    panel.hidden = false; button.disabled = !fork || !bridge.STUDIO_ORIGIN;
    button.addEventListener("click", () => {
      error = ""; failed.clear();
      if (bridge.connected() || pendingUntil > Date.now()) {
        bridge.disconnect(); pendingUntil = 0; if (body) update(body);
      } else if (bridge.connect()) pendingUntil = Date.now() + 15000;
      else error = "Popup blocked or connection unavailable";
      refreshControl();
    });
    window.addEventListener("message", refreshControl);
    window.addEventListener("pagehide", () => release(body));
    refreshControl();
  }
  BL.yellowStudioGame = Object.freeze({ enabled, update, release, beforeWardrobe, get applied() { return applied; }, get error() { return error; } });
})();
