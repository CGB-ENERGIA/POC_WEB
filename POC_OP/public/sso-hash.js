(function () {
  var h = location.hash;
  if (h.indexOf("access_token=") === -1) return;
  var p = new URLSearchParams(h.replace(/^#\/?/, ""));
  try {
    sessionStorage.setItem("poc-sso", JSON.stringify({ a: p.get("access_token"), r: p.get("refresh_token") }));
  } catch (e) {}
  history.replaceState(null, "", location.pathname + location.search + "#/");
})();
