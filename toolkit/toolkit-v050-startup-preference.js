function toolkitInstallStartupPreference() {
  if (!go || toolkitIsolationArea()) return;
  const bridge = window.chrome.webview;
  const banner = document.getElementById("toolkit-startup-consent");
  const field = document.getElementById("toolkit-startup-setting");
  const toggle = field.querySelector("input");
  const feedback = field.querySelector("[role=status]");
  const bannerFeedback = banner.querySelector("[role=status]");
  const buttons = Array.from(banner.querySelectorAll("button"));
  let actual = false;
  let busy = false;

  function request(action) {
    return new Promise((resolve, reject) => {
      const requestId = crypto.randomUUID();
      const timeout = setTimeout(() => finish(null), 3000);
      function finish(result) {
        clearTimeout(timeout);
        bridge.removeEventListener("message", receive);
        if (!result || result.error) reject(new Error(result?.error || "Windows antwortet gerade nicht."));
        else resolve(result);
      }
      function receive({data}) {
        if (data?.type === "kulinna.startup-preference" && data.requestId === requestId) finish(data);
      }
      bridge.addEventListener("message", receive);
      try { bridge.postMessage({type:"kulinna.startup-preference", action, requestId}); }
      catch { finish(null); }
    });
  }

  async function change(action) {
    if (busy) return;
    busy = true;
    toggle.disabled = true;
    for (const button of buttons) button.disabled = true;
    try {
      const {enabled, decided} = await request(action);
      actual = enabled;
      field.hidden = false;
      banner.hidden = decided;
      if (action !== "get") {
        feedback.textContent = actual ? "Autostart ist eingeschaltet." : "Autostart ist ausgeschaltet.";
        document.getElementById("home-create-toggle").focus({preventScroll:true});
      }
    } catch (error) {
      feedback.textContent = bannerFeedback.textContent = error.message;
    } finally {
      toggle.checked = actual;
      toggle.disabled = false;
      for (const button of buttons) button.disabled = false;
      busy = false;
    }
  }

  toggle.addEventListener("change", () => void change(toggle.checked ? "enable" : "disable"));
  for (const button of buttons) button.addEventListener("click", () => void change(button.dataset.startupChoice));
  void change("get");
}
