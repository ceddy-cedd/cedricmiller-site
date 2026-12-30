/* cedricmiller.dev
   Everything here is an enhancement. With scripts off, the clocks stay hidden,
   the evidence links go to the case study, and the decision rules are shown open. */
(function () {
  "use strict";

  /* ---------- Clocks ---------- */

  function formatTime(date, timeZone) {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: timeZone,
      timeZoneName: "short"
    }).format(date);
  }

  function setupClocks() {
    var wrap = document.getElementById("clocks");
    var visitor = document.getElementById("visitor-time");
    var cedric = document.getElementById("cedric-time");
    if (!wrap || !visitor || !cedric) return;

    function update() {
      var now = new Date();
      visitor.textContent = formatTime(now, undefined);
      cedric.textContent = formatTime(now, "America/Los_Angeles");
    }

    try {
      update();
    } catch (error) {
      return; // leave the clocks hidden if the browser cannot format the zones
    }
    wrap.hidden = false;

    // Refresh at the start of each minute instead of every second.
    function schedule() {
      var msToNextMinute = 60000 - (Date.now() % 60000) + 50;
      window.setTimeout(function () {
        update();
        schedule();
      }, msToNextMinute);
    }
    schedule();
  }

  /* ---------- Operational Proof dialog ---------- */

  function setupProofDialog() {
    var dialog = document.getElementById("proof-dialog");
    var openers = document.querySelectorAll("a[data-proof-key]");
    if (!dialog || !openers.length) return;
    if (typeof dialog.showModal !== "function") return; // links keep working as plain links

    var titleEl = document.getElementById("proof-dialog-title");
    var dateEl = document.getElementById("proof-dialog-date");
    var bodyEl = document.getElementById("proof-dialog-body");
    var sourceEl = document.getElementById("proof-dialog-source");
    var moreEl = document.getElementById("proof-dialog-more");
    var lastOpener = null;

    function open(opener) {
      var item = opener.closest(".proof-item");
      if (!item) return false;
      var heading = item.querySelector("h3");
      var date = item.querySelector(".proof-date");
      var detail = item.querySelector(".proof-detail");
      var source = item.querySelector(".proof-source");
      if (!heading || !detail || !source) return false;

      titleEl.textContent = heading.textContent;
      dateEl.textContent = date ? date.textContent : "";
      bodyEl.replaceChildren();
      Array.prototype.forEach.call(detail.children, function (child) {
        bodyEl.appendChild(child.cloneNode(true));
      });
      sourceEl.replaceChildren();
      Array.prototype.forEach.call(source.childNodes, function (node) {
        sourceEl.appendChild(node.cloneNode(true));
      });
      sourceEl.href = source.href;
      moreEl.href = opener.getAttribute("href");

      lastOpener = opener;
      document.documentElement.classList.add("dialog-open");
      dialog.showModal();
      dialog.scrollTop = 0;
      titleEl.focus();
      return true;
    }

    Array.prototype.forEach.call(openers, function (opener) {
      opener.setAttribute("aria-haspopup", "dialog");
      opener.addEventListener("click", function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        if (open(opener)) event.preventDefault();
      });
    });

    // Keep Tab inside the dialog instead of letting it move to the browser's own controls.
    dialog.addEventListener("keydown", function (event) {
      if (event.key !== "Tab") return;
      var focusable = dialog.querySelectorAll("a[href], button:not([disabled])");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      var active = document.activeElement;
      var inList = Array.prototype.indexOf.call(focusable, active) !== -1;
      if (event.shiftKey && (active === first || !inList)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !inList)) {
        event.preventDefault();
        first.focus();
      }
    });

    dialog.addEventListener("click", function (event) {
      // A click on the dialog element itself is a click on the backdrop.
      if (event.target === dialog) dialog.close();
    });

    Array.prototype.forEach.call(dialog.querySelectorAll("[data-proof-close]"), function (button) {
      button.addEventListener("click", function () {
        dialog.close();
      });
    });

    // Fires for the Close button, the backdrop and the Escape key alike.
    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("dialog-open");
      if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
      lastOpener = null;
    });
  }

  /* ---------- Jarvis: approval and commit example ---------- */

  function setupCommitSim() {
    var sim = document.getElementById("commit-sim");
    var verdictEl = document.getElementById("sim-verdict");
    var reasonsEl = document.getElementById("sim-reasons");
    if (!sim || !verdictEl || !reasonsEl) return;

    function value(name) {
      var checked = sim.querySelector('input[name="' + name + '"]:checked');
      return checked ? checked.value : "";
    }

    function render() {
      var approval = value("sim-approval");
      var checkedOn = value("sim-checked");
      var result = value("sim-result");
      var reasons = [];

      if (approval === "missing") {
        reasons.push("No approval is recorded for this change.");
      } else if (approval === "older") {
        reasons.push("Approval is recorded for commit A. Commit B needs its own approval.");
      }

      if (checkedOn === "older") {
        reasons.push("The checks ran on commit A. They say nothing about commit B.");
      } else if (result === "failed") {
        reasons.push("A required check failed on commit B.");
      } else if (result === "running") {
        reasons.push("The checks on commit B have not finished. A merge at this point is what started the project.");
      }

      var passes = reasons.length === 0;
      if (passes) {
        reasons.push("The approval and the passing checks both describe commit B, the commit being merged.");
      }

      verdictEl.textContent = passes ? "Passes" : "Holds";
      verdictEl.className = "outcome " + (passes ? "outcome-pass" : "outcome-hold");
      reasonsEl.replaceChildren();
      reasons.forEach(function (text) {
        var li = document.createElement("li");
        li.textContent = text;
        reasonsEl.appendChild(li);
      });
    }

    sim.addEventListener("change", render);
    sim.hidden = false;
    render();
  }

  /* ---------- Disclosures ---------- */

  // Markup ships open where the content is the no-script fallback; with scripts on it starts closed.
  // A link that points at a disclosure, or at something inside one, opens it.
  function setupDisclosures() {
    function target() {
      var id = window.location.hash.slice(1);
      return id ? document.getElementById(id) : null;
    }

    function reveal(el) {
      for (var node = el; node; node = node.parentElement) {
        if (node.tagName === "DETAILS") node.open = true;
      }
    }

    Array.prototype.forEach.call(document.querySelectorAll("details[data-collapse-with-script]"), function (d) {
      d.open = false;
    });

    function sync() {
      var el = target();
      if (!el) return;
      reveal(el);
      el.scrollIntoView();
    }

    window.addEventListener("hashchange", sync);
    sync();
  }

  setupClocks();
  setupProofDialog();
  setupCommitSim();
  setupDisclosures(); // last, so content shown above has its final height before scrolling
})();
