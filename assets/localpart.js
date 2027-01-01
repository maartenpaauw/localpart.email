/* Localpart website. Everything here runs in the browser; nothing is sent anywhere. */
(() => {
  "use strict";

  // ---------- Marks the footer while it is on screen, so Safari on iPhone gets its colour (see style.css) ----------

  const footer = document.querySelector(".site-footer");
  const under = document.createElement("div");
  under.className = "under";
  document.body.append(under);
  new IntersectionObserver(([entry]) => footer.classList.toggle("on", entry.isIntersecting), {
    rootMargin: "0px 0px -30px",
  }).observe(footer);

  // ---------- The same rules as the app ----------

  const SECOND_LEVEL = new Set(["ac", "co", "com", "edu", "gov", "net", "org"]);

  // Keeps lowercase letters, digits and hyphens, so the address is valid everywhere.
  function sanitize(text) {
    const folded = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    let result = "";
    for (const character of folded) {
      if (/[a-z0-9]/.test(character)) result += character;
      else if (result && !result.endsWith("-")) result += "-";
    }
    return result.slice(0, 40).replace(/-+$/, "");
  }

  // "https://www.github.com/signup" and "github.com" give "github". A plain name such as "Spotify" works too.
  function siteName(input) {
    const text = input.trim().toLowerCase();
    if (!text) return "";
    if (!text.includes(".")) return sanitize(text);
    let host;
    try {
      host = new URL(text.includes("://") ? text : `https://${text}`).hostname;
    } catch {
      return "";
    }
    const labels = host.replace(/\.+$/, "").split(".").filter(Boolean);
    if (labels.length < 2 || /^\d+$/.test(labels[labels.length - 1])) return "";
    const last = labels[labels.length - 1];
    const doubleTLD = labels.length > 2 && last.length === 2 && SECOND_LEVEL.has(labels[labels.length - 2]);
    return sanitize(labels[labels.length - (doubleTLD ? 3 : 2)]);
  }

  const cleanHost = (text) => text.trim().toLowerCase().replace(/@/g, "").replace(/^[.\s]+|[.\s]+$/g, "");
  const isHostname = (text) => {
    const labels = text.split(".");
    return labels.length >= 2 && labels.every((label) => /^[a-z0-9-]+$/.test(label));
  };
  const isLocalPart = (text) => /^[a-z0-9._-]+$/i.test(text);

  function catchAll(name, domain) {
    return name && isHostname(domain) ? `${name}@${domain}` : "";
  }

  function subdomain(name, local, domain) {
    return name && isLocalPart(local) && isHostname(domain) ? `${local}@${name}.${domain}` : "";
  }

  function plus(name, mailbox, separator) {
    const parts = mailbox.split("@");
    if (!name || parts.length !== 2 || !isLocalPart(parts[0]) || !isHostname(parts[1])) return "";
    // The part before the @ may be 64 characters at most.
    const room = Math.max(1, 64 - parts[0].length - separator.length);
    return `${parts[0]}${separator}${name.slice(0, room)}@${parts[1]}`;
  }

  async function signature(name, key) {
    const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const code = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(name)));
    return [...code.slice(0, 2)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function signed(name, domain, key) {
    if (!name || !isHostname(domain) || !key) return "";
    return `${name}.${await signature(name, key)}@${domain}`;
  }

  // ---------- Small helpers ----------

  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
    },
  };

  const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
  function fromBase64(text) {
    try {
      const bytes = Uint8Array.from(atob(text.trim()), (character) => character.charCodeAt(0));
      return bytes.length >= 16 ? bytes : null;
    } catch {
      return null;
    }
  }

  async function copy(text, button) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    const label = button.textContent;
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = label), 1500);
  }

  // ---------- Menu ----------

  const header = document.querySelector(".site-header");
  const menu = document.querySelector(".menu");
  menu?.addEventListener("click", () => {
    const open = header.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });

  // ---------- Generators ----------

  for (const tool of document.querySelectorAll("[data-tool]")) {
    const input = (name) => tool.querySelector(`[data-in="${name}"]`);
    const value = (name) => input(name)?.value ?? "";
    const SAVED = ["domain", "local", "mailbox", "sep"];

    for (const name of SAVED) {
      const saved = store.get(`localpart.${name}`);
      if (saved && input(name) && !input(name).value) input(name).value = saved;
    }

    const keyInput = input("key");
    if (keyInput) {
      let saved = store.get("localpart.key");
      if (!saved || !fromBase64(saved)) {
        saved = toBase64(crypto.getRandomValues(new Uint8Array(32)));
        store.set("localpart.key", saved);
      }
      keyInput.value = saved;
      tool.querySelector("[data-new-key]")?.addEventListener("click", () => {
        keyInput.value = toBase64(crypto.getRandomValues(new Uint8Array(32)));
        store.set("localpart.key", keyInput.value);
        update();
      });
    }

    async function update() {
      const name = siteName(value("site"));
      const domain = cleanHost(value("domain"));
      const local = value("local").trim().toLowerCase().replace(/@/g, "");
      const mailbox = value("mailbox").trim().toLowerCase();
      const key = keyInput ? fromBase64(keyInput.value) : null;

      const answers = {
        catchall: catchAll(name, domain),
        subdomain: subdomain(name, local, domain),
        plus: plus(name, mailbox, value("sep") || "+"),
        signed: "",
      };
      if (tool.querySelector('[data-out="signed"]') && crypto.subtle) {
        answers.signed = await signed(name, domain, key);
      }

      for (const output of tool.querySelectorAll("[data-out]")) {
        const answer = answers[output.dataset.out];
        output.textContent = answer || output.dataset.empty || "Fill in the fields above.";
        output.classList.toggle("empty", !answer);
        const button = output.closest(".result")?.querySelector(".copy");
        if (button) button.disabled = !answer;
      }

      // Checking a signed address against the key.
      const check = input("check");
      const verdict = tool.querySelector("[data-verdict]");
      if (check && verdict) {
        const address = check.value.trim().toLowerCase();
        verdict.className = "verdict";
        verdict.textContent = "";
        if (address.includes("@") && key && crypto.subtle) {
          const at = address.lastIndexOf("@");
          const localPart = address.slice(0, at);
          const dot = localPart.lastIndexOf(".");
          const site = dot > 0 ? localPart.slice(0, dot) : "";
          const valid = site && localPart.slice(dot + 1) === (await signature(site, key));
          verdict.classList.add(valid ? "yes" : "no");
          verdict.textContent = valid
            ? `The code is right. This address was made with your key for "${site}".`
            : "The code does not match your key. This address was not made with it.";
        }
      }
    }

    tool.addEventListener("input", (event) => {
      const name = event.target.dataset?.in;
      if (SAVED.includes(name)) store.set(`localpart.${name}`, event.target.value);
      if (name === "key") store.set("localpart.key", event.target.value);
      update();
    });
    tool.addEventListener("submit", (event) => event.preventDefault());
    tool.addEventListener("click", (event) => {
      const button = event.target.closest(".copy");
      if (!button) return;
      const output = button.closest(".result").querySelector("output");
      if (!output.classList.contains("empty")) copy(output.textContent, button);
    });
    update();
  }

  // ---------- Anatomy of an address ----------

  const anatomy = document.querySelector("[data-anatomy]");
  if (anatomy) {
    const field = anatomy.querySelector("input");
    const picture = anatomy.querySelector(".anatomy");
    const facts = anatomy.querySelector(".facts");
    const span = (className, text) => {
      const node = document.createElement("span");
      if (className) node.className = className;
      node.textContent = text;
      return node;
    };
    const fact = (term, text) => {
      const dt = document.createElement("dt");
      dt.textContent = term;
      const dd = document.createElement("dd");
      dd.textContent = text;
      facts.append(dt, dd);
    };

    function explain() {
      const address = field.value.trim();
      picture.replaceChildren();
      facts.replaceChildren();
      const at = address.lastIndexOf("@");
      if (at < 1 || at === address.length - 1) {
        picture.append(span("muted", "Type an address with an @ in it."));
        return;
      }
      const local = address.slice(0, at);
      const domain = address.slice(at + 1);
      const plusAt = local.indexOf("+");
      const base = plusAt > 0 ? local.slice(0, plusAt) : local;
      const tag = plusAt > 0 ? local.slice(plusAt) : "";

      picture.append(span("lp", base));
      if (tag) picture.append(span("tag", tag));
      picture.append(span("", `@${domain}`));

      fact("Local part", local);
      if (tag) {
        fact("Mailbox", base);
        fact("Tag", tag.slice(1));
      }
      fact("Domain", domain);
      const labels = domain.split(".");
      if (labels.length > 2) fact("Subdomain", labels.slice(0, -2).join("."));
      fact("Length", `${local.length} of 64 characters before the @, ${address.length} of 254 in total`);

      const problems = [];
      if (local.length > 64) problems.push("the local part is longer than 64 characters");
      if (address.length > 254) problems.push("the address is longer than 254 characters");
      if (/^\.|\.$|\.\./.test(local)) problems.push("a dot may not start, end or double up in the local part");
      if (/[^A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]/.test(local)) problems.push("the local part has a character most mail servers refuse");
      if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(domain)) problems.push("the domain does not look like a domain");
      fact("Looks valid", problems.length ? `No: ${problems.join("; ")}.` : "Yes");
    }

    field.addEventListener("input", explain);
    explain();
  }

  // ---------- Home: the address that types itself ----------

  const typed = document.querySelector("[data-typed]");
  if (typed && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const names = typed.dataset.typed.split(",");
    let index = 0;
    let length = names[0].length;
    let deleting = true;
    let pause = 28;

    setInterval(() => {
      if (pause > 0) return void pause--;
      const name = names[index];
      length += deleting ? -1 : 1;
      if (deleting && length === 0) {
        deleting = false;
        index = (index + 1) % names.length;
      } else if (!deleting && length === names[index].length) {
        deleting = true;
        pause = 26;
      }
      typed.textContent = (deleting ? name : names[index]).slice(0, length) || "​";
    }, 80);
  }

  // ---------- Home: the pretend sign-up form ----------

  const demo = document.querySelector("[data-demo]");
  if (demo) {
    const field = demo.querySelector("input");
    const panel = demo.querySelector(".panel");
    const bar = demo.querySelector(".bar");
    const title = demo.querySelector("[data-demo-title]");
    const rows = [...panel.querySelectorAll("button")];
    const options = [...demo.querySelectorAll("datalist option")];
    let site = "github.com";

    // The field has a real suggestion list (a datalist), which the browser draws. The panel is a picture of it that
    // makes room as soon as the field is in use, so there are never two lists on the screen.
    const showPanel = () => panel.classList.toggle("away", field.value !== "" || document.activeElement === field);

    function render() {
      const name = siteName(site);
      bar.textContent = site;
      title.textContent = `Create your ${site} account`;
      [`${name}@you.com`, `you+${name}@gmail.com`].forEach((address, index) => {
        rows[index].querySelector(".a").textContent = address;
        options[index].value = address;
      });
      field.value = "";
      showPanel();
    }

    for (const button of demo.querySelectorAll("[data-site]")) {
      button.addEventListener("click", () => {
        site = button.dataset.site;
        for (const other of demo.querySelectorAll("[data-site]")) {
          other.setAttribute("aria-pressed", String(other === button));
        }
        render();
      });
    }
    for (const row of rows) {
      row.addEventListener("click", () => {
        field.value = row.querySelector(".a").textContent;
        showPanel();
      });
    }
    for (const type of ["focus", "blur", "input"]) field.addEventListener(type, showPanel);
    render();
  }

  // ---------- Test page for the Safari extension ----------

  const test = document.querySelector("[data-test]");
  if (test) {
    const mark = (name) => {
      const item = test.querySelector(`[data-step="${name}"]`);
      if (!item || item.classList.contains("done")) return;
      item.classList.add("done");
      item.querySelector(".dot").textContent = "✓";
    };

    // The extension gives a field a suggestion list of its own (a "list" attribute) once you go into the field.
    const sawList = () => test.querySelector('input[list^="localpart-"]') && mark("offered");
    new MutationObserver(sawList).observe(test, { subtree: true, attributes: true, attributeFilter: ["list"] });
    sawList();

    for (const form of test.querySelectorAll("form")) {
      // An address that is one of the suggestions was picked from the list (or typed out in full).
      form.addEventListener("input", (event) => {
        const field = event.target;
        if (!field.value || !(field.getAttribute("list") ?? "").startsWith("localpart-")) return;
        if ([...(field.list?.options ?? [])].some((option) => option.value === field.value)) mark("filled");
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        form.querySelector(".sent").textContent = "Nothing was sent. This form goes nowhere.";
      });
    }
  }
})();
