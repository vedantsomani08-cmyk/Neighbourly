(() => {
  var qC = {},
    QQ = {
      get: (A) => {
        try {
          return localStorage.getItem(A);
        } catch {
          return qC[A] ?? null;
        }
      },
      set: (A, g) => {
        try {
          localStorage.setItem(A, g);
        } catch {
          qC[A] = g;
        }
      },
      del: (A) => {
        try {
          localStorage.removeItem(A);
        } catch {
          delete qC[A];
        }
      },
    },
    H = {
      token: QQ.get("nb_token") || "",
      user: null,
      communities: [],
      unread: { messages: 0, notifications: 0 },
      socket: null,
      activeConversation: null,
    };
  async function k(A, { method: g = "GET", body: I, form: C } = {}) {
    let i = { method: g, headers: {} };
    (H.token && (i.headers.Authorization = `Bearer ${H.token}`),
      C
        ? (i.body = C)
        : I !== void 0 &&
          ((i.headers["Content-Type"] = "application/json"),
          (i.body = JSON.stringify(I))));
    let E = await fetch(`/api${A}`, i),
      s = null;
    try {
      s = await E.json();
    } catch {}
    if (
      (E.status === 401 &&
        H.token &&
        window.dispatchEvent(new Event("nb:logout")),
      !E.ok)
    )
      throw new Error(s?.error || `Request failed (${E.status})`);
    return s;
  }
  async function $I() {
    return ((H.communities = await k("/communities?mine=1")), H.communities);
  }
  var y = (A) =>
      String(A ?? "").replace(
        /[&<>"']/g,
        (g) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[g],
      ),
    kI = (A) => y(A).replace(/\n/g, "<br>"),
    CQ = (A) =>
      kI(A).replace(
        /(https?:\/\/[^\s<]+)/g,
        '<a href="$1" target="_blank" rel="noopener">$1</a>',
      ),
    Ag = (A) =>
      A ? new Date(A.includes("T") ? A : A.replace(" ", "T") + "Z") : null,
    RI = (A) => (A ? new Date(A) : null);
  function LA(A) {
    let g = Ag(A);
    if (!g) return "";
    let I = Math.round((Date.now() - g) / 1e3);
    if (I < 45) return "just now";
    let C = Math.round(I / 60);
    if (C < 60) return `${C}m ago`;
    let i = Math.round(C / 60);
    if (i < 24) return `${i}h ago`;
    let E = Math.round(i / 24);
    return E < 7
      ? `${E}d ago`
      : g.toLocaleDateString(void 0, {
          day: "numeric",
          month: "short",
          year:
            g.getFullYear() === new Date().getFullYear() ? void 0 : "numeric",
        });
  }
  var Rg = (A) =>
      RI(A)?.toLocaleString(void 0, {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }) || "",
    xQ = (A) =>
      RI(A)?.toLocaleTimeString(void 0, {
        hour: "numeric",
        minute: "2-digit",
      }) || "",
    PE = (A) =>
      Ag(A)?.toLocaleTimeString(void 0, {
        hour: "numeric",
        minute: "2-digit",
      }) || "",
    Fg = (A) => String(A).padStart(2, "0"),
    dI = (A) =>
      `${A.getFullYear()}-${Fg(A.getMonth() + 1)}-${Fg(A.getDate())}T${Fg(A.getHours())}:${Fg(A.getMinutes())}`,
    hg = (A) => `${A.getFullYear()}-${Fg(A.getMonth() + 1)}-${Fg(A.getDate())}`,
    fI = {
      garbage: { label: "Garbage", icon: "trash", color: "#16a34a" },
      roads: { label: "Roads", icon: "road", color: "#b45309" },
      water: { label: "Water leak", icon: "droplet", color: "#0284c7" },
      streetlight: { label: "Streetlight", icon: "bulb", color: "#ca8a04" },
      electricity: { label: "Electricity", icon: "zap", color: "#7c3aed" },
      safety: { label: "Safety", icon: "shield", color: "#dc2626" },
      noise: { label: "Noise", icon: "volume", color: "#db2777" },
      parks: { label: "Parks", icon: "tree", color: "#059669" },
      other: { label: "Other issue", icon: "alert", color: "#64748b" },
      general: { label: "Discussion", icon: "chat", color: "#4f46e5" },
    },
    bI = {
      open: "Open",
      in_progress: "In progress",
      resolved: "Resolved",
      completed: "Completed",
      cancelled: "Cancelled",
    },
    TC = [
      "Plumber",
      "Electrician",
      "Carpenter",
      "Painter",
      "AC Technician",
      "Mechanic",
      "Cleaner",
      "House Help",
      "Gardener",
      "Pest Control",
      "Tutor",
      "Other",
    ],
    BQ = {
      errands: "Errands",
      borrow: "Borrow / lend",
      moving: "Moving & lifting",
      tech: "Tech help",
      pets: "Pet care",
      kids: "Kids & elderly",
      advice: "Advice",
      other: "Other",
    },
    yg = (A) => {
      let g = fI[A] || fI.other;
      return `<span class="cat" style="--c:${g.color}">${t(g.icon, 14)}${g.label}</span>`;
    },
    hI = (A) => `<span class="pill pill-${A}">${bI[A] || A}</span>`,
    XE = [
      "#0d9488",
      "#4f46e5",
      "#db2777",
      "#ea580c",
      "#0284c7",
      "#7c3aed",
      "#16a34a",
      "#ca8a04",
      "#dc2626",
      "#0891b2",
    ],
    ng = (A) => {
      let g = 0;
      for (let I of String(A || "")) g = (g * 31 + I.charCodeAt(0)) >>> 0;
      return XE[g % XE.length];
    },
    zE = (A) =>
      String(A || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((g) => g[0])
        .join("")
        .toUpperCase();
  function CA(A, g = 40, I = "") {
    let C = A?.name || A?.author_name || A?.actor_name || "",
      i = A?.avatar || A?.author_avatar || A?.actor_avatar || "",
      E = A?.online ? '<span class="online-dot"></span>' : "",
      s = i
        ? `<img src="${y(i)}" alt="" loading="lazy">`
        : `<span>${y(zE(C))}</span>`;
    return `<span class="avatar ${I}" style="--s:${g}px;--av:${ng(C)}">${s}${E}</span>`;
  }
  var Gs = (A) => {
      let g = 7;
      for (let I of String(A || "")) g = (g * 33 + I.charCodeAt(0)) >>> 0;
      return g % 360;
    },
    Ig = (A) => {
      if (A?.cover)
        return `background-image:url('${y(A.cover)}');background-size:cover;background-position:center`;
      let g = Gs(A?.name);
      return `background:radial-gradient(circle at 85% 15%, rgba(255,255,255,.22), transparent 45%), radial-gradient(circle at 10% 110%, rgba(255,255,255,.12), transparent 40%), linear-gradient(135deg, hsl(${g} 62% 42%), hsl(${(g + 45) % 360} 68% 34%))`;
    },
    qQ = (A, g = 14) =>
      `<span class="stars">${[1, 2, 3, 4, 5].map((I) => `<span class="${I <= Math.round(A) ? "on" : ""}">${t("star", g)}</span>`).join("")}</span>`,
    jE = {
      home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
      users:
        '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a7 7 0 0 1 14 0v1"/><path d="M16 3.5a4 4 0 0 1 0 9M22 21v-1a7 7 0 0 0-4-6.3"/>',
      calendar:
        '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
      wrench:
        '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
      hand: '<path d="M11 14h2a2 2 0 0 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.8-2.9l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.7 2.7 0 0 0 16 4a2.7 2.7 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12z"/>',
      chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>',
      bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
      user: '<circle cx="12" cy="8" r="4.5"/><path d="M3.5 21a8.5 8.5 0 0 1 17 0"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      camera:
        '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
      image:
        '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
      pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
      thumb:
        '<path d="M7 10v12"/><path d="M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.4 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',
      comment:
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      share:
        '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
      more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
      x: '<path d="M18 6 6 18M6 6l12 12"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      phone:
        '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
      star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="currentColor"/>',
      send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
      logout:
        '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
      settings:
        '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
      trash:
        '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
      flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
      left: '<path d="m15 18-6-6 6-6"/>',
      right: '<path d="m9 18 6-6-6-6"/>',
      back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      alert:
        '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
      menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
      lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      globe:
        '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
      vote: '<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5z"/><path d="M22 19H2"/>',
      trashbin: '<path d="M3 6h18"/>',
      road: '<path d="M4 21 8 3M20 21 16 3M12 4v2M12 10v3M12 17v3"/>',
      droplet:
        '<path d="M12 2.7s6 6.3 6 11.3a6 6 0 0 1-12 0c0-5 6-11.3 6-11.3z"/>',
      bulb: '<path d="M9 18h6M10 22h4"/><path d="M15.1 14c.2-1 .7-1.7 1.4-2.5A5.9 5.9 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.4 2.5"/>',
      zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
      volume:
        '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
      tree: '<path d="M12 22v-7M8 15h8l-4-6h3L12 3 9 9h3z" /><path d="M5 15h14l-3.5-5"/>',
      whatsapp:
        '<path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.2-1.8-.9-.8.8a4 4 0 0 1-2.3-2.3l.8-.8-.9-1.8z"/>',
      locate:
        '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
      megaphone:
        '<path d="m3 11 15-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
      sparkle:
        '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
      chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
      door: '<path d="M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9M10 12v.01"/><path d="M13 4.6v16.2a1 1 0 0 1-1.2 1L5 20V5.6a2 2 0 0 1 1.5-1.9l4-1A2 2 0 0 1 13 4.6z"/>',
    },
    t = (A, g = 20) =>
      `<svg class="ic" width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${jE[A] || jE.alert}</svg>`;
  function q(A, g = "info", { link: I } = {}) {
    let C = document.querySelector(".toast-wrap");
    C ||
      ((C = document.createElement("div")),
      (C.className = "toast-wrap"),
      document.body.appendChild(C));
    let i = document.createElement("div");
    ((i.className = `toast toast-${g}`),
      (i.innerHTML = `${t(g === "error" ? "alert" : g === "success" ? "check" : "bell", 18)}<span>${y(A)}</span>`),
      I &&
        ((i.style.cursor = "pointer"),
        (i.onclick = () => {
          ((location.hash = I), i.remove());
        })),
      C.appendChild(i),
      setTimeout(() => i.classList.add("out"), 4200),
      setTimeout(() => i.remove(), 4600));
  }
  var V = (A) => q(A?.message || String(A), "error");
  function GA({
    title: A = "",
    body: g = "",
    foot: I = "",
    size: C = "",
    onMount: i,
  } = {}) {
    let E = document.createElement("div");
    ((E.className = "modal-backdrop"),
      (E.innerHTML = `<div class="modal ${C}" role="dialog" aria-modal="true">
    <div class="modal-head"><h3>${A}</h3><button class="icon-btn" data-close aria-label="Close">${t("x")}</button></div>
    <div class="modal-body">${g}</div>${I ? `<div class="modal-foot">${I}</div>` : ""}</div>`),
      document.body.appendChild(E),
      document.body.classList.add("no-scroll"),
      requestAnimationFrame(() => E.classList.add("show")));
    let s = () => {
        (E.classList.remove("show"),
          setTimeout(() => {
            (E.remove(),
              document.querySelector(".modal-backdrop") ||
                document.body.classList.remove("no-scroll"));
          }, 180),
          document.removeEventListener("keydown", a),
          E.dispatchEvent(new Event("closed")));
      },
      a = (h) => {
        h.key === "Escape" && s();
      };
    (document.addEventListener("keydown", a),
      E.addEventListener("mousedown", (h) => {
        h.target === E && s();
      }),
      E.querySelectorAll("[data-close]").forEach((h) =>
        h.addEventListener("click", s),
      ));
    let e = { el: E.querySelector(".modal"), close: s, backdrop: E };
    return (
      i?.(e.el, s),
      setTimeout(
        () =>
          e.el
            .querySelector(
              "input:not([type=hidden]):not([type=file]), textarea",
            )
            ?.focus(),
        60,
      ),
      e
    );
  }
  function MA(A, { okText: g = "Confirm", danger: I = !0 } = {}) {
    return new Promise((C) => {
      let i = !1,
        E = GA({
          title: "Are you sure?",
          size: "modal-sm",
          body: `<p>${y(A)}</p>`,
          foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn ${I ? "btn-danger" : "btn-primary"}" data-ok>${g}</button>`,
        });
      ((E.el.querySelector("[data-ok]").onclick = () => {
        ((i = !0), C(!0), E.close());
      }),
        E.backdrop.addEventListener("closed", () => {
          i || C(!1);
        }));
    });
  }
  function VC(
    A,
    { placeholder: g = "", okText: I = "Submit", multiline: C = !0 } = {},
  ) {
    return new Promise((i) => {
      let E = !1,
        s = C
          ? `<textarea class="input" rows="3" placeholder="${y(g)}"></textarea>`
          : `<input class="input" placeholder="${y(g)}">`,
        a = GA({
          title: A,
          size: "modal-sm",
          body: s,
          foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>${I}</button>`,
        });
      ((a.el.querySelector("[data-ok]").onclick = () => {
        ((E = !0), i(a.el.querySelector(".input").value.trim()), a.close());
      }),
        a.backdrop.addEventListener("closed", () => {
          E || i(null);
        }));
    });
  }
  function TQ(A, g = 0) {
    let I = g,
      C = GA({
        size: "modal-lightbox",
        body: `<div class="lb"><button class="lb-nav prev">${t("left", 28)}</button><img alt=""><button class="lb-nav next">${t("right", 28)}</button><div class="lb-count"></div></div>`,
      }),
      i = C.el.querySelector("img"),
      E = C.el.querySelector(".lb-count"),
      s = () => {
        ((i.src = A[I]),
          (E.textContent = A.length > 1 ? `${I + 1} / ${A.length}` : ""));
      };
    ((C.el.querySelector(".prev").onclick = () => {
      ((I = (I - 1 + A.length) % A.length), s());
    }),
      (C.el.querySelector(".next").onclick = () => {
        ((I = (I + 1) % A.length), s());
      }),
      A.length < 2 &&
        C.el.querySelectorAll(".lb-nav").forEach((a) => (a.hidden = !0)),
      s());
  }
  async function gg(A, g = 1600, I = 0.82) {
    if (!A.type.startsWith("image/") || A.type === "image/gif") return A;
    try {
      let C = URL.createObjectURL(A),
        i = await new Promise((e, h) => {
          let M = new Image();
          ((M.onload = () => e(M)), (M.onerror = h), (M.src = C));
        }),
        E = Math.min(1, g / Math.max(i.width, i.height)),
        s = document.createElement("canvas");
      ((s.width = Math.round(i.width * E)),
        (s.height = Math.round(i.height * E)),
        s.getContext("2d").drawImage(i, 0, 0, s.width, s.height),
        URL.revokeObjectURL(C));
      let a = await new Promise((e) => s.toBlob(e, "image/jpeg", I));
      return !a || a.size > A.size
        ? A
        : new File([a], (A.name || "photo").replace(/\.\w+$/, "") + ".jpg", {
            type: "image/jpeg",
          });
    } catch {
      return A;
    }
  }
  function _E() {
    return new Promise((A) => {
      let g = () => {
        let M = document.createElement("input");
        ((M.type = "file"),
          (M.accept = "image/*"),
          (M.capture = "environment"),
          (M.onchange = () => A(M.files[0] || null)),
          M.click());
      };
      if (!navigator.mediaDevices?.getUserMedia) return g();
      let I = null,
        C = "environment",
        i = !1,
        E = GA({
          title: "Take a photo",
          size: "modal-camera",
          body: '<div class="camera"><video autoplay playsinline muted></video><div class="camera-msg muted">Starting camera\u2026</div></div>',
          foot: `<button class="btn btn-ghost" data-flip>${t("refresh", 18)} Flip</button><button class="btn btn-primary btn-shutter" data-snap>${t("camera", 18)} Capture</button>`,
        }),
        s = E.el.querySelector("video"),
        a = E.el.querySelector(".camera-msg"),
        e = () => I?.getTracks().forEach((M) => M.stop()),
        h = async () => {
          e();
          try {
            ((I = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: C, width: { ideal: 1920 } },
              audio: !1,
            })),
              (s.srcObject = I),
              (a.hidden = !0));
          } catch {
            ((a.textContent =
              "Camera unavailable \u2014 choose a photo instead."),
              E.close(),
              g());
          }
        };
      ((E.el.querySelector("[data-flip]").onclick = () => {
        ((C = C === "environment" ? "user" : "environment"), h());
      }),
        (E.el.querySelector("[data-snap]").onclick = () => {
          if (!s.videoWidth) return;
          let M = document.createElement("canvas");
          ((M.width = s.videoWidth),
            (M.height = s.videoHeight),
            M.getContext("2d").drawImage(s, 0, 0),
            M.toBlob(
              (J) => {
                ((i = !0),
                  A(
                    new File([J], `photo-${Date.now()}.jpg`, {
                      type: "image/jpeg",
                    }),
                  ),
                  E.close());
              },
              "image/jpeg",
              0.85,
            ));
        }),
        E.backdrop.addEventListener("closed", () => {
          (e(), i || A(null));
        }),
        h());
    });
  }
  function iI(A) {
    let g = document.getElementById("rightbar");
    g &&
      ((g.innerHTML = A || ""),
      document.body.classList.toggle("has-right", !!A));
  }
  function xI() {
    document.querySelectorAll("[data-badge]").forEach((g) => {
      let I = H.unread[g.dataset.badge] || 0;
      ((g.textContent = I > 99 ? "99+" : I), (g.hidden = !I));
    });
    let A = H.unread.messages + H.unread.notifications;
    document.title = `${A ? `(${A}) ` : ""}Neighbourly`;
  }
  var r = (A, g = document) => g.querySelector(A),
    yA = (A, g = document) => [...g.querySelectorAll(A)],
    $E = (A) => Object.fromEntries(new FormData(A).entries()),
    KA = (A, g, I = "", C = "") =>
      `<div class="empty"><div class="empty-ic">${t(A, 30)}</div><h3>${g}</h3>${I ? `<p class="muted">${I}</p>` : ""}${C}</div>`,
    kA = () => '<div class="loading"><div class="spinner"></div></div>',
    Qg = (A) =>
      H.communities.length
        ? H.communities
            .map(
              (g) =>
                `<option value="${g.id}" ${String(g.id) === String(A) ? "selected" : ""}>${y(g.name)}</option>`,
            )
            .join("")
        : '<option value="">Join a community first</option>';
  function nA(A, g = !0) {
    A &&
      (g
        ? ((A.dataset.label = A.innerHTML),
          (A.disabled = !0),
          (A.innerHTML = '<span class="spinner spinner-sm"></span>'))
        : ((A.disabled = !1),
          A.dataset.label && (A.innerHTML = A.dataset.label)));
  }
  function oI(A, g) {
    document.querySelectorAll(".dropdown").forEach((i) => i.remove());
    let I = document.createElement("div");
    ((I.className = "dropdown"),
      (I.innerHTML = g
        .map(
          (i, E) =>
            `<button class="menu-item ${i.danger ? "danger" : ""}" data-i="${E}">${i.icon ? t(i.icon, 16) : ""}${y(i.label)}</button>`,
        )
        .join("")),
      document.body.appendChild(I));
    let C = A.getBoundingClientRect();
    ((I.style.top = `${C.bottom + window.scrollY + 6}px`),
      (I.style.left = `${Math.max(8, Math.min(C.right + window.scrollX - I.offsetWidth, window.innerWidth - I.offsetWidth - 8))}px`),
      I.addEventListener("click", (i) => {
        let E = i.target.closest("[data-i]");
        E && (I.remove(), g[+E.dataset.i].action());
      }),
      setTimeout(
        () =>
          document.addEventListener("click", function i(E) {
            I.contains(E.target) ||
              (I.remove(), document.removeEventListener("click", i));
          }),
        0,
      ));
  }
  async function Ng(A, g) {
    let I = await VC("Report to admins", {
      placeholder: "What is wrong with this content?",
      okText: "Send report",
    });
    if (I)
      try {
        (await k("/reports", {
          method: "POST",
          body: { target_type: A, target_id: g, reason: I },
        }),
          q("Thanks \u2014 an admin will review this.", "success"));
      } catch (C) {
        V(C);
      }
  }
  async function Ug(A) {
    try {
      let g = await k("/conversations/direct", {
        method: "POST",
        body: { user_id: A },
      });
      location.hash = `#/messages/${g.id}`;
    } catch (g) {
      V(g);
    }
  }
  function qg(A, { full: g = !1 } = {}) {
    let I = A.images || [],
      C = g ? I : I.slice(0, 4),
      i = g
        ? CQ(A.body)
        : y((A.body || "").slice(0, 260)) +
          ((A.body || "").length > 260
            ? '\u2026 <a href="#/post/' + A.id + '" class="more-link">more</a>'
            : "");
    return `<article class="card post" data-post="${A.id}">
    <header class="post-head">
      <a href="#/profile/${A.user_id}">${CA(A, 42)}</a>
      <div class="post-meta">
        <a class="strong" href="#/profile/${A.user_id}">${y(A.author_name || "Former member")}</a>
        <div class="muted small"><a href="#/c/${A.community_id}">${y(A.community_name)}</a> \xB7 ${LA(A.created_at)}</div>
      </div>
      ${A.type === "issue" ? hI(A.status) : ""}
      <button class="icon-btn icon-btn-sm" data-action="more" aria-label="More">${t("more", 18)}</button>
    </header>
    <div class="post-tags">${yg(A.category)}${A.location ? `<span class="post-loc">${t("pin", 14)}${y(A.location)}</span>` : ""}</div>
    ${g ? `<h1 class="post-title-lg">${y(A.title)}</h1>` : `<a class="post-title" href="#/post/${A.id}">${y(A.title)}</a>`}
    ${A.body ? `<div class="post-body">${i}</div>` : ""}
    ${C.length ? `<div class="gallery g${Math.min(C.length, 4)}">${C.map((E, s) => `<button class="g-item" data-action="img" data-i="${s}"><img src="${y(E)}" alt="" loading="lazy">${!g && s === 3 && I.length > 4 ? `<span class="g-more">+${I.length - 4}</span>` : ""}</button>`).join("")}</div>` : ""}
    <div class="post-stats muted small">
      <span>${A.like_count ? `${t("thumb", 14)} ${A.like_count} ${A.like_count === 1 ? "neighbour supports" : "neighbours support"} this` : "Be the first to support"}</span>
      <span>${A.comment_count} comment${A.comment_count === 1 ? "" : "s"}${A.poll_count ? ` \xB7 ${A.poll_count} gathering${A.poll_count > 1 ? "s" : ""}` : ""}</span>
    </div>
    <footer class="post-actions">
      <button class="action ${A.liked ? "active" : ""}" data-action="like">${t("thumb", 18)}<span>${A.liked ? "Supported" : "Support"}</span></button>
      <button class="action" data-action="comment">${t("comment", 18)}<span>Comment</span></button>
      <button class="action" data-action="organise">${t("vote", 18)}<span>Organise</span></button>
      <button class="action" data-action="share">${t("share", 18)}<span>Share</span></button>
    </footer>
  </article>`;
  }
  function Tg(A, g, { onDeleted: I, onChange: C } = {}) {
    A.addEventListener("click", async (i) => {
      let E = i.target.closest("[data-action]"),
        s = i.target.closest("[data-post]");
      if (!E || !s || !A.contains(s)) return;
      let a = g(+s.dataset.post);
      if (!a) return;
      let e = E.dataset.action;
      if (e === "like")
        try {
          let h = await k(`/posts/${a.id}/like`, { method: "POST" });
          (Object.assign(a, { liked: h.liked, like_count: h.like_count }),
            E.classList.toggle("active", h.liked),
            (E.querySelector("span").textContent = h.liked
              ? "Supported"
              : "Support"),
            (s.querySelector(".post-stats span").innerHTML = h.like_count
              ? `${t("thumb", 14)} ${h.like_count} ${h.like_count === 1 ? "neighbour supports" : "neighbours support"} this`
              : "Be the first to support"),
            h.liked &&
              E.animate(
                [
                  { transform: "scale(1)" },
                  { transform: "scale(1.15)" },
                  { transform: "scale(1)" },
                ],
                { duration: 250 },
              ));
        } catch (h) {
          V(h);
        }
      else if (e === "comment")
        location.hash === `#/post/${a.id}`
          ? r("#comment-input")?.focus()
          : (location.hash = `#/post/${a.id}?c=1`);
      else if (e === "organise")
        Vg({
          post: a,
          onCreated: () =>
            location.hash === `#/post/${a.id}`
              ? C?.()
              : (location.hash = `#/post/${a.id}`),
        });
      else if (e === "share") {
        let h = `${location.origin}/#/post/${a.id}`;
        try {
          navigator.share
            ? await navigator.share({ title: a.title, url: h })
            : (await navigator.clipboard.writeText(h),
              q("Link copied to clipboard", "success"));
        } catch {}
      } else if (e === "img") TQ(a.images, +E.dataset.i);
      else if (e === "more") {
        let h = a.user_id === H.user.id,
          M = a.can_edit ?? (h || H.user.role === "admin");
        oI(E, [
          {
            label: "Open post",
            icon: "right",
            action: () => (location.hash = `#/post/${a.id}`),
          },
          ...(M && a.type === "issue"
            ? Object.keys({ open: 1, in_progress: 1, resolved: 1 })
                .filter((J) => J !== a.status)
                .map((J) => ({
                  label: `Mark as ${bI[J].toLowerCase()}`,
                  icon: J === "resolved" ? "check" : "clock",
                  action: async () => {
                    try {
                      (await k(`/posts/${a.id}`, {
                        method: "PUT",
                        body: { status: J },
                      }),
                        (a.status = J),
                        q(`Marked as ${bI[J].toLowerCase()}`, "success"),
                        C?.(a));
                    } catch (d) {
                      V(d);
                    }
                  },
                }))
            : []),
          ...(M
            ? [{ label: "Edit post", icon: "edit", action: () => Ms(a, C) }]
            : []),
          ...(h
            ? []
            : [
                {
                  label: "Report post",
                  icon: "flag",
                  action: () => Ng("post", a.id),
                },
              ]),
          ...(M
            ? [
                {
                  label: "Delete post",
                  icon: "trash",
                  danger: !0,
                  action: async () => {
                    if (
                      await MA("Delete this post permanently?", {
                        okText: "Delete",
                      })
                    )
                      try {
                        (await k(`/posts/${a.id}`, { method: "DELETE" }),
                          q("Post deleted", "success"),
                          I?.(a));
                      } catch (J) {
                        V(J);
                      }
                  },
                },
              ]
            : []),
        ]);
      }
    });
  }
  function Ms(A, g) {
    let I = GA({
      title: "Edit post",
      body: `<form id="edit-post" class="stack">
      <label class="form-group"><span>Title</span><input class="input" name="title" value="${y(A.title)}" required maxlength="160"></label>
      <label class="form-group"><span>Details</span><textarea class="input" name="body" rows="5">${y(A.body)}</textarea></label>
      <label class="form-group"><span>Location</span><input class="input" name="location" value="${y(A.location)}"></label>
      <label class="form-group"><span>Category</span><select class="input" name="category">${Object.entries(
        fI,
      )
        .map(
          ([C, i]) =>
            `<option value="${C}" ${C === A.category ? "selected" : ""}>${i.label}</option>`,
        )
        .join("")}</select></label>
    </form>`,
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="edit-post">Save changes</button>',
    });
    I.el.querySelector("form").onsubmit = async (C) => {
      C.preventDefault();
      let i = Object.fromEntries(new FormData(C.target));
      try {
        (await k(`/posts/${A.id}`, { method: "PUT", body: i }),
          Object.assign(A, i),
          I.close(),
          q("Post updated", "success"),
          g?.(A));
      } catch (E) {
        V(E);
      }
    };
  }
  function Lg({ type: A = "issue", communityId: g, onCreated: I } = {}) {
    if (!H.communities.length) {
      (q("Join a community first to post.", "error"),
        (location.hash = "#/communities"));
      return;
    }
    let C = [],
      i = Object.entries(fI).filter(([J]) => J !== "general"),
      E = GA({
        title: "Create post",
        size: "modal-lg",
        body: `<form id="composer" class="stack">
      <div class="seg" role="tablist">
        <button type="button" class="seg-btn ${A === "issue" ? "active" : ""}" data-type="issue">${t("alert", 16)} Report a problem</button>
        <button type="button" class="seg-btn ${A === "discussion" ? "active" : ""}" data-type="discussion">${t("chat", 16)} Discussion</button>
      </div>
      <label class="form-group"><span>Community</span><select class="input" name="community_id" required>${Qg(g || H.communities[0]?.id)}</select></label>
      <div class="form-group issue-only"><span>What kind of problem?</span>
        <div class="cat-picker">${i.map(([J, d], T) => `<label class="cat-opt" style="--c:${d.color}"><input type="radio" name="category" value="${J}" ${T === 0 ? "checked" : ""}>${t(d.icon, 20)}<span>${d.label}</span></label>`).join("")}</div>
      </div>
      <label class="form-group"><span>Title</span><input class="input" name="title" required maxlength="160" placeholder="e.g. Garbage piling up near the main gate"></label>
      <label class="form-group"><span>Details</span><textarea class="input" name="body" rows="4" placeholder="Describe the problem \u2014 how long, how serious, who is affected\u2026"></textarea></label>
      <label class="form-group issue-only"><span>Location</span>
        <div class="input-group"><input class="input" name="location" placeholder="e.g. Lane 4, near pole 7"><button type="button" class="btn btn-outline" data-locate title="Use my current location">${t("locate", 18)}</button></div>
      </label>
      <div class="form-group"><span>Photos <small class="muted">(up to 6)</small></span>
        <div class="photo-row">
          <button type="button" class="photo-add" data-camera>${t("camera", 24)}<span>Take photo</span></button>
          <label class="photo-add">${t("image", 24)}<span>Upload</span><input type="file" accept="image/*" multiple hidden data-upload></label>
          <div class="photo-previews"></div>
        </div>
      </div>
    </form>`,
        foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="composer" type="submit">${t("send", 18)} Post</button>`,
      }),
      s = E.el.querySelector("form"),
      a = (J) => {
        ((A = J),
          yA(".seg-btn", s).forEach((d) =>
            d.classList.toggle("active", d.dataset.type === J),
          ),
          yA(".issue-only", s).forEach((d) => (d.hidden = J !== "issue")),
          (s.elements.title.placeholder =
            J === "issue"
              ? "e.g. Garbage piling up near the main gate"
              : "e.g. Ideas for this year's Diwali celebration?"));
      };
    (a(A),
      yA(".seg-btn", s).forEach((J) => (J.onclick = () => a(J.dataset.type))));
    let e = s.querySelector(".photo-previews"),
      h = () => {
        e.innerHTML = C.map(
          (J, d) =>
            `<div class="photo-prev"><img src="${URL.createObjectURL(J)}" alt=""><button type="button" data-rm="${d}" aria-label="Remove">${t("x", 14)}</button></div>`,
        ).join("");
      };
    e.onclick = (J) => {
      let d = J.target.closest("[data-rm]");
      d && (C.splice(+d.dataset.rm, 1), h());
    };
    let M = async (J) => {
      for (let d of J) {
        if (C.length >= 6) {
          q("Maximum 6 photos", "error");
          break;
        }
        C.push(await gg(d));
      }
      h();
    };
    ((s.querySelector("[data-upload]").onchange = (J) => {
      (M([...J.target.files]), (J.target.value = ""));
    }),
      (s.querySelector("[data-camera]").onclick = async () => {
        let J = await _E();
        J && M([J]);
      }),
      (s.querySelector("[data-locate]").onclick = (J) => {
        let d = J.currentTarget;
        if (!navigator.geolocation)
          return q("Location is not available on this device", "error");
        (nA(d),
          navigator.geolocation.getCurrentPosition(
            (T) => {
              ((s.elements.location.value = `${T.coords.latitude.toFixed(5)}, ${T.coords.longitude.toFixed(5)}${s.elements.location.value ? " \u2014 " + s.elements.location.value : ""}`),
                nA(d, !1));
            },
            () => {
              (q("Could not get your location", "error"), nA(d, !1));
            },
            { timeout: 1e4 },
          ));
      }),
      (s.onsubmit = async (J) => {
        J.preventDefault();
        let d = E.el.querySelector("[type=submit]"),
          T = new FormData(s);
        (T.set("type", A),
          A === "discussion" && T.set("category", "general"),
          T.delete("images"),
          C.forEach((z) => T.append("images", z, z.name || "photo.jpg")),
          nA(d));
        try {
          let z = await k("/posts", { method: "POST", form: T });
          (E.close(),
            q(
              A === "issue"
                ? "Problem reported \u2014 your neighbours have been notified"
                : "Discussion posted",
              "success",
            ),
            I ? I(z) : (location.hash = `#/post/${z.id}`));
        } catch (z) {
          (V(z), nA(d, !1));
        }
      }));
  }
  async function Ai(A) {
    let g = {
        type: "",
        category: "",
        status: "",
        scope: H.communities.length ? "mine" : "all",
        sort: "latest",
        page: 1,
      },
      I = [],
      C = H.user;
    ((A.innerHTML = `
    <div class="card composer-card">
      <div class="row">${CA(C, 44)}<button class="composer-trigger" data-open="issue">What's happening in your neighbourhood, ${y(C.name.split(" ")[0])}?</button></div>
      <div class="composer-quick">
        <button data-open="issue">${t("camera", 18)}<span>Report problem</span></button>
        <button data-open="discussion">${t("chat", 18)}<span>Discuss</span></button>
        <a href="#/help">${t("hand", 18)}<span>Ask for help</span></a>
        <a href="#/events">${t("calendar", 18)}<span>Events</span></a>
      </div>
    </div>
    ${H.communities.length ? "" : `<div class="card card-pad banner">${t("users", 28)}<div><strong>You haven't joined a community yet</strong><p class="muted">Join your society or neighbourhood group to post problems, chat and get help.</p></div><a class="btn btn-primary" href="#/communities">Find communities</a></div>`}
    <div class="feed-filters">
      <div class="chips" id="type-chips">
        <button class="chip active" data-type="">All</button>
        <button class="chip" data-type="issue">${t("alert", 14)} Problems</button>
        <button class="chip" data-type="discussion">${t("chat", 14)} Discussions</button>
      </div>
      <div class="filter-selects">
        <select class="input input-sm" id="f-category"><option value="">All categories</option>${Object.entries(
          fI,
        )
          .map(([e, h]) => `<option value="${e}">${h.label}</option>`)
          .join("")}</select>
        <select class="input input-sm" id="f-status"><option value="">Any status</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select>
        <select class="input input-sm" id="f-scope"><option value="mine" ${g.scope === "mine" ? "selected" : ""}>My communities</option><option value="all" ${g.scope === "all" ? "selected" : ""}>Everywhere</option></select>
        <select class="input input-sm" id="f-sort"><option value="latest">Latest</option><option value="popular">Most supported</option></select>
      </div>
    </div>
    <div id="feed-list">${kA()}</div>
    <div class="center" id="feed-more"></div>`),
      yA("[data-open]", A).forEach(
        (e) =>
          (e.onclick = () =>
            Lg({
              type: e.dataset.open,
              onCreated: (h) => {
                (I.unshift(h), s());
              },
            })),
      ));
    let i = r("#feed-list", A),
      E = r("#feed-more", A),
      s = () => {
        ((i.innerHTML = I.length
          ? I.map((e) => qg(e)).join("")
          : KA(
              "home",
              "Nothing here yet",
              "No posts match these filters. Be the first to report a problem or start a discussion!",
              `<button class="btn btn-primary" id="empty-post">${t("plus", 18)} Create a post</button>`,
            )),
          r("#empty-post", i)?.addEventListener("click", () =>
            Lg({
              onCreated: (e) => {
                (I.unshift(e), s());
              },
            }),
          ));
      },
      a = async (e = !1) => {
        e || ((g.page = 1), (i.innerHTML = kA()));
        let h = new URLSearchParams({
          page: g.page,
          scope: g.scope,
          sort: g.sort,
          ...(g.type && { type: g.type }),
          ...(g.category && { category: g.category }),
          ...(g.status && { status: g.status }),
        });
        try {
          let M = await k(`/posts?${h}`);
          ((I = e ? I.concat(M.posts) : M.posts),
            s(),
            (E.innerHTML = M.hasMore
              ? '<button class="btn btn-outline" id="load-more">Load more</button>'
              : I.length
                ? `<p class="muted small">You're all caught up \u2728</p>`
                : ""),
            r("#load-more", E)?.addEventListener("click", () => {
              (g.page++, a(!0));
            }));
        } catch (M) {
          i.innerHTML = `<div class="card card-pad">${y(M.message)}</div>`;
        }
      };
    (Tg(i, (e) => I.find((h) => h.id === e), {
      onDeleted: (e) => {
        ((I = I.filter((h) => h.id !== e.id)), s());
      },
      onChange: s,
    }),
      yA("#type-chips .chip", A).forEach(
        (e) =>
          (e.onclick = () => {
            (yA("#type-chips .chip", A).forEach((h) =>
              h.classList.remove("active"),
            ),
              e.classList.add("active"),
              (g.type = e.dataset.type),
              a());
          }),
      ),
      (r("#f-category", A).onchange = (e) => {
        ((g.category = e.target.value), a());
      }),
      (r("#f-status", A).onchange = (e) => {
        ((g.status = e.target.value), a());
      }),
      (r("#f-scope", A).onchange = (e) => {
        ((g.scope = e.target.value), a());
      }),
      (r("#f-sort", A).onchange = (e) => {
        ((g.sort = e.target.value), a());
      }),
      a(),
      rs());
  }
  async function rs() {
    iI(`<div class="card widget">${kA()}</div>`);
    let A = dI(new Date());
    try {
      let [g, I, C] = await Promise.all([
        k(`/events?from=${encodeURIComponent(A)}&limit=4`),
        k("/help?status=open&limit=4"),
        k("/polls?status=open"),
      ]);
      iI(`
      <div class="card widget">
        <div class="widget-head"><h4>${t("calendar", 18)} Upcoming events</h4><a href="#/events" class="small">Calendar</a></div>
        ${g.length ? g.map((i) => `<a class="widget-item" href="#/events?e=${i.id}"><div class="date-badge"><b>${RI(i.starts_at).getDate()}</b><span>${RI(i.starts_at).toLocaleString(void 0, { month: "short" })}</span></div><div><strong>${y(i.title)}</strong><small class="muted">${Rg(i.starts_at)} \xB7 ${i.going_count} going</small></div></a>`).join("") : '<p class="muted small">No upcoming events.</p>'}
      </div>
      ${
        C.length
          ? `<div class="card widget">
        <div class="widget-head"><h4>${t("vote", 18)} Vote on a date</h4></div>
        ${C.slice(0, 3)
          .map(
            (i) =>
              `<a class="widget-item" href="${i.post_id ? `#/post/${i.post_id}` : "#/events"}"><div class="widget-ic">${t("vote", 18)}</div><div><strong>${y(i.title)}</strong><small class="muted">${i.options.length} date options \xB7 ${i.total_voters} voted</small></div></a>`,
          )
          .join("")}
      </div>`
          : ""
      }
      <div class="card widget">
        <div class="widget-head"><h4>${t("hand", 18)} Neighbours need help</h4><a href="#/help" class="small">See all</a></div>
        ${I.length ? I.map((i) => `<a class="widget-item" href="#/help/${i.id}">${CA(i, 34)}<div><strong>${y(i.title)}</strong><small class="muted">${y(i.author_name)} \xB7 ${LA(i.created_at)}${i.urgency === "high" ? ' \xB7 <span class="text-danger">Urgent</span>' : ""}</small></div></a>`).join("") : '<p class="muted small">No open requests \u2014 great neighbourhood!</p>'}
      </div>`);
    } catch {
      iI(null);
    }
  }
  async function Ii(A, { params: g, query: I }) {
    let C = await k(`/posts/${g.id}`),
      i = () => {
        ((A.innerHTML = `
      <a class="back-link" href="javascript:history.back()">${t("back", 18)} Back</a>
      <div id="post-wrap">${qg(C, { full: !0 })}</div>
      ${
        C.can_edit && C.type === "issue"
          ? `<div class="card card-pad status-bar"><span class="strong">Progress</span>
        <div class="seg seg-sm">${["open", "in_progress", "resolved"].map((h) => `<button class="seg-btn ${C.status === h ? "active" : ""}" data-status="${h}">${bI[h]}</button>`).join("")}</div></div>`
          : ""
      }
      <section class="card card-pad">
        <div class="section-head"><h3>${t("vote", 20)} Gatherings</h3>${C.is_member ? `<button class="btn btn-sm btn-primary" id="new-poll">${t("plus", 16)} Propose a date</button>` : ""}</div>
        <p class="muted small">Pick a time when neighbours can meet and solve this together. Vote for every date that works for you.</p>
        <div id="polls">${kA()}</div>
        ${C.events.length ? `<div class="linked-events"><h4>Scheduled</h4>${C.events.map((h) => `<a class="ev-row" href="#/events?e=${h.id}">${t("calendar", 16)} <strong>${y(h.title)}</strong> <span class="muted">${Rg(h.starts_at)}${h.location ? " \xB7 " + y(h.location) : ""}</span></a>`).join("")}</div>` : ""}
      </section>
      <section class="card card-pad" id="comments">
        <h3>Discussion <span class="muted">(${C.comments.length})</span></h3>
        <div class="comments">${C.comments.map(E).join("") || '<p class="muted small" id="no-comments">No comments yet. Start the conversation!</p>'}</div>
        ${C.is_member || H.user.role === "admin" ? `<form class="comment-form" id="comment-form">${CA(H.user, 36)}<textarea class="input" id="comment-input" rows="1" placeholder="Write a comment\u2026" required></textarea><button class="btn btn-primary btn-icon" aria-label="Send">${t("send", 18)}</button></form>` : `<div class="notice">${t("lock", 16)} <a href="#/c/${C.community_id}">Join ${y(C.community_name)}</a> to comment and vote.</div>`}
      </section>`),
          Tg(r("#post-wrap", A), () => C, {
            onDeleted: () => (location.hash = "#/"),
            onChange: a,
          }),
          yA("[data-status]", A).forEach(
            (h) =>
              (h.onclick = async () => {
                try {
                  (await k(`/posts/${C.id}`, {
                    method: "PUT",
                    body: { status: h.dataset.status },
                  }),
                    q(
                      `Marked as ${bI[h.dataset.status].toLowerCase()}`,
                      "success",
                    ),
                    a());
                } catch (M) {
                  V(M);
                }
              }),
          ),
          r("#new-poll", A)?.addEventListener("click", () =>
            Vg({ post: C, onCreated: s }),
          ));
        let e = r("#comment-form", A);
        if (e) {
          let h = r("#comment-input", A);
          (h.addEventListener("input", () => {
            ((h.style.height = "auto"),
              (h.style.height = Math.min(h.scrollHeight, 160) + "px"));
          }),
            h.addEventListener("keydown", (M) => {
              M.key === "Enter" &&
                !M.shiftKey &&
                (M.preventDefault(), e.requestSubmit());
            }),
            (e.onsubmit = async (M) => {
              M.preventDefault();
              let J = h.value.trim();
              if (J)
                try {
                  let d = await k(`/posts/${C.id}/comments`, {
                    method: "POST",
                    body: { body: J },
                  });
                  (C.comments.push(d),
                    C.comment_count++,
                    r("#no-comments", A)?.remove(),
                    r(".comments", A).insertAdjacentHTML("beforeend", E(d)),
                    (h.value = ""),
                    (h.style.height = "auto"));
                } catch (d) {
                  V(d);
                }
            }));
        }
        (r(".comments", A).addEventListener("click", async (h) => {
          let M = h.target.closest("[data-del-comment]"),
            J = h.target.closest("[data-report-comment]");
          if (J) return Ng("comment", +J.dataset.reportComment);
          if (M && (await MA("Delete this comment?", { okText: "Delete" })))
            try {
              (await k(`/posts/comments/${M.dataset.delComment}`, {
                method: "DELETE",
              }),
                M.closest(".comment").remove());
            } catch (d) {
              V(d);
            }
        }),
          s(),
          I.c &&
            setTimeout(() => {
              (r("#comments", A)?.scrollIntoView({ behavior: "smooth" }),
                r("#comment-input", A)?.focus());
            }, 100));
      },
      E = (e) => `<div class="comment">
    <a href="#/profile/${e.user_id}">${CA(e, 34)}</a>
    <div class="comment-main"><div class="comment-bubble"><a class="strong" href="#/profile/${e.user_id}">${y(e.author_name || "Former member")}</a><div>${CQ(e.body)}</div></div>
    <div class="comment-meta muted small">${LA(e.created_at)}
      ${e.user_id === H.user.id || C.can_edit ? `\xB7 <button class="link-btn" data-del-comment="${e.id}">Delete</button>` : ""}
      ${e.user_id !== H.user.id ? `\xB7 <button class="link-btn" data-report-comment="${e.id}">Report</button>` : ""}</div></div></div>`,
      s = async () => {
        let e = r("#polls", A);
        if (!e) return;
        let h = await k(`/polls?post=${C.id}`);
        ((e.innerHTML = h.length
          ? h.map(EQ).join("")
          : `<div class="empty-sm muted">${t("vote", 18)} No gathering proposed yet.</div>`),
          iQ(e, h, s));
      },
      a = async () => {
        ((C = await k(`/posts/${g.id}`)), i());
      };
    (i(),
      iI(`<div class="card widget"><div class="widget-head"><h4>About this post</h4></div>
    <div class="kv"><span class="muted">Community</span><a href="#/c/${C.community_id}">${y(C.community_name)}</a></div>
    <div class="kv"><span class="muted">Type</span><span>${C.type === "issue" ? "Problem report" : "Discussion"}</span></div>
    ${C.type === "issue" ? `<div class="kv"><span class="muted">Status</span>${hI(C.status)}</div>` : ""}
    <div class="kv"><span class="muted">Posted</span><span>${LA(C.created_at)}</span></div>
    ${
      C.likers.length
        ? `<div class="widget-sub">Supported by</div><div class="avatar-stack">${C.likers
            .slice(0, 10)
            .map(
              (e) =>
                `<a href="#/profile/${e.id}" title="${y(e.name)}">${CA(e, 32)}</a>`,
            )
            .join("")}</div>`
        : ""
    }
  </div>`));
  }
  function EQ(A) {
    let g = Math.max(1, ...A.options.map((C) => C.votes)),
      I = A.status !== "open";
    return `<div class="poll ${I ? "closed" : ""}" data-poll="${A.id}">
    <div class="poll-head">
      <div><strong>${y(A.title)}</strong>
        <div class="muted small">${I ? `${t("check", 14)} Confirmed` : `Proposed by ${y(A.creator_name || "a neighbour")}`}${A.location ? ` \xB7 ${t("pin", 13)} ${y(A.location)}` : ""} \xB7 ${A.total_voters} voted</div>
        ${A.description ? `<p class="small">${y(A.description)}</p>` : ""}
      </div>
      ${A.can_finalize || A.created_by === H.user.id ? `<button class="icon-btn icon-btn-sm" data-poll-more>${t("more", 18)}</button>` : ""}
    </div>
    <div class="poll-opts">
      ${A.options
        .map(
          (
            C,
          ) => `<button class="poll-opt ${C.voted ? "voted" : ""} ${A.final_option_id === C.id ? "final" : ""}" data-vote="${C.id}" ${I ? "disabled" : ""}>
        <span class="poll-bar" style="width:${(C.votes / g) * 100}%"></span>
        <span class="poll-check">${t(C.voted || A.final_option_id === C.id ? "check" : "calendar", 15)}</span>
        <span class="poll-label">${Rg(C.starts_at)}</span>
        <span class="poll-voters">${C.voters
          .slice(0, 4)
          .map((i) => CA(i, 22))
          .join("")}</span>
        <span class="poll-count">${C.votes}</span>
      </button>`,
        )
        .join("")}
    </div>
    ${
      I
        ? A.event_id
          ? `<div class="poll-foot"><a class="btn btn-sm btn-outline" href="#/events?e=${A.event_id}">${t("calendar", 15)} View event</a></div>`
          : ""
        : `<div class="poll-foot"><button class="link-btn" data-add-opt>${t("plus", 14)} Suggest another time</button>
      ${A.can_finalize ? `<button class="btn btn-sm btn-primary" data-finalize>${t("check", 15)} Confirm best date</button>` : ""}</div>`
    }
  </div>`;
  }
  function iQ(A, g, I) {
    A.onclick = async (C) => {
      let i = C.target.closest("[data-poll]");
      if (!i) return;
      let E = g.find((s) => s.id === +i.dataset.poll);
      if (E)
        try {
          let s = C.target.closest("[data-vote]");
          if (s && !s.disabled)
            return (
              await k(`/polls/${E.id}/vote`, {
                method: "POST",
                body: { option_id: +s.dataset.vote },
              }),
              I()
            );
          if (C.target.closest("[data-add-opt]")) {
            let e = GA({
              title: "Suggest another time",
              size: "modal-sm",
              body: `<input class="input" type="datetime-local" id="opt-dt" value="${dI(new Date(Date.now() + 864e5))}">`,
              foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>Add</button>',
            });
            e.el.querySelector("[data-ok]").onclick = async () => {
              try {
                (await k(`/polls/${E.id}/options`, {
                  method: "POST",
                  body: { starts_at: e.el.querySelector("#opt-dt").value },
                }),
                  e.close(),
                  I());
              } catch (h) {
                V(h);
              }
            };
            return;
          }
          if (C.target.closest("[data-finalize]")) {
            let e = [...E.options].sort((M, J) => J.votes - M.votes)[0],
              h = GA({
                title: "Confirm the gathering date",
                size: "modal-sm",
                body: `<p class="muted small">This closes voting, adds the event to the calendar and notifies everyone.</p><div class="stack">${E.options.map((M) => `<label class="radio-row"><input type="radio" name="fin" value="${M.id}" ${M.id === e.id ? "checked" : ""}><span>${Rg(M.starts_at)}</span><span class="muted small">${M.votes} vote${M.votes === 1 ? "" : "s"}</span></label>`).join("")}</div>`,
                foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-ok>Confirm & create event</button>',
              });
            h.el.querySelector("[data-ok]").onclick = async () => {
              let M = +h.el.querySelector("input[name=fin]:checked").value;
              try {
                (await k(`/polls/${E.id}/finalize`, {
                  method: "POST",
                  body: { option_id: M },
                }),
                  h.close(),
                  q(
                    "Date confirmed \u2014 event added to the calendar \u{1F389}",
                    "success",
                  ),
                  I());
              } catch (J) {
                V(J);
              }
            };
            return;
          }
          let a = C.target.closest("[data-poll-more]");
          a &&
            oI(a, [
              {
                label: "Delete poll",
                icon: "trash",
                danger: !0,
                action: async () => {
                  (await MA("Delete this poll?", { okText: "Delete" })) &&
                    (await k(`/polls/${E.id}`, { method: "DELETE" }).catch(V),
                    I());
                },
              },
            ]);
        } catch (s) {
          V(s);
        }
    };
  }
  function Vg({ post: A, communityId: g, onCreated: I } = {}) {
    if (!A && !H.communities.length)
      return q("Join a community first.", "error");
    let C = new Date();
    (C.setDate(C.getDate() + 2), C.setHours(10, 0, 0, 0));
    let i = new Date();
    (i.setDate(i.getDate() + ((6 - i.getDay() + 7) % 7 || 7)),
      i.setHours(9, 0, 0, 0));
    let E = new Date(i);
    E.setDate(i.getDate() + 1);
    let s = GA({
        title: "Propose a gathering",
        body: `<form id="poll-form" class="stack">
      ${A ? `<div class="notice">${t("alert", 16)} For: <strong>${y(A.title)}</strong></div>` : `<label class="form-group"><span>Community</span><select class="input" name="community_id">${Qg(g)}</select></label>`}
      <label class="form-group"><span>What are we doing?</span><input class="input" name="title" required maxlength="160" value="${A ? y(`Fix: ${A.title}`.slice(0, 160)) : ""}" placeholder="e.g. Clean-up drive at Gate 2"></label>
      <label class="form-group"><span>Meeting point</span><input class="input" name="location" value="${y(A?.location || "")}" placeholder="Where should everyone meet?"></label>
      <label class="form-group"><span>Notes (optional)</span><textarea class="input" name="description" rows="2" placeholder="What to bring, how long it takes\u2026"></textarea></label>
      <div class="form-group"><span>Suggested dates & times</span>
        <div id="opts" class="stack-sm">
          ${[i, E, C].map((h) => `<div class="input-group"><input class="input" type="datetime-local" name="opt" value="${dI(h)}" required><button type="button" class="btn btn-ghost" data-rm>${t("x", 16)}</button></div>`).join("")}
        </div>
        <button type="button" class="link-btn" id="add-opt">${t("plus", 14)} Add another option</button>
      </div>
    </form>`,
        foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="poll-form">${t("vote", 18)} Start vote</button>`,
      }),
      a = s.el.querySelector("form"),
      e = r("#opts", a);
    ((r("#add-opt", a).onclick = () =>
      e.insertAdjacentHTML(
        "beforeend",
        `<div class="input-group"><input class="input" type="datetime-local" name="opt" required><button type="button" class="btn btn-ghost" data-rm>${t("x", 16)}</button></div>`,
      )),
      (e.onclick = (h) => {
        let M = h.target.closest("[data-rm]");
        M && e.children.length > 1 && M.parentElement.remove();
      }),
      (a.onsubmit = async (h) => {
        h.preventDefault();
        let M = new FormData(a),
          J = {
            title: M.get("title"),
            location: M.get("location"),
            description: M.get("description"),
            options: M.getAll("opt").filter(Boolean),
          };
        A ? (J.post_id = A.id) : (J.community_id = M.get("community_id"));
        try {
          let d = await k("/polls", { method: "POST", body: J });
          (s.close(),
            q("Vote started \u2014 neighbours have been notified", "success"),
            I?.(d));
        } catch (d) {
          V(d);
        }
      }));
  }
  var VQ = (A) => {
    let g = RI(A.starts_at);
    return `<a class="ev-item ${g < new Date() ? "past" : ""}" href="#/events?e=${A.id}" data-event="${A.id}">
    <div class="date-badge"><b>${g.getDate()}</b><span>${g.toLocaleString(void 0, { month: "short" })}</span></div>
    <div class="grow"><strong>${y(A.title)}</strong>
      <div class="muted small">${g.toLocaleDateString(void 0, { weekday: "short" })}, ${xQ(A.starts_at)} \xB7 ${y(A.community_name)}${A.location ? ` \xB7 ${t("pin", 12)} ${y(A.location)}` : ""}</div></div>
    <div class="ev-side">${A.my_rsvp === "going" ? '<span class="pill pill-resolved">Going</span>' : A.my_rsvp === "maybe" ? '<span class="pill pill-in_progress">Maybe</span>' : ""}<small class="muted">${A.going_count} going</small></div>
  </a>`;
  };
  async function gi(A, { query: g }) {
    let I = new Date(),
      C = new Date(I.getFullYear(), I.getMonth(), 1),
      i = hg(I),
      E = [],
      s = "mine";
    A.innerHTML = `
    <div class="page-head"><div><h1>Events & gatherings</h1><p class="muted">Community meetups, clean-up drives and celebrations.</p></div>
      <div class="row"><button class="btn btn-outline" id="new-poll">${t("vote", 18)}<span class="hide-sm">Date poll</span></button><button class="btn btn-primary" id="new-ev">${t("plus", 18)} New event</button></div></div>
    <section class="card cal">
      <div class="cal-head">
        <button class="icon-btn" id="prev" aria-label="Previous month">${t("left")}</button>
        <h2 id="cal-title"></h2>
        <button class="icon-btn" id="next" aria-label="Next month">${t("right")}</button>
        <button class="btn btn-sm btn-ghost" id="today">Today</button>
        <select class="input input-sm ml-auto" id="cal-scope"><option value="mine">My communities</option><option value="all">All public</option></select>
      </div>
      <div class="cal-grid cal-dow">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div>${d}</div>`).join("")}</div>
      <div class="cal-grid" id="cal-days"></div>
    </section>
    <section class="card card-pad"><div class="section-head"><h3 id="day-title"></h3><button class="btn btn-sm btn-ghost" id="add-day">${t("plus", 15)} Add</button></div><div class="ev-list" id="day-list"></div></section>
    <section class="card card-pad"><h3>${t("vote", 20)} Open date polls</h3><p class="muted small">Vote for the times that suit you \u2014 the organiser confirms the most popular one.</p><div id="open-polls">${kA()}</div></section>`;
    let a = r("#cal-days", A),
      e = () => {
        r("#cal-title", A).textContent = C.toLocaleString(void 0, {
          month: "long",
          year: "numeric",
        });
        let d = new Date(C);
        d.setDate(1 - ((C.getDay() + 6) % 7));
        let T = {};
        E.forEach((UA) => {
          let RA = UA.starts_at.slice(0, 10);
          (T[RA] || (T[RA] = [])).push(UA);
        });
        let z = "";
        for (let UA = 0; UA < 42; UA++) {
          let RA = new Date(d);
          RA.setDate(d.getDate() + UA);
          let NA = hg(RA),
            bA = T[NA] || [];
          z += `<button class="cal-day ${RA.getMonth() !== C.getMonth() ? "other" : ""} ${NA === hg(new Date()) ? "today" : ""} ${NA === i ? "selected" : ""}" data-day="${NA}">
        <span class="cal-num">${RA.getDate()}</span>
        <span class="cal-evs">${bA
          .slice(0, 2)
          .map(
            (AI) =>
              `<span class="cal-ev" style="--c:hsl(${(AI.community_id * 67) % 360} 65% 45%)">${xQ(AI.starts_at).replace(":00", "")} ${y(AI.title)}</span>`,
          )
          .join(
            "",
          )}${bA.length > 2 ? `<span class="cal-more">+${bA.length - 2} more</span>` : ""}</span>
        <span class="cal-dots">${bA
          .slice(0, 3)
          .map(() => "<i></i>")
          .join("")}</span>
      </button>`;
        }
        ((a.innerHTML = z), h());
      },
      h = () => {
        let d = RI(`${i}T00:00`);
        r("#day-title", A).textContent = d.toLocaleDateString(void 0, {
          weekday: "long",
          day: "numeric",
          month: "long",
        });
        let T = E.filter((z) => z.starts_at.startsWith(i));
        r("#day-list", A).innerHTML = T.length
          ? T.map(VQ).join("")
          : '<p class="muted small">Nothing planned for this day.</p>';
      },
      M = async () => {
        let d = new Date(C);
        d.setDate(1 - ((C.getDay() + 6) % 7));
        let T = new Date(d);
        (T.setDate(d.getDate() + 42),
          (E = await k(`/events?scope=${s}&from=${hg(d)}&to=${hg(T)}`)),
          e());
      },
      J = async () => {
        let d = await k("/polls?status=open"),
          T = r("#open-polls", A);
        ((T.innerHTML = d.length
          ? d
              .map(
                (z) =>
                  `${z.post_title ? `<a class="small muted poll-ctx" href="#/post/${z.post_id}">${t("alert", 13)} ${y(z.post_title)}</a>` : `<div class="small muted poll-ctx">${y(z.community_name)}</div>`}${EQ(z)}`,
              )
              .join("")
          : '<p class="muted small">No open polls right now.</p>'),
          iQ(T, d, () => {
            (J(), M());
          }));
      };
    ((a.onclick = (d) => {
      let T = d.target.closest("[data-day]");
      T &&
        ((i = T.dataset.day),
        yA(".cal-day", a).forEach((z) =>
          z.classList.toggle("selected", z.dataset.day === i),
        ),
        h());
    }),
      (r("#prev", A).onclick = () => {
        (C.setMonth(C.getMonth() - 1), M());
      }),
      (r("#next", A).onclick = () => {
        (C.setMonth(C.getMonth() + 1), M());
      }),
      (r("#today", A).onclick = () => {
        ((C = new Date(I.getFullYear(), I.getMonth(), 1)),
          (i = hg(new Date())),
          M());
      }),
      (r("#cal-scope", A).onchange = (d) => {
        ((s = d.target.value), M());
      }),
      (r("#new-ev", A).onclick = () => Gg({ onSaved: M })),
      (r("#add-day", A).onclick = () => Gg({ date: i, onSaved: M })),
      (r("#new-poll", A).onclick = () => Vg({ onCreated: J })),
      A.addEventListener("click", (d) => {
        let T = d.target.closest("[data-event]");
        T && (d.preventDefault(), oQ(+T.dataset.event, M));
      }),
      await M(),
      J(),
      g.e && oQ(+g.e, M),
      k(`/events?from=${encodeURIComponent(dI(new Date()))}&limit=6`)
        .then((d) =>
          iI(
            `<div class="card widget"><div class="widget-head"><h4>${t("clock", 18)} Coming up</h4></div><div class="ev-list compact">${d.map(VQ).join("") || '<p class="muted small">No upcoming events.</p>'}</div></div>`,
          ),
        )
        .catch(() => {}));
  }
  async function oQ(A, g) {
    let I;
    try {
      I = await k(`/events/${A}`);
    } catch (s) {
      return V(s);
    }
    let C = I.attendees.filter((s) => s.status === "going"),
      i = I.attendees.filter((s) => s.status === "maybe"),
      E = GA({
        title: "Event details",
        body: `<div class="ev-detail">
      <div class="ev-detail-head"><div class="date-badge date-badge-lg"><b>${RI(I.starts_at).getDate()}</b><span>${RI(I.starts_at).toLocaleString(void 0, { month: "short" })}</span></div>
        <div><h2>${y(I.title)}</h2><div class="muted small"><a href="#/c/${I.community_id}">${y(I.community_name)}</a> \xB7 by ${y(I.creator_name || "a neighbour")}</div></div></div>
      <div class="kv"><span class="muted">${t("clock", 16)} When</span><span>${Rg(I.starts_at)}${I.ends_at ? ` \u2013 ${xQ(I.ends_at)}` : ""}</span></div>
      ${I.location ? `<div class="kv"><span class="muted">${t("pin", 16)} Where</span><span>${y(I.location)}</span></div>` : ""}
      ${I.post_title ? `<div class="kv"><span class="muted">${t("alert", 16)} For</span><a href="#/post/${I.post_id}">${y(I.post_title)}</a></div>` : ""}
      ${I.description ? `<p>${kI(I.description)}</p>` : ""}
      ${
        I.is_member
          ? `<div class="form-group"><span>Are you going?</span><div class="seg">${[
              ["going", "Going"],
              ["maybe", "Maybe"],
              ["not_going", "Can't go"],
            ]
              .map(
                ([s, a]) =>
                  `<button class="seg-btn ${I.my_rsvp === s ? "active" : ""}" data-rsvp="${s}">${a}</button>`,
              )
              .join("")}</div></div>`
          : ""
      }
      <div class="widget-sub">${C.length} going${i.length ? ` \xB7 ${i.length} maybe` : ""}</div>
      <div class="avatar-stack">${I.attendees.map((s) => `<a href="#/profile/${s.id}" title="${y(s.name)} (${s.status})">${CA(s, 34)}</a>`).join("") || '<span class="muted small">No one yet</span>'}</div>
    </div>`,
        foot: `${I.can_edit ? `<button class="btn btn-danger-ghost mr-auto" data-del>${t("trash", 16)} Cancel event</button><button class="btn btn-ghost" data-edit>${t("edit", 16)} Edit</button>` : ""}<button class="btn btn-outline" data-ics>${t("calendar", 16)} Add to my calendar</button>`,
      });
    (E.el.querySelectorAll("[data-rsvp]").forEach(
      (s) =>
        (s.onclick = async () => {
          try {
            (await k(`/events/${I.id}/rsvp`, {
              method: "POST",
              body: { status: s.dataset.rsvp },
            }),
              E.close(),
              q("RSVP saved", "success"),
              g?.(),
              oQ(A, g));
          } catch (a) {
            V(a);
          }
        }),
    ),
      (E.el.querySelector("[data-ics]").onclick = () => Ss(I)),
      E.el.querySelector("[data-edit]")?.addEventListener("click", () => {
        (E.close(), Gg({ event: I, onSaved: g }));
      }),
      E.el.querySelector("[data-del]")?.addEventListener("click", async () => {
        if (
          await MA("Cancel this event? Attendees will be notified.", {
            okText: "Cancel event",
          })
        )
          try {
            (await k(`/events/${I.id}`, { method: "DELETE" }),
              E.close(),
              q("Event cancelled", "success"),
              g?.());
          } catch (s) {
            V(s);
          }
      }));
  }
  function Ss(A) {
    let g = (E) => E.replace(/[-:]/g, "") + "00",
      I =
        A.ends_at ||
        (() => {
          let E = RI(A.starts_at);
          return (E.setHours(E.getHours() + 1), dI(E));
        })(),
      C = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Neighbourly//EN",
        "BEGIN:VEVENT",
        `UID:nb-${A.id}@neighbourly`,
        `DTSTART:${g(A.starts_at)}`,
        `DTEND:${g(I)}`,
        `SUMMARY:${A.title}`,
        `LOCATION:${A.location || ""}`,
        `DESCRIPTION:${(A.description || "").replace(/\n/g, "\\n")}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ].join(`\r
`),
      i = document.createElement("a");
    ((i.href = URL.createObjectURL(new Blob([C], { type: "text/calendar" }))),
      (i.download = `${A.title.replace(/[^\w]+/g, "-")}.ics`),
      i.click());
  }
  function Gg({ communityId: A, event: g, date: I, onSaved: C } = {}) {
    if (!g && !H.communities.length) {
      (q("Join a community first.", "error"),
        (location.hash = "#/communities"));
      return;
    }
    let i = I
        ? `${I}T10:00`
        : (() => {
            let s = new Date(Date.now() + 864e5);
            return (s.setHours(10, 0, 0, 0), dI(s));
          })(),
      E = GA({
        title: g ? "Edit event" : "Create an event",
        body: `<form id="ev-form" class="stack">
      ${g ? "" : `<label class="form-group"><span>Community</span><select class="input" name="community_id">${Qg(A)}</select></label>`}
      <label class="form-group"><span>Title</span><input class="input" name="title" required maxlength="160" value="${y(g?.title || "")}" placeholder="e.g. Monthly residents' meeting"></label>
      <div class="grid-2">
        <label class="form-group"><span>Starts</span><input class="input" type="datetime-local" name="starts_at" required value="${g?.starts_at || i}"></label>
        <label class="form-group"><span>Ends (optional)</span><input class="input" type="datetime-local" name="ends_at" value="${g?.ends_at || ""}"></label>
      </div>
      <label class="form-group"><span>Location</span><input class="input" name="location" value="${y(g?.location || "")}" placeholder="Clubhouse, park, Gate 2\u2026"></label>
      <label class="form-group"><span>Description</span><textarea class="input" name="description" rows="3">${y(g?.description || "")}</textarea></label>
    </form>`,
        foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="ev-form">${g ? "Save" : "Create event"}</button>`,
      });
    E.el.querySelector("form").onsubmit = async (s) => {
      s.preventDefault();
      let a = Object.fromEntries(new FormData(s.target)),
        e = E.el.querySelector("[form=ev-form]");
      nA(e);
      try {
        (await k(g ? `/events/${g.id}` : "/events", {
          method: g ? "PUT" : "POST",
          body: a,
        }),
          E.close(),
          q(
            g ? "Event updated" : "Event created \u2014 members notified",
            "success",
          ),
          C ? C() : (location.hash = "#/events"));
      } catch (h) {
        (V(h), nA(e, !1));
      }
    };
  }
  var OC = {
      plumber: "droplet",
      electrician: "zap",
      carpenter: "wrench",
      painter: "edit",
      "ac technician": "sun",
      mechanic: "settings",
      cleaner: "sparkle",
      "house help": "home",
      gardener: "tree",
      "pest control": "shield",
      tutor: "user",
    },
    vC = (A) => `tel:${String(A).replace(/[^\d+]/g, "")}`,
    Qi = (A) => `https://wa.me/${String(A).replace(/[^\d]/g, "")}`,
    WC = (A) => `<article class="card spec-card" data-spec="${A.id}">
  <div class="spec-top">
    <span class="spec-ic" style="--tint:${ng(A.profession)}">${t(OC[A.profession.toLowerCase()] || "wrench", 22)}</span>
    <div class="grow"><button class="strong spec-name link-btn" data-open>${y(A.name)}</button>
      <div><span class="tag">${y(A.profession)}</span></div></div>
  </div>
  <div class="spec-rating">${qQ(A.rating)}<span class="small muted">${A.review_count ? `${A.rating} \xB7 ${A.review_count} review${A.review_count === 1 ? "" : "s"}` : "No reviews yet"}</span></div>
  ${A.area ? `<div class="small muted">${t("pin", 13)} ${y(A.area)}</div>` : ""}
  ${A.description ? `<p class="small spec-desc">${y(A.description)}</p>` : ""}
  <div class="small muted spec-by">Recommended by ${y(A.added_by_name || "a neighbour")} \xB7 ${y(A.community_name)}</div>
  <div class="spec-actions">
    <a class="btn btn-primary btn-sm" href="${vC(A.phone)}">${t("phone", 15)} ${y(A.phone)}</a>
    <a class="btn btn-outline btn-sm btn-icon" href="${Qi(A.phone)}" target="_blank" rel="noopener" title="WhatsApp">${t("whatsapp", 16)}</a>
    <button class="btn btn-ghost btn-sm" data-open>Reviews</button>
  </div>
</article>`;
  function ZC(A, g) {
    A.onclick = (I) => {
      let C = I.target.closest("[data-spec]");
      C && I.target.closest("[data-open]") && XC(+C.dataset.spec, g);
    };
  }
  async function Ci(A, { query: g }) {
    let I = "",
      C = "",
      i = "mine";
    A.innerHTML = `
    <div class="page-head"><div><h1>Local specialists</h1><p class="muted">Trusted help recommended by your neighbours.</p></div>
      <button class="btn btn-primary" id="add-spec">${t("plus", 18)} Recommend someone</button></div>
    <div class="toolbar">
      <div class="search-inline grow">${t("search", 16)}<input class="input" id="spec-q" placeholder="Search name, service or area"></div>
      <select class="input input-sm" id="spec-scope"><option value="mine">My communities</option><option value="all">All public</option></select>
    </div>
    <div class="chips chips-scroll" id="prof-chips"><button class="chip active" data-prof="">All</button>${TC.filter(
      (e) => e !== "Other",
    )
      .map(
        (e) =>
          `<button class="chip" data-prof="${e}">${t(OC[e.toLowerCase()] || "wrench", 14)} ${e}</button>`,
      )
      .join("")}</div>
    <div class="spec-grid" id="spec-list">${kA()}</div>`;
    let E = r("#spec-list", A),
      s = async () => {
        let e = new URLSearchParams({
            scope: i,
            ...(I && { profession: I }),
            ...(C && { q: C }),
          }),
          h = await k(`/specialists?${e}`);
        ((E.innerHTML = h.length
          ? h.map(WC).join("")
          : `<div class="card span-all">${KA("wrench", "No specialists found", "Know someone good? Recommend them so your neighbours can find them too.", `<button class="btn btn-primary" data-empty-add>${t("plus", 18)} Recommend someone</button>`)}</div>`),
          r("[data-empty-add]", E)?.addEventListener("click", () =>
            Mg({ onSaved: s }),
          ));
      };
    (ZC(E, s),
      yA("#prof-chips .chip", A).forEach(
        (e) =>
          (e.onclick = () => {
            (yA("#prof-chips .chip", A).forEach((h) =>
              h.classList.remove("active"),
            ),
              e.classList.add("active"),
              (I = e.dataset.prof),
              s());
          }),
      ));
    let a;
    ((r("#spec-q", A).oninput = (e) => {
      (clearTimeout(a),
        (a = setTimeout(() => {
          ((C = e.target.value.trim()), s());
        }, 250)));
    }),
      (r("#spec-scope", A).onchange = (e) => {
        ((i = e.target.value), s());
      }),
      (r("#add-spec", A).onclick = () => Mg({ onSaved: s })),
      await s(),
      g.s && XC(+g.s, s),
      iI(`<div class="card widget"><div class="widget-head"><h4>${t("shield", 18)} Stay safe</h4></div>
    <ul class="tips small"><li>Agree on the price before work starts.</li><li>Ask for ID for first-time visits.</li><li>Leave an honest review to help neighbours.</li><li>Report wrong numbers or bad experiences.</li></ul></div>`));
  }
  async function XC(A, g) {
    let I;
    try {
      I = await k(`/specialists/${A}`);
    } catch (s) {
      return V(s);
    }
    let C = I.reviews.find((s) => s.user_id === H.user.id),
      i = GA({
        title: y(I.name),
        body: `<div class="spec-detail">
      <div class="spec-top"><span class="spec-ic spec-ic-lg" style="--tint:${ng(I.profession)}">${t(OC[I.profession.toLowerCase()] || "wrench", 28)}</span>
        <div><span class="tag">${y(I.profession)}</span><div class="spec-rating">${qQ(I.rating, 16)}<span class="muted small">${I.review_count ? `${I.rating} out of 5 \xB7 ${I.review_count} reviews` : "No reviews yet"}</span></div></div></div>
      <div class="kv"><span class="muted">${t("phone", 15)} Phone</span><a href="${vC(I.phone)}" class="strong">${y(I.phone)}</a></div>
      ${I.area ? `<div class="kv"><span class="muted">${t("pin", 15)} Area</span><span>${y(I.area)}</span></div>` : ""}
      <div class="kv"><span class="muted">${t("user", 15)} Recommended by</span><a href="#/profile/${I.added_by}">${y(I.added_by_name || "\u2014")}</a></div>
      ${I.description ? `<p>${kI(I.description)}</p>` : ""}
      <div class="row"><a class="btn btn-primary grow" href="${vC(I.phone)}">${t("phone", 16)} Call</a><a class="btn btn-outline grow" href="${Qi(I.phone)}" target="_blank" rel="noopener">${t("whatsapp", 16)} WhatsApp</a></div>
      ${
        I.is_member
          ? `<form class="review-form" id="rev-form"><strong>${C ? "Update your review" : "Leave a review"}</strong>
        <div class="star-input">${[1, 2, 3, 4, 5].map((s) => `<label><input type="radio" name="rating" value="${s}" ${C?.rating === s ? "checked" : ""}>${t("star", 26)}</label>`).join("")}</div>
        <textarea class="input" name="comment" rows="2" placeholder="How was your experience?">${y(C?.comment || "")}</textarea>
        <button class="btn btn-primary btn-sm">Submit review</button></form>`
          : ""
      }
      <h4>Reviews</h4>
      <div class="reviews">${I.reviews.map((s) => `<div class="review">${CA(s, 32)}<div><div><strong>${y(s.author_name)}</strong> ${qQ(s.rating, 12)}</div><div class="small">${y(s.comment)}</div><small class="muted">${LA(s.created_at)}</small></div></div>`).join("") || '<p class="muted small">No reviews yet.</p>'}</div>
    </div>`,
        foot: `${I.can_edit ? `<button class="btn btn-danger-ghost mr-auto" data-del>${t("trash", 16)} Remove</button><button class="btn btn-ghost" data-edit>${t("edit", 16)} Edit</button>` : ""}<button class="btn btn-ghost" data-report>${t("flag", 16)} Report</button>`,
      }),
      E = i.el.querySelector("#rev-form");
    if (E) {
      let s = () => {
        let a = +(E.querySelector("input:checked")?.value || 0);
        yA(".star-input label", E).forEach((e, h) =>
          e.classList.toggle("on", h < a),
        );
      };
      (E.addEventListener("change", s),
        s(),
        (E.onsubmit = async (a) => {
          a.preventDefault();
          let e = Object.fromEntries(new FormData(E));
          if (!e.rating) return q("Pick a star rating", "error");
          try {
            (await k(`/specialists/${I.id}/reviews`, {
              method: "POST",
              body: e,
            }),
              i.close(),
              q("Thanks for your review!", "success"),
              g?.(),
              XC(A, g));
          } catch (h) {
            V(h);
          }
        }));
    }
    ((i.el.querySelector("[data-report]").onclick = () =>
      Ng("specialist", I.id)),
      i.el.querySelector("[data-edit]")?.addEventListener("click", () => {
        (i.close(), Mg({ specialist: I, onSaved: g }));
      }),
      i.el.querySelector("[data-del]")?.addEventListener("click", async () => {
        if (
          await MA(`Remove ${I.name} from the directory?`, { okText: "Remove" })
        )
          try {
            (await k(`/specialists/${I.id}`, { method: "DELETE" }),
              i.close(),
              q("Removed", "success"),
              g?.());
          } catch (s) {
            V(s);
          }
      }));
  }
  function Mg({ communityId: A, specialist: g, onSaved: I } = {}) {
    if (!g && !H.communities.length) {
      (q("Join a community first.", "error"),
        (location.hash = "#/communities"));
      return;
    }
    let C = g || {},
      i = GA({
        title: g ? "Edit specialist" : "Recommend a specialist",
        body: `<form id="spec-form" class="stack">
      ${g ? "" : `<label class="form-group"><span>Share with community</span><select class="input" name="community_id">${Qg(A)}</select></label>`}
      <div class="grid-2">
        <label class="form-group"><span>Name</span><input class="input" name="name" required value="${y(C.name || "")}" placeholder="e.g. Ramesh Patil"></label>
        <label class="form-group"><span>Service</span><input class="input" name="profession" required list="prof-list" value="${y(C.profession || "")}" placeholder="Plumber, Electrician\u2026"><datalist id="prof-list">${TC.map((s) => `<option value="${s}">`).join("")}</datalist></label>
      </div>
      <div class="grid-2">
        <label class="form-group"><span>Phone number</span><input class="input" name="phone" type="tel" required value="${y(C.phone || "")}" placeholder="+91 98765 43210"></label>
        <label class="form-group"><span>Area served</span><input class="input" name="area" value="${y(C.area || "")}" placeholder="e.g. Sector 21 & nearby"></label>
      </div>
      <label class="form-group"><span>Why do you recommend them?</span><textarea class="input" name="description" rows="2" placeholder="Services, pricing, availability\u2026">${y(C.description || "")}</textarea></label>
      ${g ? "" : `<div class="form-group"><span>Your rating (optional)</span><div class="star-input">${[1, 2, 3, 4, 5].map((s) => `<label><input type="radio" name="rating" value="${s}">${t("star", 26)}</label>`).join("")}</div></div>`}
    </form>`,
        foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="spec-form">${g ? "Save" : "Add to directory"}</button>`,
      }),
      E = i.el.querySelector("form");
    (E.addEventListener("change", () => {
      let s = +(E.querySelector("input[name=rating]:checked")?.value || 0);
      yA(".star-input label", E).forEach((a, e) =>
        a.classList.toggle("on", e < s),
      );
    }),
      (E.onsubmit = async (s) => {
        s.preventDefault();
        let a = i.el.querySelector("[form=spec-form]");
        nA(a);
        try {
          (await k(g ? `/specialists/${C.id}` : "/specialists", {
            method: g ? "PUT" : "POST",
            body: Object.fromEntries(new FormData(E)),
          }),
            i.close(),
            q(g ? "Saved" : "Thanks for the recommendation!", "success"),
            I ? I() : (location.hash = "#/specialists"));
        } catch (e) {
          (V(e), nA(a, !1));
        }
      }));
  }
  var jC = { high: "Urgent", medium: "Soon", low: "Whenever" },
    PC = (
      A,
    ) => `<a class="card help-card urg-${A.urgency} ${["completed", "cancelled"].includes(A.status) ? "done" : ""}" href="#/help/${A.id}">
  <div class="help-top">${CA(A, 40)}
    <div class="grow"><strong>${y(A.title)}</strong>
      <div class="muted small">${y(A.author_name || "Neighbour")} \xB7 ${y(A.community_name)} \xB7 ${LA(A.created_at)}</div></div>
    ${hI(A.status)}
  </div>
  ${A.description ? `<p class="small help-desc">${y(A.description.slice(0, 200))}</p>` : ""}
  <div class="help-foot small">
    <span class="tag">${y(BQ[A.category] || A.category)}</span>
    <span class="urg urg-${A.urgency}">${t(A.urgency === "high" ? "alert" : "clock", 13)} ${jC[A.urgency]}</span>
    <span class="muted ml-auto">${t("hand", 14)} ${A.volunteer_count} volunteer${A.volunteer_count === 1 ? "" : "s"}</span>
    ${A.volunteered ? '<span class="pill pill-resolved">You offered</span>' : ""}
  </div></a>`;
  async function Bi(A) {
    let g = "active",
      I = "";
    A.innerHTML = `
    <div class="page-head"><div><h1>Help board</h1><p class="muted">Ask for a hand, or lend one. Small favours make great neighbourhoods.</p></div>
      <button class="btn btn-primary" id="ask">${t("hand", 18)} Ask for help</button></div>
    <div class="toolbar">
      <div class="tabs">${[
        ["active", "Open requests"],
        ["mine", "My requests"],
        ["volunteering", "I'm helping"],
        ["completed", "Completed"],
      ]
        .map(([E, s]) => `<button class="tab" data-tab="${E}">${s}</button>`)
        .join("")}</div>
      <select class="input input-sm" id="help-cat"><option value="">All categories</option>${Object.entries(
        BQ,
      )
        .map(([E, s]) => `<option value="${E}">${s}</option>`)
        .join("")}</select>
    </div>
    <div class="stack" id="help-list">${kA()}</div>`;
    let C = r("#help-list", A),
      i = async () => {
        yA(".tab", A).forEach((a) =>
          a.classList.toggle("active", a.dataset.tab === g),
        );
        let E = new URLSearchParams({ ...(I && { category: I }) });
        (g === "active" && E.set("status", "active"),
          g === "completed" && E.set("status", "completed"),
          g === "mine" && E.set("mine", "1"),
          g === "volunteering" && E.set("volunteering", "1"));
        let s = await k(`/help?${E}`);
        C.innerHTML = s.length
          ? s.map(PC).join("")
          : `<div class="card">${KA("hand", "Nothing here", g === "active" ? "No one needs help right now. Check back later!" : "No requests in this list yet.")}</div>`;
      };
    (yA(".tab", A).forEach(
      (E) =>
        (E.onclick = () => {
          ((g = E.dataset.tab), i());
        }),
    ),
      (r("#help-cat", A).onchange = (E) => {
        ((I = E.target.value), i());
      }),
      (r("#ask", A).onclick = () => sQ({ onSaved: i })),
      await i(),
      iI(`<div class="card widget"><div class="widget-head"><h4>${t("sparkle", 18)} How it works</h4></div>
    <ol class="steps small"><li><strong>Ask</strong> \u2014 post what you need and how urgent it is.</li><li><strong>Neighbours volunteer</strong> \u2014 you get notified instantly.</li><li><strong>Accept & chat</strong> \u2014 pick a helper and message them.</li><li><strong>Mark done</strong> \u2014 and say thanks!</li></ol></div>`));
  }
  async function zC(A, { params: g }) {
    let I = await k(`/help/${g.id}`),
      C = ["open", "in_progress"].includes(I.status);
    A.innerHTML = `
    <a class="back-link" href="#/help">${t("back", 18)} Help board</a>
    <article class="card card-pad help-detail urg-${I.urgency}">
      <div class="help-top">${CA(I, 48)}<div class="grow"><a class="strong" href="#/profile/${I.user_id}">${y(I.author_name)}</a><div class="muted small"><a href="#/c/${I.community_id}">${y(I.community_name)}</a> \xB7 ${LA(I.created_at)}</div></div>
        ${hI(I.status)}${I.can_edit ? `<button class="icon-btn icon-btn-sm" id="help-more">${t("more", 18)}</button>` : ""}</div>
      <h1 class="post-title-lg">${y(I.title)}</h1>
      <div class="help-foot small"><span class="tag">${y(BQ[I.category] || I.category)}</span><span class="urg urg-${I.urgency}">${t(I.urgency === "high" ? "alert" : "clock", 13)} ${jC[I.urgency]}</span></div>
      ${I.description ? `<p>${kI(I.description)}</p>` : ""}
      <div class="row-wrap mt">
        ${!I.is_owner && I.is_member && C ? (I.volunteered ? `<button class="btn btn-outline" id="unvol">${t("x", 16)} Withdraw offer</button>` : `<button class="btn btn-primary btn-lg" id="vol">${t("hand", 18)} I can help</button>`) : ""}
        ${I.is_owner ? "" : `<button class="btn btn-outline" id="dm-owner">${t("chat", 16)} Message ${y(I.author_name.split(" ")[0])}</button>`}
        ${I.is_owner && C ? `<button class="btn btn-primary" data-status="completed">${t("check", 16)} Mark as done</button>` : ""}
      </div>
    </article>
    <section class="card card-pad">
      <h3>Volunteers <span class="muted">(${I.volunteers.length})</span></h3>
      ${
        I.volunteers
          .map(
            (s) => `<div class="member-row" data-uid="${s.user_id}">
        <a href="#/profile/${s.user_id}">${CA(s, 42)}</a>
        <div class="grow"><a class="strong" href="#/profile/${s.user_id}">${y(s.name)}</a> ${s.status === "accepted" ? '<span class="pill pill-resolved">Accepted</span>' : ""}
          ${s.message ? `<div class="small">"${y(s.message)}"</div>` : ""}
          <div class="muted small">${LA(s.created_at)}${s.phone ? ` \xB7 ${t("phone", 12)} <a href="tel:${y(s.phone)}">${y(s.phone)}</a>` : ""}</div></div>
        ${I.is_owner && s.status !== "accepted" && C ? '<button class="btn btn-sm btn-primary" data-accept>Accept</button>' : ""}
        ${s.user_id !== H.user.id ? `<button class="btn btn-sm btn-outline btn-icon" data-dm title="Message">${t("chat", 15)}</button>` : ""}
      </div>`,
          )
          .join("") ||
        `<p class="muted small">No volunteers yet${I.is_owner ? " \u2014 we've notified your neighbours." : ". Be the first!"}</p>`
      }
    </section>`;
    let i = () => zC(A, { params: g });
    (r("#vol", A)?.addEventListener("click", async () => {
      let s = await VC("Offer to help", {
        placeholder: 'Add a short note (e.g. "I can do it this evening")',
        okText: "Send offer",
      });
      if (s !== null)
        try {
          (await k(`/help/${I.id}/volunteer`, {
            method: "POST",
            body: { message: s },
          }),
            q(
              `Thanks! ${I.author_name.split(" ")[0]} has been notified.`,
              "success",
            ),
            i());
        } catch (a) {
          V(a);
        }
    }),
      r("#unvol", A)?.addEventListener("click", async () => {
        (await k(`/help/${I.id}/volunteer`, { method: "DELETE" }).catch(V),
          i());
      }),
      r("#dm-owner", A)?.addEventListener("click", () => Ug(I.user_id)));
    let E = async (s) => {
      try {
        (await k(`/help/${I.id}`, { method: "PUT", body: { status: s } }),
          q(`Marked as ${bI[s].toLowerCase()}`, "success"),
          i());
      } catch (a) {
        V(a);
      }
    };
    (yA("[data-status]", A).forEach(
      (s) => (s.onclick = () => E(s.dataset.status)),
    ),
      r("#help-more", A)?.addEventListener("click", (s) =>
        oI(s.currentTarget, [
          ...["open", "in_progress", "completed", "cancelled"]
            .filter((a) => a !== I.status)
            .map((a) => ({
              label: `Mark ${bI[a].toLowerCase()}`,
              icon: "check",
              action: () => E(a),
            })),
          {
            label: "Delete request",
            icon: "trash",
            danger: !0,
            action: async () => {
              (await MA("Delete this help request?", { okText: "Delete" })) &&
                (await k(`/help/${I.id}`, { method: "DELETE" }).catch(V),
                (location.hash = "#/help"));
            },
          },
        ]),
      ),
      (A.querySelector(".card:last-child").onclick = async (s) => {
        let a = s.target.closest("[data-uid]");
        if (!a) return;
        let e = +a.dataset.uid;
        if (
          (s.target.closest("[data-dm]") && Ug(e),
          s.target.closest("[data-accept]"))
        )
          try {
            (await k(`/help/${I.id}/volunteers/${e}/accept`, {
              method: "POST",
            }),
              q("Volunteer accepted \u2014 they've been notified", "success"),
              i());
          } catch (h) {
            V(h);
          }
      }));
  }
  function sQ({ communityId: A, onSaved: g } = {}) {
    if (!H.communities.length) {
      (q("Join a community first.", "error"),
        (location.hash = "#/communities"));
      return;
    }
    let I = GA({
        title: "Ask neighbours for help",
        body: `<form id="help-form" class="stack">
      <label class="form-group"><span>Community</span><select class="input" name="community_id">${Qg(A)}</select></label>
      <label class="form-group"><span>What do you need?</span><input class="input" name="title" required maxlength="160" placeholder="e.g. Need someone to water my plants this weekend"></label>
      <label class="form-group"><span>Details</span><textarea class="input" name="description" rows="3" placeholder="When, where, anything helpers should know\u2026"></textarea></label>
      <div class="grid-2">
        <label class="form-group"><span>Category</span><select class="input" name="category">${Object.entries(
          BQ,
        )
          .map(([E, s]) => `<option value="${E}">${s}</option>`)
          .join("")}</select></label>
        <label class="form-group"><span>Needed by (optional)</span><input class="input" type="date" name="needed_by"></label>
      </div>
      <div class="form-group"><span>How urgent?</span><div class="seg">${Object.entries(
        jC,
      )
        .reverse()
        .map(
          ([E, s]) =>
            `<label class="seg-btn"><input type="radio" name="urgency" value="${E}" ${E === "medium" ? "checked" : ""} hidden>${s}</label>`,
        )
        .join("")}</div></div>
    </form>`,
        foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="help-form">${t("send", 16)} Post request</button>`,
      }),
      C = I.el.querySelector("form"),
      i = () =>
        yA(".seg label", C).forEach((E) =>
          E.classList.toggle("active", E.querySelector("input").checked),
        );
    (C.addEventListener("change", i),
      i(),
      (C.onsubmit = async (E) => {
        E.preventDefault();
        let s = I.el.querySelector("[form=help-form]");
        nA(s);
        try {
          let a = await k("/help", {
            method: "POST",
            body: Object.fromEntries(new FormData(C)),
          });
          (I.close(),
            q("Request posted \u2014 neighbours notified", "success"),
            g ? g(a) : (location.hash = `#/help/${a.id}`));
        } catch (a) {
          (V(a), nA(s, !1));
        }
      }));
  }
  var ks = (A) => `<article class="card comm-card">
  <a href="#/c/${A.id}" class="comm-cover" style="${Ig(A)}">${A.privacy === "private" ? `<span class="comm-badge">${t("lock", 13)} Private</span>` : ""}</a>
  <div class="comm-body">
    <a href="#/c/${A.id}" class="strong comm-name">${y(A.name)}</a>
    <div class="muted small">${A.location ? `${t("pin", 13)} ${y(A.location)}` : "&nbsp;"}</div>
    <p class="small comm-desc">${y(A.description || "No description yet.")}</p>
    <div class="comm-stats small muted"><span>${t("users", 14)} ${A.member_count} members</span><span>${t("alert", 14)} ${A.open_issues} open</span></div>
    ${ii(A)}
  </div></article>`,
    ii = (A, g = "btn-block") =>
      A.my_status === "active"
        ? `<a class="btn btn-outline ${g}" href="#/c/${A.id}">${t("check", 16)} Joined</a>`
        : A.my_status === "pending"
          ? `<button class="btn btn-ghost ${g}" disabled>${t("clock", 16)} Request sent</button>`
          : `<button class="btn btn-primary ${g}" data-join="${A.id}">${t(A.privacy === "private" ? "lock" : "plus", 16)} ${A.privacy === "private" ? "Request to join" : "Join"}</button>`;
  async function oi(A, g) {
    nA(g);
    try {
      let I = await k(`/communities/${A}/join`, { method: "POST" });
      return (
        await $I(),
        rg(),
        q(
          I.status === "active"
            ? "Welcome to the community! \u{1F389}"
            : "Request sent \u2014 a moderator will review it.",
          "success",
        ),
        I
      );
    } catch (I) {
      (V(I), nA(g, !1));
    }
  }
  async function si(A) {
    let g = H.communities.length ? "mine" : "discover",
      I = "";
    A.innerHTML = `
    <div class="page-head"><div><h1>Communities</h1><p class="muted">Your society, building or neighbourhood groups.</p></div>
      <div class="row"><button class="btn btn-outline" id="join-code">${t("share", 18)} Join with code</button><button class="btn btn-primary" id="new-comm">${t("plus", 18)} New community</button></div></div>
    <div class="toolbar">
      <div class="tabs"><button class="tab" data-tab="mine">My communities</button><button class="tab" data-tab="discover">Discover</button></div>
      <div class="search-inline">${t("search", 16)}<input class="input input-sm" placeholder="Search by name or area" id="comm-q"></div>
    </div>
    <div id="comm-list" class="comm-grid">${kA()}</div>`;
    let C = r("#comm-list", A),
      i = async () => {
        (yA(".tab", A).forEach((a) =>
          a.classList.toggle("active", a.dataset.tab === g),
        ),
          (C.innerHTML = kA()));
        let s = await k(
          `/communities?q=${encodeURIComponent(I)}${g === "mine" ? "&mine=1" : ""}`,
        );
        C.innerHTML = s.length
          ? s.map(ks).join("")
          : KA(
              "users",
              g === "mine"
                ? "You haven't joined any community"
                : "No communities found",
              g === "mine"
                ? "Discover your neighbourhood group or create a new one."
                : "Try a different search, or create one for your area.",
              `<button class="btn btn-primary" data-empty-create>${t("plus", 18)} Create a community</button>`,
            );
      };
    ((C.onclick = async (s) => {
      let a = s.target.closest("[data-join]");
      (a && (await oi(+a.dataset.join, a)) && i(),
        s.target.closest("[data-empty-create]") && vg());
    }),
      yA(".tab", A).forEach(
        (s) =>
          (s.onclick = () => {
            ((g = s.dataset.tab), i());
          }),
      ));
    let E;
    ((r("#comm-q", A).oninput = (s) => {
      (clearTimeout(E),
        (E = setTimeout(() => {
          ((I = s.target.value.trim()), I && (g = "discover"), i());
        }, 250)));
    }),
      (r("#new-comm", A).onclick = () => vg()),
      (r("#join-code", A).onclick = () => joinCodeModal()),
      i());
  }
  function vg(A = null) {
    let g = null,
      I = A || {},
      C = GA({
        title: A ? "Community settings" : "Create a community",
        body: `<form id="comm-form" class="stack">
      <label class="cover-pick" style="${Ig(I.name ? I : { name: "New" })}"><input type="file" accept="image/*" hidden name="cover"><span>${t("camera", 18)} ${I.cover ? "Change" : "Add"} cover photo</span></label>
      <label class="form-group"><span>Community name</span><input class="input" name="name" required maxlength="80" value="${y(I.name || "")}" placeholder="e.g. Green Valley Society"></label>
      <label class="form-group"><span>Location / area</span><input class="input" name="location" value="${y(I.location || "")}" placeholder="e.g. Sector 21, Pune"></label>
      <label class="form-group"><span>Description</span><textarea class="input" name="description" rows="3" placeholder="Who is this community for?">${y(I.description || "")}</textarea></label>
      <div class="form-group"><span>Privacy</span>
        <div class="choice-row">
          <label class="choice"><input type="radio" name="privacy" value="public" ${I.privacy !== "private" ? "checked" : ""}>${t("globe", 20)}<div><strong>Public</strong><small class="muted">Anyone can see posts and join</small></div></label>
          <label class="choice"><input type="radio" name="privacy" value="private" ${I.privacy === "private" ? "checked" : ""}>${t("lock", 20)}<div><strong>Private</strong><small class="muted">Members must be approved</small></div></label>
        </div>
      </div>
    </form>`,
        foot: `${A ? `<button class="btn btn-danger-ghost mr-auto" data-delete>${t("trash", 16)} Delete</button>` : ""}<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="comm-form">${A ? "Save" : "Create community"}</button>`,
      }),
      i = C.el.querySelector("form"),
      E = i.querySelector(".cover-pick");
    ((i.elements.cover.onchange = async () => {
      let s = i.elements.cover.files[0];
      s &&
        ((g = await gg(s)),
        (E.style.backgroundImage = `url('${URL.createObjectURL(g)}')`),
        (E.style.backgroundSize = "cover"));
    }),
      (i.onsubmit = async (s) => {
        s.preventDefault();
        let a = new FormData(i);
        (a.delete("cover"), g && a.append("cover", g, "cover.jpg"));
        let e = C.el.querySelector("[form=comm-form]");
        nA(e);
        try {
          let h = await k(A ? `/communities/${I.id}` : "/communities", {
            method: A ? "PUT" : "POST",
            form: a,
          });
          (await $I(),
            rg(),
            C.close(),
            q(
              A
                ? "Community updated"
                : "Community created! Invite your neighbours \u{1F389}",
              "success",
            ),
            A
              ? window.dispatchEvent(new Event("hashchange"))
              : (location.hash = `#/c/${h.id}`));
        } catch (h) {
          (V(h), nA(e, !1));
        }
      }),
      C.el
        .querySelector("[data-delete]")
        ?.addEventListener("click", async () => {
          if (
            await MA(
              `Delete "${I.name}" and all its posts, events and chats? This cannot be undone.`,
              { okText: "Delete community" },
            )
          )
            try {
              (await k(`/communities/${I.id}`, { method: "DELETE" }),
                await $I(),
                rg(),
                C.close(),
                q("Community deleted", "success"),
                (location.hash = "#/communities"));
            } catch (s) {
              V(s);
            }
        }));
  }
  var Ei = [
    ["posts", "Posts", "home"],
    ["gatherings", "Events", "calendar"],
    ["specialists", "Specialists", "wrench"],
    ["help", "Help", "hand"],
    ["members", "Members", "users"],
    ["about", "About", "alert"],
  ];
  async function _C(A, { params: g }) {
    let I = await k(`/communities/${g.id}`),
      C = Ei.some(([s]) => s === g.tab) ? g.tab : "posts";
    if (
      ((A.innerHTML = `
    <section class="card comm-hero">
      <div class="comm-hero-cover" style="${Ig(I)}"></div>
      <div class="comm-hero-info">
        <div class="comm-hero-ic" style="${Ig(I)}">${I.cover ? "" : y(I.name[0])}</div>
        <div class="comm-hero-text">
          <h1>${y(I.name)}</h1>
          <div class="muted small row-wrap">
            <span>${t(I.privacy === "private" ? "lock" : "globe", 14)} ${I.privacy === "private" ? "Private" : "Public"} group</span>
            ${I.location ? `<span>${t("pin", 14)} ${y(I.location)}</span>` : ""}
            <span>${t("users", 14)} ${I.member_count} members</span>
          </div>
        </div>
        <div class="comm-hero-actions">
          ${
            I.my_status === "active"
              ? `
            <a class="btn btn-primary" href="#/messages/${I.conversation_id}">${t("chat", 18)} Group chat</a>
            <button class="btn btn-outline btn-icon" id="comm-more" aria-label="More">${t("more", 18)}</button>`
              : ii(I, "")
          }
        </div>
      </div>
      <nav class="tabs tabs-line">${Ei.map(([s, a, e]) => `<a class="tab ${s === C ? "active" : ""}" href="#/c/${I.id}/${s}">${t(e, 16)}<span>${a}</span>${s === "members" && I.pending_count ? `<span class="badge badge-inline">${I.pending_count}</span>` : ""}</a>`).join("")}</nav>
    </section>
    <div id="tab-body">${!I.can_view && C !== "about" ? ds(I) : kA()}</div>`),
      A.querySelector("[data-join]")?.addEventListener("click", async (s) => {
        (await oi(I.id, s.currentTarget)) &&
          window.dispatchEvent(new Event("hashchange"));
      }),
      r("#comm-more", A)?.addEventListener("click", (s) =>
        oI(s.currentTarget, [
          ...(I.can_moderate
            ? [
                {
                  label: "Community settings",
                  icon: "settings",
                  action: () => vg(I),
                },
              ]
            : []),
          { label: "Invite neighbours", icon: "share", action: () => inviteModal(I) },
          {
            label: "Leave community",
            icon: "logout",
            danger: !0,
            action: async () => {
              if (await MA(`Leave ${I.name}?`, { okText: "Leave" }))
                try {
                  (await k(`/communities/${I.id}/leave`, { method: "POST" }),
                    await $I(),
                    rg(),
                    q("You left the community"),
                    window.dispatchEvent(new Event("hashchange")));
                } catch (a) {
                  V(a);
                }
            },
          },
        ]),
      ),
      !I.can_view && C !== "about")
    )
      return;
    let i = r("#tab-body", A),
      E = I.my_status === "active";
    await {
      posts: Js,
      gatherings: Ks,
      specialists: ls,
      help: Ys,
      members: Hs,
      about: ps,
    }[C](i, I, E);
  }
  var ds = (A) =>
    `<div class="card">${KA("lock", "This is a private community", `Only approved members of ${y(A.name)} can see its posts, events and members.`, A.my_status === "pending" ? '<p class="muted">Your request is waiting for approval.</p>' : "")}</div>`;
  async function Js(A, g, I) {
    let C = (await k(`/posts?community=${g.id}`)).posts,
      i = () => {
        ((A.innerHTML = `${I ? `<div class="card composer-card"><div class="row">${CA(H.user, 42)}<button class="composer-trigger" id="cp">Report a problem or start a discussion in ${y(g.name)}\u2026</button></div></div>` : ""}
      <div id="cposts">${C.map((E) => qg(E)).join("") || `<div class="card">${KA("home", "No posts yet", "When neighbours report problems or start discussions they'll appear here.")}</div>`}</div>`),
          r("#cp", A)?.addEventListener("click", () =>
            Lg({
              communityId: g.id,
              onCreated: (E) => {
                (C.unshift(E), i());
              },
            }),
          ),
          Tg(r("#cposts", A), (E) => C.find((s) => s.id === E), {
            onDeleted: (E) => {
              ((C = C.filter((s) => s.id !== E.id)), i());
            },
            onChange: i,
          }));
      };
    i();
  }
  async function Ks(A, g, I) {
    let C = async () => {
      let [i, E] = await Promise.all([
        k(`/polls?community=${g.id}`),
        k(
          `/events?community=${g.id}&from=${encodeURIComponent(dI(new Date(Date.now() - 864e5)))}`,
        ),
      ]);
      ((A.innerHTML = `
      ${
        I
          ? `<div class="card card-pad row-between"><div><strong>Plan something together</strong><p class="muted small">Let neighbours vote on a date, or schedule an event directly.</p></div>
        <div class="row"><button class="btn btn-outline" id="np">${t("vote", 16)} Date poll</button><button class="btn btn-primary" id="ne">${t("plus", 16)} Event</button></div></div>`
          : ""
      }
      <section class="card card-pad"><h3>Upcoming events</h3><div class="ev-list" id="evs">${E.map(VQ).join("") || '<p class="muted small">No upcoming events.</p>'}</div></section>
      <section class="card card-pad"><h3>Date polls</h3><div id="cpolls">${i.map(EQ).join("") || '<p class="muted small">No polls yet.</p>'}</div></section>`),
        r("#np", A)?.addEventListener("click", () =>
          Vg({ communityId: g.id, onCreated: C }),
        ),
        r("#ne", A)?.addEventListener("click", () =>
          Gg({ communityId: g.id, onSaved: C }),
        ),
        (r("#evs", A).onclick = (s) => {
          let a = s.target.closest("[data-event]");
          a && (s.preventDefault(), oQ(+a.dataset.event, C));
        }),
        iQ(r("#cpolls", A), i, C));
    };
    await C();
  }
  async function ls(A, g, I) {
    let C = async () => {
      let i = await k(`/specialists?community=${g.id}`);
      ((A.innerHTML = `${I ? `<div class="card card-pad row-between"><div><strong>Know a good plumber, electrician or carpenter?</strong><p class="muted small">Recommend them to your neighbours.</p></div><button class="btn btn-primary" id="ns">${t("plus", 16)} Recommend</button></div>` : ""}
      <div class="spec-grid" id="specs">${i.map(WC).join("") || `<div class="card">${KA("wrench", "No specialists yet", "Be the first to recommend someone trusted.")}</div>`}</div>`),
        r("#ns", A)?.addEventListener("click", () =>
          Mg({ communityId: g.id, onSaved: C }),
        ),
        ZC(r("#specs", A), C));
    };
    await C();
  }
  async function Ys(A, g, I) {
    let C = async () => {
      let i = await k(`/help?community=${g.id}`);
      ((A.innerHTML = `${I ? `<div class="card card-pad row-between"><div><strong>Need a hand?</strong><p class="muted small">Ask your neighbours \u2014 someone is usually happy to help.</p></div><button class="btn btn-primary" id="nh">${t("hand", 16)} Ask for help</button></div>` : ""}
      <div class="stack">${i.map(PC).join("") || `<div class="card">${KA("hand", "No help requests", "Requests for help from neighbours will show up here.")}</div>`}</div>`),
        r("#nh", A)?.addEventListener("click", () =>
          sQ({ communityId: g.id, onSaved: C }),
        ));
    };
    await C();
  }
  async function Hs(A, g) {
    let I = async () => {
      let C = await k(`/communities/${g.id}/members`),
        i = C.filter((a) => a.status === "pending"),
        E = C.filter((a) => a.status === "active"),
        s = (a) => `<div class="member-row" data-uid="${a.id}">
      <a href="#/profile/${a.id}">${CA(a, 44)}</a>
      <div class="grow"><a class="strong" href="#/profile/${a.id}">${y(a.name)}</a>${a.role !== "member" ? ` <span class="role role-${a.role}">${a.role}</span>` : ""}<div class="muted small">${y(a.address || a.bio || "")}</div></div>
      ${
        a.status === "pending"
          ? '<button class="btn btn-sm btn-primary" data-approve>Approve</button><button class="btn btn-sm btn-ghost" data-reject>Decline</button>'
          : `${a.id !== H.user.id ? `<button class="btn btn-sm btn-outline" data-dm>${t("chat", 15)}<span class="hide-sm">Message</span></button>` : ""}
           ${g.can_moderate && a.id !== H.user.id ? `<button class="icon-btn icon-btn-sm" data-mod>${t("more", 18)}</button>` : ""}`
      }
    </div>`;
      ((A.innerHTML = `${i.length ? `<section class="card card-pad"><h3>Join requests <span class="badge badge-inline">${i.length}</span></h3>${i.map(s).join("")}</section>` : ""}
      <section class="card card-pad"><h3>Members <span class="muted">(${E.length})</span></h3>${E.map(s).join("")}</section>`),
        (A.onclick = async (a) => {
          let e = a.target.closest("[data-uid]");
          if (!e) return;
          let h = +e.dataset.uid,
            M = C.find((J) => J.id === h);
          try {
            a.target.closest("[data-approve]")
              ? (await k(`/communities/${g.id}/members/${h}`, {
                  method: "PUT",
                  body: { status: "active" },
                }),
                q(`${M.name} approved`, "success"),
                I())
              : a.target.closest("[data-reject]")
                ? (await k(`/communities/${g.id}/members/${h}`, {
                    method: "DELETE",
                  }),
                  I())
                : a.target.closest("[data-dm]")
                  ? Ug(h)
                  : a.target.closest("[data-mod]") &&
                    oI(a.target.closest("[data-mod]"), [
                      ...["moderator", "member", "owner"]
                        .filter((J) => J !== M.role)
                        .map((J) => ({
                          label: `Make ${J}`,
                          icon: "shield",
                          action: async () => {
                            try {
                              (await k(`/communities/${g.id}/members/${h}`, {
                                method: "PUT",
                                body: { role: J },
                              }),
                                I());
                            } catch (d) {
                              V(d);
                            }
                          },
                        })),
                      {
                        label: "Remove from community",
                        icon: "trash",
                        danger: !0,
                        action: async () => {
                          if (
                            await MA(`Remove ${M.name}?`, { okText: "Remove" })
                          )
                            try {
                              (await k(`/communities/${g.id}/members/${h}`, {
                                method: "DELETE",
                              }),
                                I());
                            } catch (J) {
                              V(J);
                            }
                        },
                      },
                    ]);
          } catch (J) {
            V(J);
          }
        }));
    };
    await I();
  }
  async function ps(A, g) {
    ((A.innerHTML = `<section class="card card-pad">
    <h3>About</h3><p>${kI(g.description || "No description yet.")}</p>
    <div class="kv"><span class="muted">Location</span><span>${y(g.location || "\u2014")}</span></div>
    <div class="kv"><span class="muted">Privacy</span><span>${g.privacy === "private" ? "Private \u2014 members are approved by moderators" : "Public \u2014 anyone can join"}</span></div>
    <div class="kv"><span class="muted">Created</span><span>${LA(g.created_at)}${g.creator ? ` by <a href="#/profile/${g.creator.id}">${y(g.creator.name)}</a>` : ""}</span></div>
    <div class="kv"><span class="muted">Activity</span><span>${g.post_count} posts \xB7 ${g.open_issues} open problems</span></div>
    ${g.can_moderate ? `<button class="btn btn-outline mt" id="edit-comm">${t("settings", 16)} Community settings</button>` : ""}
  </section>`),
      r("#edit-comm", A)?.addEventListener("click", () => vg(g)));
  }
  async function $C(A, { params: g }) {
    let I = g.id ? +g.id : null;
    (document.body.classList.add("chat-mode"),
      (A.innerHTML = `
    <div class="chat card ${I ? "has-active" : ""}">
      <aside class="chat-list">
        <div class="chat-list-head"><h2>Messages</h2><button class="btn btn-primary btn-sm" id="new-dm">${t("plus", 16)} New</button></div>
        <div class="search-inline chat-search">${t("search", 16)}<input class="input input-sm" placeholder="Search chats" id="chat-q"></div>
        <div class="chat-items" id="chat-items">${kA()}</div>
      </aside>
      <section class="chat-main" id="chat-main">
        ${I ? kA() : KA("chat", "Your conversations", "Pick a chat on the left, or start a new private message with a neighbour.")}
      </section>
    </div>`));
    let C = [],
      i = [],
      E = null,
      s = "",
      a = null,
      e = 0,
      h = r("#chat-items", A),
      M = r("#chat-main", A),
      J = (u) => {
        let K = u.last_message;
        return K
          ? (K.user_id === H.user.id
              ? "You: "
              : u.type === "group"
                ? `${(K.author_name || "").split(" ")[0]}: `
                : "") + (K.body || "\u{1F4F7} Photo")
          : u.type === "group"
            ? "Group chat \xB7 say hello \u{1F44B}"
            : "No messages yet";
      },
      d = () => {
        let u = C.filter((K) => K.title.toLowerCase().includes(s));
        h.innerHTML = u.length
          ? u
              .map(
                (
                  K,
                ) => `<a class="chat-item ${K.id === I ? "active" : ""} ${K.unread ? "unread" : ""}" href="#/messages/${K.id}" data-conv="${K.id}">
      ${K.type === "group" ? `<span class="avatar avatar-group" style="--s:46px;${K.avatar ? `background-image:url('${y(K.avatar)}')` : ""}">${K.avatar ? "" : t("users", 22)}</span>` : CA({ name: K.title, avatar: K.avatar, online: K.other?.online }, 46)}
      <div class="grow min0"><div class="row-between"><strong class="truncate">${y(K.title)}</strong><small class="muted">${K.last_message ? LA(K.last_message.created_at) : ""}</small></div>
        <div class="row-between"><span class="small muted truncate">${y(J(K))}</span>${K.unread ? `<span class="badge badge-inline">${K.unread}</span>` : ""}</div></div></a>`,
              )
              .join("")
          : `<p class="muted small center pad">${s ? "No chats match." : "No conversations yet."}</p>`;
      },
      T = (u, K) => {
        let Z = u.user_id === H.user.id,
          G =
            K &&
            K.user_id === u.user_id &&
            Ag(u.created_at) - Ag(K.created_at) < 5 * 6e4,
          U =
            !K ||
            Ag(K.created_at).toDateString() !== Ag(u.created_at).toDateString();
        return `${U ? `<div class="chat-day"><span>${Ag(u.created_at).toLocaleDateString(void 0, { weekday: "long", day: "numeric", month: "short" })}</span></div>` : ""}<div class="msg ${Z ? "me" : ""} ${G && !U ? "grouped" : ""}" data-mid="${u.id}">
      ${!Z && E?.type === "group" ? `<a class="msg-av" href="#/profile/${u.user_id}">${G && !U ? "" : CA(u, 30)}</a>` : ""}
      <div class="msg-bubble">
        ${!Z && E?.type === "group" && !(G && !U) ? `<div class="msg-author" style="color:var(--brand)">${y(u.author_name || "Former member")}</div>` : ""}
        ${u.image ? `<button class="msg-img" data-img="${y(u.image)}"><img src="${y(u.image)}" alt="" loading="lazy"></button>` : ""}
        ${u.body ? `<div>${CQ(u.body)}</div>` : ""}
        <span class="msg-time">${PE(u.created_at)}</span>
      </div></div>`;
      },
      z = (u = !1) => {
        let K = r("#msgs", M);
        if (!K) return;
        let Z = K.scrollHeight - K.scrollTop - K.clientHeight < 80,
          G = K.scrollHeight;
        ((K.innerHTML =
          (i.length >= 50
            ? '<div class="center"><button class="link-btn small" id="older">Load earlier messages</button></div>'
            : "") +
          (i.length
            ? i.map((U, F) => T(U, i[F - 1])).join("")
            : `<div class="chat-empty muted">${t("chat", 28)}<p>No messages yet \u2014 say hello!</p></div>`)),
          u
            ? (K.scrollTop = K.scrollHeight - G)
            : (Z || !u) && (K.scrollTop = K.scrollHeight),
          r("#older", K)?.addEventListener("click", UA));
      },
      UA = async () => {
        let u = await k(`/conversations/${E.id}/messages?before=${i[0].id}`);
        ((i = u.concat(i)), z(!0), u.length < 50 && r("#older", M)?.remove());
      },
      RA = async () => {
        if (!E) return;
        await k(`/conversations/${E.id}/read`, { method: "POST" }).catch(
          () => {},
        );
        let u = C.find((K) => K.id === E.id);
        (u && (u.unread = 0), d(), vQ());
      },
      NA = async (u) => {
        try {
          [E, i] = await Promise.all([
            k(`/conversations/${u}`),
            k(`/conversations/${u}/messages`),
          ]);
        } catch (w) {
          M.innerHTML = KA("lock", "Conversation unavailable", y(w.message));
          return;
        }
        H.activeConversation = u;
        let K =
          E.type === "group"
            ? `${E.member_count} members`
            : E.other?.online
              ? '<span class="text-success">\u25CF Online</span>'
              : E.other?.last_seen
                ? `Last seen ${LA(E.other.last_seen)}`
                : "Neighbour";
        ((M.innerHTML = `
      <header class="chat-head">
        <a class="icon-btn chat-back" href="#/messages" aria-label="Back">${t("back")}</a>
        ${E.type === "group" ? `<span class="avatar avatar-group" style="--s:42px;${E.avatar ? `background-image:url('${y(E.avatar)}')` : ""}">${E.avatar ? "" : t("users", 20)}</span>` : CA({ name: E.title, avatar: E.avatar }, 42)}
        <div class="grow min0"><a class="strong truncate" href="${E.type === "group" ? `#/c/${E.community_id}` : `#/profile/${E.other?.id}`}">${y(E.title)}</a><div class="small muted" id="chat-sub">${K}</div></div>
        ${E.type === "group" ? `<a class="btn btn-sm btn-ghost" href="#/c/${E.community_id}/members">${t("users", 16)}<span class="hide-sm">Members</span></a>` : `<a class="btn btn-sm btn-ghost" href="#/profile/${E.other?.id}">${t("user", 16)}<span class="hide-sm">Profile</span></a>`}
      </header>
      <div class="chat-msgs" id="msgs"></div>
      <div class="typing" id="typing" hidden></div>
      <form class="chat-input" id="chat-form">
        <label class="icon-btn" title="Send a photo">${t("image")}<input type="file" accept="image/*" hidden id="chat-img"></label>
        <div class="chat-img-prev" id="img-prev" hidden></div>
        <textarea class="input" id="chat-text" rows="1" placeholder="Write a message\u2026" autocomplete="off"></textarea>
        <button class="btn btn-primary btn-icon" aria-label="Send">${t("send", 18)}</button>
      </form>`),
          z(),
          RA());
        let Z = null,
          G = r("#chat-form", M),
          U = r("#chat-text", M),
          F = r("#img-prev", M);
        (U.focus(),
          U.addEventListener("input", () => {
            ((U.style.height = "auto"),
              (U.style.height = Math.min(U.scrollHeight, 140) + "px"),
              Date.now() - e > 2e3 &&
                (H.socket?.emit("typing", {
                  conversation_id: E.id,
                  typing: !0,
                }),
                (e = Date.now())));
          }),
          U.addEventListener("keydown", (w) => {
            w.key === "Enter" &&
              !w.shiftKey &&
              (w.preventDefault(), G.requestSubmit());
          }),
          (r("#chat-img", M).onchange = async (w) => {
            let c = w.target.files[0];
            c &&
              ((Z = await gg(c, 1400)),
              (F.hidden = !1),
              (F.innerHTML = `<img src="${URL.createObjectURL(Z)}" alt=""><button type="button" aria-label="Remove">${t("x", 12)}</button>`),
              (F.querySelector("button").onclick = () => {
                ((Z = null), (F.hidden = !0), (F.innerHTML = ""));
              }),
              (w.target.value = ""));
          }),
          (G.onsubmit = async (w) => {
            w.preventDefault();
            let c = U.value.trim();
            if (!c && !Z) return;
            let L = new FormData();
            (L.append("body", c),
              Z && L.append("image", Z, "photo.jpg"),
              (U.value = ""),
              (U.style.height = "auto"),
              (Z = null),
              (F.hidden = !0),
              (F.innerHTML = ""),
              H.socket?.emit("typing", { conversation_id: E.id, typing: !1 }),
              (e = 0));
            try {
              bA(
                await k(`/conversations/${E.id}/messages`, {
                  method: "POST",
                  form: L,
                }),
              );
            } catch (l) {
              (V(l), (U.value = c));
            }
          }),
          (r("#msgs", M).onclick = (w) => {
            let c = w.target.closest("[data-img]");
            c && TQ([c.dataset.img]);
          }));
      },
      bA = (u) => {
        let K = C.find((Z) => Z.id === u.conversation_id);
        (K && ((K.last_message = u), (C = [K, ...C.filter((Z) => Z !== K)])),
          E && u.conversation_id === E.id
            ? (i.some((Z) => Z.id === u.id) || (i.push(u), z()),
              u.user_id !== H.user.id ? RA() : d())
            : K
              ? (u.user_id !== H.user.id && (K.unread = (K.unread || 0) + 1),
                d())
              : AI());
      },
      AI = async () => {
        ((C = await k("/conversations")), d());
      },
      jA = (u) => bA(u.detail),
      BA = (u) => {
        let K = u.detail;
        if (!E || K.conversation_id !== E.id) return;
        let Z = r("#typing", M);
        Z &&
          (clearTimeout(a),
          K.typing
            ? ((Z.hidden = !1),
              (Z.innerHTML = `<span class="dots"><i></i><i></i><i></i></span> ${y(K.name.split(" ")[0])} is typing\u2026`),
              (a = setTimeout(() => (Z.hidden = !0), 4e3)))
            : (Z.hidden = !0));
      },
      iA = (u) => {
        let K = u.detail;
        if (
          (C.forEach((Z) => {
            Z.other?.id === K.user_id && (Z.other.online = K.online);
          }),
          d(),
          E?.other?.id === K.user_id)
        ) {
          let Z = r("#chat-sub", M);
          Z &&
            (Z.innerHTML = K.online
              ? '<span class="text-success">\u25CF Online</span>'
              : "Last seen just now");
        }
      };
    return (
      window.addEventListener("nb:message", jA),
      window.addEventListener("nb:typing", BA),
      window.addEventListener("nb:presence", iA),
      (r("#chat-q", A).oninput = (u) => {
        ((s = u.target.value.toLowerCase().trim()), d());
      }),
      (r("#new-dm", A).onclick = us),
      await AI(),
      I && (await NA(I)),
      () => {
        ((H.activeConversation = null),
          window.removeEventListener("nb:message", jA),
          window.removeEventListener("nb:typing", BA),
          window.removeEventListener("nb:presence", iA));
      }
    );
  }
  function us() {
    let A = GA({
        title: "New message",
        size: "modal-sm",
        body: `<div class="search-inline">${t("search", 16)}<input class="input" placeholder="Search neighbours by name" id="dm-q"></div><div class="dm-results" id="dm-res"></div>`,
      }),
      g = r("#dm-res", A.el),
      I = async (i) => {
        let E = (await k(`/users?q=${encodeURIComponent(i)}`)).filter(
          (s) => s.id !== H.user.id,
        );
        g.innerHTML =
          E.map(
            (s) =>
              `<button class="member-row member-btn" data-uid="${s.id}">${CA(s, 40)}<div class="grow"><strong>${y(s.name)}</strong><div class="muted small">${y(s.address || "")}</div></div>${t("chat", 18)}</button>`,
          ).join("") || '<p class="muted small center">No one found.</p>';
      },
      C;
    ((r("#dm-q", A.el).oninput = (i) => {
      (clearTimeout(C), (C = setTimeout(() => I(i.target.value.trim()), 200)));
    }),
      (g.onclick = async (i) => {
        let E = i.target.closest("[data-uid]");
        if (E)
          try {
            let s = await k("/conversations/direct", {
              method: "POST",
              body: { user_id: +E.dataset.uid },
            });
            (A.close(), (location.hash = `#/messages/${s.id}`));
          } catch (s) {
            V(s);
          }
      }),
      I(""));
  }
  async function OQ(A, { params: g }) {
    let I = g.id ? +g.id : H.user.id,
      [C, i] = await Promise.all([k(`/users/${I}`), k(`/posts?user=${I}`)]),
      E = i.posts,
      s = C.id === H.user.id;
    ((A.innerHTML = `
    <section class="card profile-hero">
      <div class="profile-cover" style="background:linear-gradient(135deg, ${ng(C.name)}, ${ng(C.name + "z")})"></div>
      <div class="profile-info">
        ${CA(C, 112, "avatar-ring")}
        <div class="grow">
          <h1>${y(C.name)} ${C.role === "admin" ? `<span class="role role-owner">${t("shield", 12)} Admin</span>` : ""}</h1>
          <div class="muted row-wrap small">
            ${C.address ? `<span>${t("home", 14)} ${y(C.address)}</span>` : ""}
            <span>${t("calendar", 14)} Joined ${LA(C.created_at)}</span>
            ${C.online ? '<span class="text-success">\u25CF Online</span>' : C.last_seen ? `<span>Last seen ${LA(C.last_seen)}</span>` : ""}
          </div>
        </div>
        <div class="row">
          ${s ? `<button class="btn btn-outline" id="edit-profile">${t("edit", 16)} Edit profile</button>` : `<button class="btn btn-primary" id="dm">${t("chat", 16)} Message</button><button class="btn btn-ghost btn-icon" id="report-user" title="Report">${t("flag", 16)}</button>`}
        </div>
      </div>
      ${C.bio ? `<p class="profile-bio">${kI(C.bio)}</p>` : ""}
      <div class="stats-row">
        <div class="stat"><b>${C.stats.posts}</b><span>Posts</span></div>
        <div class="stat"><b>${C.stats.resolved}</b><span>Resolved</span></div>
        <div class="stat"><b>${C.stats.helped}</b><span>Times helped</span></div>
        <div class="stat"><b>${C.stats.recommendations}</b><span>Recommendations</span></div>
      </div>
    </section>
    <div class="profile-grid">
      <aside class="stack">
        <section class="card card-pad">
          <h3>Contact</h3>
          ${C.phone ? `<div class="kv"><span class="muted">${t("phone", 15)} Phone</span><a href="tel:${y(C.phone)}">${y(C.phone)}</a></div>` : ""}
          ${C.email ? `<div class="kv"><span class="muted">${t("send", 15)} Email</span><a href="mailto:${y(C.email)}" class="truncate">${y(C.email)}</a></div>` : ""}
          ${!C.phone && !C.email ? '<p class="muted small">Contact details are visible to neighbours in shared communities.</p>' : ""}
        </section>
        <section class="card card-pad">
          <h3>Communities</h3>
          ${C.communities.map((a) => `<a class="side-comm" href="#/c/${a.id}"><span class="side-comm-ic" style="${Ig(a)}">${a.cover ? "" : y(a.name[0])}</span><span class="grow">${y(a.name)}</span>${a.role !== "member" ? `<span class="role role-${a.role}">${a.role}</span>` : ""}</a>`).join("") || '<p class="muted small">Not in any communities yet.</p>'}
        </section>
      </aside>
      <div>
        <h3 class="section-title">${s ? "Your posts" : `Posts by ${y(C.name.split(" ")[0])}`}</h3>
        <div id="profile-posts">${E.map((a) => qg(a)).join("") || `<div class="card">${KA("home", "No posts yet")}</div>`}</div>
      </div>
    </div>`),
      Tg(r("#profile-posts", A), (a) => E.find((e) => e.id === a), {
        onDeleted: (a) => {
          ((E = E.filter((e) => e.id !== a.id)),
            r(`[data-post="${a.id}"]`, A)?.remove());
        },
      }),
      r("#dm", A)?.addEventListener("click", () => Ug(C.id)),
      r("#report-user", A)?.addEventListener("click", () => Ng("user", C.id)),
      r("#edit-profile", A)?.addEventListener("click", () =>
        ms(() => OQ(A, { params: g })),
      ));
  }
  function ms(A) {
    let g = H.user,
      I = null,
      C = GA({
        title: "Edit profile",
        body: `<form id="profile-form" class="stack">
      <div class="avatar-edit"><span id="av-prev">${CA(g, 84)}</span><label class="btn btn-outline btn-sm">${t("camera", 16)} Change photo<input type="file" accept="image/*" hidden name="avatar"></label></div>
      <label class="form-group"><span>Name</span><input class="input" name="name" required value="${y(g.name)}"></label>
      <div class="grid-2">
        <label class="form-group"><span>Phone</span><input class="input" name="phone" value="${y(g.phone)}"></label>
        <label class="form-group"><span>Flat / address</span><input class="input" name="address" value="${y(g.address)}"></label>
      </div>
      <label class="form-group"><span>About you</span><textarea class="input" name="bio" rows="3" maxlength="500" placeholder="Say hello to your neighbours\u2026">${y(g.bio)}</textarea></label>
      <details class="details"><summary>Change password</summary>
        <div class="grid-2 mt"><input class="input" type="password" name="current" placeholder="Current password" autocomplete="current-password"><input class="input" type="password" name="next" placeholder="New password" autocomplete="new-password"></div>
      </details>
    </form>`,
        foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="profile-form">Save</button>',
      }),
      i = C.el.querySelector("form");
    ((i.elements.avatar.onchange = async () => {
      let E = i.elements.avatar.files[0];
      E &&
        ((I = await gg(E, 600)),
        (r("#av-prev", C.el).innerHTML =
          `<span class="avatar" style="--s:84px"><img src="${URL.createObjectURL(I)}" alt=""></span>`));
    }),
      (i.onsubmit = async (E) => {
        E.preventDefault();
        let s = C.el.querySelector("[form=profile-form]");
        nA(s);
        try {
          let a = new FormData();
          (["name", "phone", "address", "bio"].forEach((h) =>
            a.append(h, i.elements[h].value),
          ),
            I && a.append("avatar", I, "avatar.jpg"),
            (i.elements.current.value || i.elements.next.value) &&
              (await k("/auth/password", {
                method: "PUT",
                body: {
                  current: i.elements.current.value,
                  next: i.elements.next.value,
                },
              })));
          let e = await k("/users/me", { method: "PUT", form: a });
          (wi(e), C.close(), q("Profile saved", "success"), A?.());
        } catch (a) {
          (V(a), nA(s, !1));
        }
      }));
  }
  var fs = {
    comment: "comment",
    like: "thumb",
    new_post: "alert",
    poll: "vote",
    event: "calendar",
    rsvp: "calendar",
    help: "hand",
    volunteer: "hand",
    volunteer_accepted: "check",
    join_request: "users",
    join_approved: "check",
    member_joined: "users",
    status: "check",
    review: "star",
    message: "chat",
    report: "flag",
    role: "shield",
    announcement: "megaphone",
  };
  async function Di(A) {
    let g = async () => {
      let C = await k("/notifications");
      ((A.innerHTML = `
      <div class="page-head"><div><h1>Notifications</h1><p class="muted">What's happening around you.</p></div>
        <div class="row"><button class="btn btn-outline btn-sm" id="read-all">${t("check", 16)} Mark all read</button><button class="btn btn-ghost btn-sm" id="clear">${t("trash", 16)}<span class="hide-sm">Clear</span></button></div></div>
      <div class="card notif-list">${
        C.map(
          (
            i,
          ) => `<a class="notif ${i.is_read ? "" : "unread"}" href="${y(i.link || "#/notifications")}" data-nid="${i.id}">
        <span class="notif-av">${i.actor_id ? CA(i, 44) : `<span class="avatar" style="--s:44px;--av:var(--brand)">${t("megaphone", 20)}</span>`}<span class="notif-ic">${t(fs[i.type] || "bell", 12)}</span></span>
        <div class="grow"><div>${y(i.message)}</div><small class="muted">${LA(i.created_at)}</small></div>
        ${i.is_read ? "" : '<span class="unread-dot"></span>'}</a>`,
        ).join("") ||
        KA(
          "bell",
          "You're all caught up",
          "Notifications about your posts, events and neighbours will appear here.",
        )
      }</div>`),
        (r("#read-all", A).onclick = async () => {
          (await k("/notifications/read-all", { method: "POST" }),
            (H.unread.notifications = 0),
            xI(),
            g());
        }),
        (r("#clear", A).onclick = async () => {
          (await k("/notifications", { method: "DELETE" }),
            (H.unread.notifications = 0),
            xI(),
            g());
        }),
        (r(".notif-list", A).onclick = (i) => {
          let E = i.target.closest("[data-nid]");
          !E ||
            !E.classList.contains("unread") ||
            (k(`/notifications/${E.dataset.nid}/read`, {
              method: "POST",
            }).catch(() => {}),
            (H.unread.notifications = Math.max(0, H.unread.notifications - 1)),
            xI());
        }));
    };
    await g();
    let I = () => g();
    return (
      window.addEventListener("nb:notification", I),
      () => window.removeEventListener("nb:notification", I)
    );
  }
  async function ai(A, { query: g }) {
    let I = g.q || "",
      C = document.querySelector("#global-search input");
    C && (C.value = I);
    let i = await k(`/search?q=${encodeURIComponent(I)}`),
      E =
        i.communities.length +
        i.posts.length +
        i.people.length +
        i.specialists.length +
        i.help.length,
      s = (a, e, h) =>
        h
          ? `<section class="card card-pad"><h3>${t(e, 18)} ${a}</h3>${h}</section>`
          : "";
    A.innerHTML = `
    <div class="page-head"><div><h1>Search</h1><p class="muted">${E} result${E === 1 ? "" : "s"} for "${y(I)}"</p></div></div>
    ${E ? "" : `<div class="card">${KA("search", "No results", `Try another word \u2014 e.g. "water", "plumber" or a neighbour's name.`)}</div>`}
    ${s("Problems & discussions", "alert", i.posts.map((a) => `<a class="search-row" href="#/post/${a.id}">${yg(a.category)}<span class="grow strong">${y(a.title)}</span><span class="muted small hide-sm">${y(a.community_name)}</span>${hI(a.status)}</a>`).join(""))}
    ${s("Communities", "users", i.communities.map((a) => `<a class="search-row" href="#/c/${a.id}"><span class="side-comm-ic" style="${Ig(a)}">${a.cover ? "" : y(a.name[0])}</span><span class="grow strong">${y(a.name)}</span><span class="muted small">${y(a.location)}</span></a>`).join(""))}
    ${s("People", "user", i.people.map((a) => `<a class="search-row" href="#/profile/${a.id}">${CA(a, 36)}<span class="grow strong">${y(a.name)}</span><span class="muted small">${y(a.address)}</span></a>`).join(""))}
    ${s("Specialists", "wrench", i.specialists.map((a) => `<a class="search-row" href="#/specialists?s=${a.id}"><span class="tag">${y(a.profession)}</span><span class="grow strong">${y(a.name)}</span><span class="muted small">${y(a.phone)}</span></a>`).join(""))}
    ${s("Help requests", "hand", i.help.map((a) => `<a class="search-row" href="#/help/${a.id}"><span class="grow strong">${y(a.title)}</span>${hI(a.status)}</a>`).join(""))}`;
  }
  var ti = [
    ["overview", "Overview", "chart"],
    ["users", "Users", "users"],
    ["reports", "Reports", "flag"],
    ["communities", "Communities", "home"],
    ["posts", "Posts", "alert"],
    ["broadcast", "Announce", "megaphone"],
  ];
  async function AB(A, { params: g }) {
    if (H.user.role !== "admin") {
      A.innerHTML = `<div class="card">${KA("lock", "Admins only", "You need administrator access to view this page.")}</div>`;
      return;
    }
    let I = ti.some(([i]) => i === g.tab) ? g.tab : "overview";
    A.innerHTML = `
    <div class="page-head"><div><h1>${t("shield", 26)} Admin panel</h1><p class="muted">Keep Neighbourly safe, friendly and useful.</p></div></div>
    <nav class="tabs tabs-pill">${ti.map(([i, E, s]) => `<a class="tab ${i === I ? "active" : ""}" href="#/admin/${i}">${t(s, 16)}<span>${E}</span></a>`).join("")}</nav>
    <div id="admin-body">${kA()}</div>`;
    let C = r("#admin-body", A);
    await {
      overview: bs,
      users: xs,
      reports: qs,
      communities: Ts,
      posts: Vs,
      broadcast: vs,
    }[I](C);
  }
  async function bs(A) {
    let g = await k("/admin/stats"),
      I = g.totals,
      C = [
        ["Members", I.users, "users", "#4f46e5"],
        ["Communities", I.communities, "home", "#0d9488"],
        ["Posts", I.posts, "comment", "#0284c7"],
        ["Open problems", I.open_issues, "alert", "#ea580c"],
        ["Resolved", I.resolved, "check", "#16a34a"],
        ["Events", I.events, "calendar", "#7c3aed"],
        ["Specialists", I.specialists, "wrench", "#ca8a04"],
        ["Help requests", I.help_requests, "hand", "#db2777"],
        ["Messages", I.messages, "chat", "#0891b2"],
        ["Open reports", I.open_reports, "flag", "#dc2626"],
      ],
      i = Math.max(1, ...g.activity.map((s) => s.posts + s.messages + s.users)),
      E = Math.max(1, ...g.byCategory.map((s) => s.n));
    A.innerHTML = `
    <div class="stat-cards">${C.map(([s, a, e, h]) => `<div class="card stat-card" style="--c:${h}"><span class="stat-ic">${t(e, 20)}</span><b>${a}</b><span class="muted small">${s}</span></div>`).join("")}</div>
    <div class="grid-2 admin-charts">
      <section class="card card-pad"><h3>Activity \u2014 last 14 days</h3>
        <div class="bar-chart">${g.activity
          .map((s) => {
            let a = s.posts + s.messages + s.users;
            return `<div class="bar-col" title="${s.date}: ${s.posts} posts, ${s.messages} messages, ${s.users} sign-ups"><div class="bar-stack" style="height:${(a / i) * 100}%">
            <i style="flex:${s.users};background:#7c3aed"></i><i style="flex:${s.posts};background:var(--brand)"></i><i style="flex:${s.messages};background:#38bdf8"></i></div><small>${s.date.slice(8)}</small></div>`;
          })
          .join("")}</div>
        <div class="legend small"><span><i style="background:var(--brand)"></i>Posts</span><span><i style="background:#38bdf8"></i>Messages</span><span><i style="background:#7c3aed"></i>Sign-ups</span></div>
      </section>
      <section class="card card-pad"><h3>Problems by category</h3>
        ${g.byCategory.map((s) => `<div class="hbar"><span class="hbar-label">${yg(s.category)}</span><div class="hbar-track"><div style="width:${(s.n / E) * 100}%;background:${(fI[s.category] || fI.other).color}"></div></div><b>${s.n}</b></div>`).join("") || '<p class="muted small">No posts yet.</p>'}
      </section>
    </div>`;
  }
  async function xs(A) {
    let g = "";
    A.innerHTML = `<div class="toolbar"><div class="search-inline grow">${t("search", 16)}<input class="input" id="uq" placeholder="Search by name or email"></div></div><div class="card table-wrap" id="ut">${kA()}</div>`;
    let I = async () => {
      let i = await k(`/admin/users?q=${encodeURIComponent(g)}`);
      r("#ut", A).innerHTML =
        `<table class="table"><thead><tr><th>User</th><th class="hide-sm">Joined</th><th class="hide-sm">Activity</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
      ${i
        .map(
          (E) => `<tr data-uid="${E.id}">
        <td><a class="row" href="#/profile/${E.id}">${CA(E, 34)}<div class="min0"><strong class="truncate">${y(E.name)}</strong><div class="muted small truncate">${y(E.email)}</div></div></a></td>
        <td class="hide-sm muted small">${LA(E.created_at)}</td>
        <td class="hide-sm small">${E.post_count} posts \xB7 ${E.community_count} groups</td>
        <td><select class="input input-sm" data-role ${E.id === H.user.id ? "disabled" : ""}><option value="user" ${E.role === "user" ? "selected" : ""}>User</option><option value="admin" ${E.role === "admin" ? "selected" : ""}>Admin</option></select></td>
        <td>${E.is_banned ? '<span class="pill pill-cancelled">Suspended</span>' : E.online ? '<span class="pill pill-resolved">Online</span>' : '<span class="pill pill-open">Active</span>'}</td>
        <td class="nowrap">${E.id === H.user.id ? "" : `<button class="btn btn-sm ${E.is_banned ? "btn-outline" : "btn-ghost"}" data-ban>${E.is_banned ? "Restore" : "Suspend"}</button><button class="icon-btn icon-btn-sm text-danger" data-del title="Delete">${t("trash", 16)}</button>`}</td>
      </tr>`,
        )
        .join("")}</tbody></table>`;
    };
    (r("#ut", A).addEventListener("change", async (i) => {
      let E = i.target.closest("[data-role]");
      if (!E) return;
      let s = +E.closest("[data-uid]").dataset.uid;
      try {
        (await k(`/admin/users/${s}`, {
          method: "PUT",
          body: { role: E.value },
        }),
          q("Role updated", "success"));
      } catch (a) {
        (V(a), I());
      }
    }),
      r("#ut", A).addEventListener("click", async (i) => {
        let E = i.target.closest("[data-uid]");
        if (!E) return;
        let s = +E.dataset.uid;
        try {
          if (i.target.closest("[data-ban]")) {
            let a =
              i.target.closest("[data-ban]").textContent.trim() === "Suspend";
            if (
              a &&
              !(await MA(
                "Suspend this user? They will be signed out immediately.",
                { okText: "Suspend" },
              ))
            )
              return;
            (await k(`/admin/users/${s}`, {
              method: "PUT",
              body: { is_banned: a },
            }),
              q(a ? "User suspended" : "User restored", "success"),
              I());
          } else if (i.target.closest("[data-del]")) {
            if (
              !(await MA(
                "Permanently delete this user and all of their content?",
                { okText: "Delete user" },
              ))
            )
              return;
            (await k(`/admin/users/${s}`, { method: "DELETE" }),
              q("User deleted", "success"),
              I());
          }
        } catch (a) {
          V(a);
        }
      }));
    let C;
    ((r("#uq", A).oninput = (i) => {
      (clearTimeout(C),
        (C = setTimeout(() => {
          ((g = i.target.value.trim()), I());
        }, 250)));
    }),
      await I());
  }
  async function qs(A) {
    let g = "open";
    A.innerHTML = `<div class="chips" id="rs">${["open", "resolved", "dismissed", ""].map((C) => `<button class="chip ${C === g ? "active" : ""}" data-s="${C}">${C ? C[0].toUpperCase() + C.slice(1) : "All"}</button>`).join("")}</div><div class="stack" id="rl">${kA()}</div>`;
    let I = async () => {
      let C = await k(`/admin/reports${g ? `?status=${g}` : ""}`);
      r("#rl", A).innerHTML =
        C.map(
          (i) => `<div class="card card-pad report" data-rid="${i.id}">
      <div class="row-between"><div><span class="tag">${i.target_type}</span> <span class="pill pill-${i.status === "open" ? "open" : i.status === "resolved" ? "resolved" : "cancelled"}">${i.status}</span></div><small class="muted">${LA(i.created_at)} \xB7 by ${y(i.reporter_name || "unknown")}</small></div>
      <p class="report-reason">"${y(i.reason)}"</p>
      <div class="small">${i.target ? `Reported: <a href="${i.target.link}">${y(i.target.label)}</a>` : '<span class="muted">Content no longer exists</span>'}</div>
      ${
        i.status === "open"
          ? `<div class="row-wrap mt">${i.target ? `<button class="btn btn-sm btn-danger" data-remove>${t("trash", 15)} ${i.target_type === "user" ? "Suspend user" : "Remove content"}</button>` : ""}
        <button class="btn btn-sm btn-outline" data-resolve>${t("check", 15)} Mark resolved</button><button class="btn btn-sm btn-ghost" data-dismiss>Dismiss</button></div>`
          : ""
      }
    </div>`,
        ).join("") ||
        `<div class="card">${KA("flag", "No reports", "Nothing needs your attention. \u{1F389}")}</div>`;
    };
    ((r("#rs", A).onclick = (C) => {
      let i = C.target.closest("[data-s]");
      i &&
        ((g = i.dataset.s),
        yA("#rs .chip", A).forEach((E) =>
          E.classList.toggle("active", E === i),
        ),
        I());
    }),
      (r("#rl", A).onclick = async (C) => {
        let i = C.target.closest("[data-rid]");
        if (!i) return;
        let E = i.dataset.rid;
        try {
          if (C.target.closest("[data-remove]")) {
            if (
              !(await MA("Take action on the reported content?", {
                okText: "Yes, remove",
              }))
            )
              return;
            await k(`/admin/reports/${E}`, {
              method: "PUT",
              body: { status: "resolved", delete_target: !0 },
            });
          } else if (C.target.closest("[data-resolve]"))
            await k(`/admin/reports/${E}`, {
              method: "PUT",
              body: { status: "resolved" },
            });
          else if (C.target.closest("[data-dismiss]"))
            await k(`/admin/reports/${E}`, {
              method: "PUT",
              body: { status: "dismissed" },
            });
          else return;
          (q("Report updated", "success"), I());
        } catch (s) {
          V(s);
        }
      }),
      await I());
  }
  async function Ts(A) {
    let g = async () => {
      let I = await k("/admin/communities");
      A.innerHTML = `<div class="card table-wrap"><table class="table"><thead><tr><th>Community</th><th class="hide-sm">Created by</th><th>Members</th><th class="hide-sm">Posts</th><th></th></tr></thead><tbody>
      ${I.map(
        (
          C,
        ) => `<tr data-cid="${C.id}"><td><a href="#/c/${C.id}" class="strong">${y(C.name)}</a><div class="muted small">${C.privacy === "private" ? `${t("lock", 12)} Private` : `${t("globe", 12)} Public`} \xB7 ${y(C.location)}</div></td>
        <td class="hide-sm small">${y(C.creator_name || "\u2014")}</td><td>${C.member_count}</td><td class="hide-sm">${C.post_count}</td>
        <td><button class="icon-btn icon-btn-sm text-danger" data-del title="Delete">${t("trash", 16)}</button></td></tr>`,
      ).join("")}</tbody></table></div>`;
    };
    ((A.onclick = async (I) => {
      let C = I.target.closest("[data-cid]");
      if (
        !(!C || !I.target.closest("[data-del]")) &&
        (await MA("Delete this community and everything in it?", {
          okText: "Delete",
        }))
      )
        try {
          (await k(`/communities/${C.dataset.cid}`, { method: "DELETE" }),
            q("Community deleted", "success"),
            g());
        } catch (i) {
          V(i);
        }
    }),
      await g());
  }
  async function Vs(A) {
    let g = "";
    A.innerHTML = `<div class="toolbar"><div class="search-inline grow">${t("search", 16)}<input class="input" id="pq" placeholder="Search post titles"></div></div><div class="card table-wrap" id="pt">${kA()}</div>`;
    let I = async () => {
      let i = await k(`/admin/posts?q=${encodeURIComponent(g)}`);
      r("#pt", A).innerHTML =
        `<table class="table"><thead><tr><th>Post</th><th class="hide-sm">Category</th><th>Status</th><th class="hide-sm">Reports</th><th></th></tr></thead><tbody>
      ${i
        .map(
          (
            E,
          ) => `<tr data-pid="${E.id}"><td><a href="#/post/${E.id}" class="strong">${y(E.title)}</a><div class="muted small">${y(E.author_name || "\u2014")} \xB7 ${y(E.community_name)} \xB7 ${LA(E.created_at)}</div></td>
        <td class="hide-sm">${yg(E.category)}</td><td>${E.type === "issue" ? hI(E.status) : '<span class="muted small">Discussion</span>'}</td>
        <td class="hide-sm">${E.report_count ? `<span class="pill pill-cancelled">${E.report_count}</span>` : "\u2014"}</td>
        <td><button class="icon-btn icon-btn-sm text-danger" data-del title="Delete">${t("trash", 16)}</button></td></tr>`,
        )
        .join("")}</tbody></table>`;
    };
    r("#pt", A).onclick = async (i) => {
      let E = i.target.closest("[data-pid]");
      if (
        !(!E || !i.target.closest("[data-del]")) &&
        (await MA("Delete this post?", { okText: "Delete" }))
      )
        try {
          (await k(`/posts/${E.dataset.pid}`, { method: "DELETE" }),
            q("Post deleted", "success"),
            I());
        } catch (s) {
          V(s);
        }
    };
    let C;
    ((r("#pq", A).oninput = (i) => {
      (clearTimeout(C),
        (C = setTimeout(() => {
          ((g = i.target.value.trim()), I());
        }, 250)));
    }),
      await I());
  }
  async function vs(A) {
    ((A.innerHTML = `<section class="card card-pad"><h3>${t("megaphone", 20)} Send an announcement</h3>
    <p class="muted small">Every member receives this as a notification (in real time if they are online).</p>
    <form id="bc" class="stack"><textarea class="input" name="message" rows="3" maxlength="300" required placeholder="e.g. Scheduled maintenance tonight 11pm\u201312am. The app may be briefly unavailable."></textarea>
    <button class="btn btn-primary">${t("send", 16)} Send to everyone</button></form></section>`),
      (r("#bc", A).onsubmit = async (g) => {
        if (
          (g.preventDefault(),
          !!(await MA("Send this announcement to all members?", {
            okText: "Send",
            danger: !1,
          })))
        )
          try {
            (await k("/admin/broadcast", {
              method: "POST",
              body: { message: g.target.message.value },
            }),
              g.target.reset(),
              q("Announcement sent", "success"));
          } catch (I) {
            V(I);
          }
      }));
  }

  /* ---------- invite links & join codes ---------- */
  const INVITE_RE = /^#\/join\/([^/?#]+)/;
  function rememberInvite() {
    const m = location.hash.match(INVITE_RE);
    if (m && !H.token) QQ.set("nb_invite", decodeURIComponent(m[1]));
    setTimeout(async () => {
      const code = QQ.get("nb_invite");
      const form = document.getElementById("auth-form");
      if (!code || !form || document.getElementById("invite-note")) return;
      try {
        const c = await k(`/communities/invite/${encodeURIComponent(code)}`);
        const n = document.createElement("div");
        n.id = "invite-note";
        n.className = "notice";
        n.innerHTML = `${t("users", 18)}<span>You're invited to join <strong>${y(c.name)}</strong>. Sign in or create an account to continue.</span>`;
        form.insertBefore(n, form.children[2] || null);
      } catch {
        QQ.del("nb_invite");
      }
    }, 0);
  }
  function resumeInvite() {
    const code = QQ.get("nb_invite");
    if (!code) return false;
    QQ.del("nb_invite");
    const target = `#/join/${encodeURIComponent(code)}`;
    if (location.hash === target) return false;
    location.hash = target; // triggers hashchange -> Fi()
    return true;
  }
  function parseInviteCode(text) {
    let v = String(text || "").trim();
    const m = v.match(/\/join\/([^/?#\s]+)/);
    if (m) v = decodeURIComponent(m[1]);
    return v.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  }
  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      q(okMsg, "success");
    } catch {
      window.prompt("Copy this:", text);
    }
  }
  async function inviteModal(c) {
    let inv;
    try {
      inv = await k(`/communities/${c.id}/invite`);
    } catch (e) {
      return V(e);
    }
    const localHost = /^(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0)/.test(location.hostname);
    const M = GA({
      title: `Invite neighbours to ${y(c.name)}`,
      size: "modal-sm",
      body: `<div class="stack">
        <p class="muted" style="margin:0">Anyone with this link or code can join${c.privacy === "private" ? " this private community without waiting for approval" : ""}. Send it on WhatsApp, SMS or put it on the notice board.</p>
        ${localHost ? `<div class="notice">${t("alert", 18)}<span>You opened the app on <strong>${y(location.host)}</strong>, so this link only works on this computer. Open Neighbourly through your public address first, then copy the link from there.</span></div>` : ""}
        <label class="form-group"><span>Invite link</span><div class="input-group"><input class="input" id="inv-link" readonly><button type="button" class="btn btn-primary" id="inv-copy-link">Copy</button></div></label>
        <label class="form-group"><span>Join code</span><div class="input-group"><input class="input" id="inv-code" readonly style="font-weight:800;letter-spacing:.18em;text-align:center"><button type="button" class="btn btn-outline" id="inv-copy-code">Copy</button></div></label>
        ${typeof navigator.share === "function" ? `<button type="button" class="btn btn-outline btn-block" id="inv-share">${t("share", 16)} Share…</button>` : ""}
        ${c.can_moderate ? `<button type="button" class="btn btn-ghost btn-sm" id="inv-reset">Reset link (old link stops working)</button>` : ""}
      </div>`,
    });
    const link = () => `${location.origin}/#/join/${inv.code}`;
    const fill = () => {
      r("#inv-link", M.el).value = link();
      r("#inv-code", M.el).value = inv.display;
    };
    fill();
    r("#inv-copy-link", M.el).onclick = () => copyText(link(), "Invite link copied");
    r("#inv-copy-code", M.el).onclick = () => copyText(inv.display, "Join code copied");
    const sh = r("#inv-share", M.el);
    if (sh) sh.onclick = () => navigator.share({ title: c.name, text: `Join ${c.name} on Neighbourly (code ${inv.display})`, url: link() }).catch(() => {});
    const rs = r("#inv-reset", M.el);
    if (rs)
      rs.onclick = async () => {
        if (!(await MA("Create a new link? The old link and code will stop working.", { okText: "Reset", danger: !1 }))) return;
        try {
          inv = await k(`/communities/${c.id}/invite/reset`, { method: "POST" });
          fill();
          q("New invite link created", "success");
        } catch (e) {
          V(e);
        }
      };
  }
  function joinCodeModal() {
    const M = GA({
      title: "Join with an invite code",
      size: "modal-sm",
      body: `<form id="code-form" class="stack">
        <p class="muted" style="margin:0">Paste the invite link or type the code a neighbour sent you.</p>
        <input class="input" name="code" placeholder="e.g. ZQTH-H3Y6 or the full link" autocomplete="off" required style="text-transform:uppercase">
      </form>`,
      foot: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" form="code-form" type="submit">Continue</button>`,
    });
    const f = r("#code-form", M.el);
    f.querySelector("input").focus();
    f.onsubmit = (e) => {
      e.preventDefault();
      const code = parseInviteCode(f.querySelector("input").value);
      if (code.length < 6) return q("That doesn't look like a valid code.", "error");
      M.close();
      location.hash = `#/join/${code}`;
    };
  }
  async function joinPage(A, { params: g }) {
    let c;
    try {
      c = await k(`/communities/invite/${encodeURIComponent(g.code)}`);
    } catch (e) {
      A.innerHTML = `<div class="card">${KA("lock", "Invite not valid", y(e.message), `<a class="btn btn-primary" href="#/communities">Browse communities</a>`)}</div>`;
      return;
    }
    const mine = H.communities.find((x) => x.id === c.id && x.my_status === "active");
    A.innerHTML = `<section class="card comm-hero">
      <div class="comm-hero-cover" style="${Ig(c)}"></div>
      <div class="comm-hero-info">
        <div class="comm-hero-ic" style="${Ig(c)}">${c.cover ? "" : y(c.name[0])}</div>
        <div class="comm-hero-text">
          <p class="muted small" style="margin:0 0 .2rem">You've been invited to join</p>
          <h1>${y(c.name)}</h1>
          <div class="muted small row-wrap">
            <span>${t(c.privacy === "private" ? "lock" : "globe", 14)} ${c.privacy === "private" ? "Private" : "Public"} group</span>
            ${c.location ? `<span>${t("pin", 14)} ${y(c.location)}</span>` : ""}
            <span>${t("users", 14)} ${c.member_count} member${c.member_count === 1 ? "" : "s"}</span>
          </div>
        </div>
        <div class="comm-hero-actions">${mine ? `<a class="btn btn-primary" href="#/c/${c.id}">Open community</a>` : `<button class="btn btn-primary btn-lg" id="do-join">${t("plus", 18)} Join ${y(c.name)}</button>`}</div>
      </div>
      ${c.description ? `<p class="profile-bio" style="padding-bottom:1.25rem">${y(c.description)}</p>` : ""}
    </section>`;
    const b = r("#do-join", A);
    if (b)
      b.onclick = async () => {
        nA(b);
        try {
          await k(`/communities/invite/${encodeURIComponent(g.code)}/join`, { method: "POST" });
          await $I();
          rg();
          q(`Welcome to ${c.name}! 🎉`, "success");
          location.hash = `#/c/${c.id}`;
        } catch (e) {
          V(e);
          nA(b, !1);
        }
      };
  }

  var ci = document.getElementById("app"),
    WQ = null,
    Os = [
      ["", Ai],
      ["communities", si],
      ["c/:id", _C],
      ["c/:id/:tab", _C],
      ["join/:code", joinPage],
      ["post/:id", Ii],
      ["events", gi],
      ["specialists", Ci],
      ["help", Bi],
      ["help/:id", zC],
      ["messages", $C],
      ["messages/:id", $C],
      ["notifications", Di],
      ["profile", OQ],
      ["profile/:id", OQ],
      ["search", ai],
      ["admin", AB],
      ["admin/:tab", AB],
    ];
  function Ws(A) {
    let g = A.split("/").filter(Boolean);
    for (let [I, C] of Os) {
      let i = I.split("/").filter(Boolean);
      if (i.length !== g.length) continue;
      let E = {};
      if (
        i.every((s, a) =>
          s.startsWith(":")
            ? ((E[s.slice(1)] = decodeURIComponent(g[a])), !0)
            : s === g[a],
        )
      )
        return { fn: C, params: E };
    }
    return null;
  }
  async function Fi() {
    if (!H.user) return;
    let A = location.hash.replace(/^#\/?/, ""),
      [g, I] = A.split("?"),
      C = Object.fromEntries(new URLSearchParams(I || "")),
      i = Ws(g);
    if (typeof WQ == "function")
      try {
        WQ();
      } catch {}
    ((WQ = null),
      document.querySelectorAll(".dropdown").forEach((s) => s.remove()));
    let E = document.getElementById("view");
    if ((iI(null), document.body.classList.remove("chat-mode"), Zs(g), !i)) {
      E.innerHTML = `<div class="card card-pad"><h2>Page not found</h2><p class="muted">That page doesn't exist.</p><a class="btn btn-primary" href="#/">Go home</a></div>`;
      return;
    }
    ((E.innerHTML = '<div class="loading"><div class="spinner"></div></div>'),
      window.scrollTo(0, 0));
    try {
      WQ = await i.fn(E, { params: i.params, query: C });
    } catch (s) {
      E.innerHTML = `<div class="card card-pad"><h2>Something went wrong</h2><p class="muted">${y(s.message)}</p><a class="btn btn-primary" href="#/">Go home</a></div>`;
    }
  }
  function Zs(A) {
    let g = A.split("/")[0],
      I =
        {
          "": "feed",
          post: "feed",
          c: "communities",
          communities: "communities",
          join: "communities",
          help: "help",
          messages: "messages",
          profile: "profile",
          admin: "admin",
        }[g] ?? g;
    document
      .querySelectorAll("[data-nav]")
      .forEach((C) => C.classList.toggle("active", C.dataset.nav === I));
  }
  var Xs = [
    ["feed", "#/", "home", "Home feed"],
    ["communities", "#/communities", "users", "Communities"],
    ["events", "#/events", "calendar", "Events & gatherings"],
    ["specialists", "#/specialists", "wrench", "Local specialists"],
    ["help", "#/help", "hand", "Help board"],
    ["messages", "#/messages", "chat", "Messages", "messages"],
    [
      "notifications",
      "#/notifications",
      "bell",
      "Notifications",
      "notifications",
    ],
  ];
  function js() {
    let A = H.user,
      g = A.role === "admin";
    ((ci.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#/">${Ri()}<span>Neighbourly</span></a>
    <form class="search-box" id="global-search" role="search">
      ${t("search", 18)}<input name="q" placeholder="Search problems, people, specialists\u2026" autocomplete="off">
    </form>
    <div class="top-actions">
      <button class="btn btn-primary btn-create" id="create-btn">${t("plus", 18)}<span>Create</span></button>
      <button class="icon-btn hide-sm" id="theme-btn" title="Toggle theme">${t(document.documentElement.dataset.theme === "dark" ? "sun" : "moon")}</button>
      <a class="icon-btn" href="#/messages" title="Messages">${t("chat")}<span class="badge" data-badge="messages" hidden></span></a>
      <a class="icon-btn" href="#/notifications" title="Notifications">${t("bell")}<span class="badge" data-badge="notifications" hidden></span></a>
      <button class="avatar-btn" id="me-btn" title="Account">${CA(A, 36)}</button>
    </div>
  </header>
  <div class="layout">
    <aside class="sidebar">
      <a class="me-card" href="#/profile/${A.id}">${CA(A, 44)}<div><strong>${y(A.name)}</strong><small class="muted">${y(A.address || "View your profile")}</small></div></a>
      <nav class="nav">
        ${Xs.map(([I, C, i, E, s]) => `<a class="nav-link" data-nav="${I}" href="${C}">${t(i)}<span>${E}</span>${s ? `<span class="badge" data-badge="${s}" hidden></span>` : ""}</a>`).join("")}
        ${g ? `<a class="nav-link" data-nav="admin" href="#/admin">${t("shield")}<span>Admin panel</span></a>` : ""}
      </nav>
      <div class="side-section">
        <div class="side-title"><span>My communities</span><a href="#/communities" class="muted small">See all</a></div>
        <div id="side-communities"></div>
      </div>
      <p class="side-foot muted small">Neighbourly \xB7 Built for good neighbours</p>
    </aside>
    <main class="main" id="view"></main>
    <aside class="rightbar" id="rightbar"></aside>
  </div>
  <nav class="bottomnav">
    <a data-nav="feed" href="#/">${t("home")}<span>Home</span></a>
    <a data-nav="communities" href="#/communities">${t("users")}<span>Groups</span></a>
    <button class="fab" id="fab">${t("plus", 26)}</button>
    <a data-nav="messages" href="#/messages">${t("chat")}<span>Chats</span><span class="badge" data-badge="messages" hidden></span></a>
    <button id="more-btn" data-nav="more">${t("menu")}<span>More</span></button>
  </nav>`),
      r("#global-search").addEventListener("submit", (I) => {
        I.preventDefault();
        let C = I.target.q.value.trim();
        C && (location.hash = `#/search?q=${encodeURIComponent(C)}`);
      }),
      (r("#create-btn").onclick = (I) => ei(I.currentTarget)),
      (r("#fab").onclick = (I) => ei(I.currentTarget)),
      (r("#theme-btn").onclick = IB),
      (r("#me-btn").onclick = (I) =>
        oI(I.currentTarget, [
          {
            label: "My profile",
            icon: "user",
            action: () => (location.hash = `#/profile/${H.user.id}`),
          },
          {
            label: "Notifications",
            icon: "bell",
            action: () => (location.hash = "#/notifications"),
          },
          ...(g
            ? [
                {
                  label: "Admin panel",
                  icon: "shield",
                  action: () => (location.hash = "#/admin"),
                },
              ]
            : []),
          { label: "Toggle dark mode", icon: "moon", action: IB },
          ...(window.NB_STANDALONE
            ? [
                {
                  label: "Reset demo data",
                  icon: "refresh",
                  action: async () => {
                    (await MA("Erase everything and restore the demo data?", {
                      okText: "Reset",
                    })) && window.NB_STANDALONE.reset();
                  },
                },
              ]
            : []),
          { label: "Sign out", icon: "logout", danger: !0, action: ZQ },
        ])),
      (r("#more-btn").onclick = (I) =>
        oI(I.currentTarget, [
          {
            label: "Events & gatherings",
            icon: "calendar",
            action: () => (location.hash = "#/events"),
          },
          {
            label: "Local specialists",
            icon: "wrench",
            action: () => (location.hash = "#/specialists"),
          },
          {
            label: "Help board",
            icon: "hand",
            action: () => (location.hash = "#/help"),
          },
          {
            label: "Notifications",
            icon: "bell",
            action: () => (location.hash = "#/notifications"),
          },
          {
            label: "My profile",
            icon: "user",
            action: () => (location.hash = `#/profile/${H.user.id}`),
          },
          ...(g
            ? [
                {
                  label: "Admin panel",
                  icon: "shield",
                  action: () => (location.hash = "#/admin"),
                },
              ]
            : []),
          { label: "Toggle dark mode", icon: "moon", action: IB },
          ...(window.NB_STANDALONE
            ? [
                {
                  label: "Reset demo data",
                  icon: "refresh",
                  action: async () => {
                    (await MA("Erase everything and restore the demo data?", {
                      okText: "Reset",
                    })) && window.NB_STANDALONE.reset();
                  },
                },
              ]
            : []),
          { label: "Sign out", icon: "logout", danger: !0, action: ZQ },
        ])),
      rg(),
      xI());
  }
  function rg() {
    let A = document.getElementById("side-communities");
    A &&
      (A.innerHTML = H.communities.length
        ? H.communities
            .slice(0, 6)
            .map(
              (g) =>
                `<a class="side-comm" href="#/c/${g.id}"><span class="side-comm-ic" style="${g.cover ? `background-image:url('${y(g.cover)}')` : `background:${Ps(g.name)}`}">${g.cover ? "" : y(g.name[0])}</span><span>${y(g.name)}</span>${g.open_issues ? `<span class="count">${g.open_issues}</span>` : ""}</a>`,
            )
            .join("")
        : `<a class="side-comm muted" href="#/communities">${t("plus", 16)} Find your neighbourhood</a>`);
  }
  var Ps = (A) => {
    let g = 0;
    for (let I of A) g = (g * 31 + I.charCodeAt(0)) >>> 0;
    return `hsl(${g % 360} 60% 45%)`;
  };
  function ei(A) {
    oI(A, [
      {
        label: "Report a local problem",
        icon: "camera",
        action: () => Lg({ type: "issue" }),
      },
      {
        label: "Start a discussion",
        icon: "chat",
        action: () => Lg({ type: "discussion" }),
      },
      { label: "Ask neighbours for help", icon: "hand", action: () => sQ() },
      { label: "Recommend a specialist", icon: "wrench", action: () => Mg() },
      { label: "Create an event", icon: "calendar", action: () => Gg() },
      { label: "Create a community", icon: "users", action: () => vg() },
      { label: "Join with an invite code", icon: "share", action: () => joinCodeModal() },
    ]);
  }
  function IB() {
    let g =
      (document.documentElement.dataset.theme ||
        (matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light")) === "dark"
        ? "light"
        : "dark";
    document.documentElement.dataset.theme = g;
    try {
      localStorage.setItem("nb_theme", g);
    } catch {}
    let I = r("#theme-btn");
    I && (I.innerHTML = t(g === "dark" ? "sun" : "moon"));
  }
  var Ri = () =>
    '<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--brand)"/><path d="M7 16 16 8l9 8v9H7z" fill="#fff"/><circle cx="16" cy="19" r="3" fill="var(--brand)"/></svg>';
  function XQ(A = "login") {
    (rememberInvite(),
      document.body.classList.add("auth-mode"),
      (ci.innerHTML = `
  <div class="auth">
    <section class="auth-hero">
      <div class="auth-brand">${Ri()}<span>Neighbourly</span></div>
      <h1>Good neighbours,<br><span>better neighbourhoods.</span></h1>
      <p>Spot a problem, snap a photo, rally your neighbours and fix it together. Find trusted plumbers and electricians recommended by people next door \u2014 and lend a hand when someone needs it.</p>
      <ul class="auth-points">
        <li>${t("camera")}<span>Report garbage, potholes, leaks & broken lights with photos</span></li>
        <li>${t("vote")}<span>Vote on a date and meet up to solve issues together</span></li>
        <li>${t("wrench")}<span>Trusted local specialists with ratings & contacts</span></li>
        <li>${t("chat")}<span>Group chats and private messages with neighbours</span></li>
      </ul>
    </section>
    <section class="auth-panel">
      <form class="auth-form card" id="auth-form" novalidate>
        <h2>${A === "login" ? "Welcome back \u{1F44B}" : "Join your neighbourhood"}</h2>
        <p class="muted">${A === "login" ? "Sign in to see what's happening nearby." : "Create a free account in under a minute."}</p>
        ${
          A === "register"
            ? `
          <label class="form-group"><span>Full name</span><input class="input" name="name" required placeholder="e.g. Priya Sharma"></label>
          <div class="grid-2">
            <label class="form-group"><span>Phone (optional)</span><input class="input" name="phone" placeholder="+91 \u2026"></label>
            <label class="form-group"><span>Flat / address</span><input class="input" name="address" placeholder="A-302, Green Valley"></label>
          </div>`
            : ""
        }
        <label class="form-group"><span>Email</span><input class="input" name="email" type="email" required placeholder="you@example.com" autocomplete="email"></label>
        <label class="form-group"><span>Password</span><input class="input" name="password" type="password" required placeholder="${A === "register" ? "At least 6 characters" : "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}" autocomplete="${A === "login" ? "current-password" : "new-password"}"></label>
        <div class="form-error" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${A === "login" ? "Sign in" : "Create account"}</button>
        <p class="center muted">${A === "login" ? 'New here? <a href="#" data-switch="register">Create an account</a>' : 'Already have an account? <a href="#" data-switch="login">Sign in</a>'}</p>
      </form>
    </section>
  </div>`));
    let g = r("#auth-form");
    (g.querySelectorAll("[data-switch]").forEach(
      (I) =>
        (I.onclick = (C) => {
          (C.preventDefault(), XQ(I.dataset.switch));
        }),
    ),
      g.querySelectorAll("[data-demo]").forEach(
        (I) =>
          (I.onclick = () => {
            ((g.elements.email.value = I.dataset.demo),
              (g.elements.password.value = "password123"),
              g.requestSubmit());
          }),
      ),
      (g.onsubmit = async (I) => {
        I.preventDefault();
        let C = g.querySelector(".form-error");
        C.hidden = !0;
        let i = g.querySelector("[type=submit]");
        nA(i);
        try {
          let E = await k(`/auth/${A}`, { method: "POST", body: $E(g) });
          ((H.token = E.token),
            QQ.set("nb_token", E.token),
            await hi(),
            A === "register" &&
              q(
                "Welcome to Neighbourly! Start by joining your community.",
                "success",
              ));
        } catch (E) {
          ((C.textContent = E.message), (C.hidden = !1), nA(i, !1));
        }
      }));
  }
  function ZQ() {
    (H.socket?.disconnect(),
      (H.token = ""),
      (H.user = null),
      QQ.del("nb_token"),
      (location.hash = "#/"),
      XQ());
  }
  window.addEventListener("nb:logout", () => {
    H.user &&
      (q("Your session has ended. Please sign in again.", "error"), ZQ());
  });
  function zs() {
    if (!window.io) return;
    H.socket?.disconnect();
    let A = window.io({ auth: { token: H.token } });
    ((H.socket = A),
      A.on("notification", (g) => {
        (H.unread.notifications++,
          xI(),
          g.type !== "message" && q(g.message, "info", { link: g.link }),
          window.dispatchEvent(
            new CustomEvent("nb:notification", { detail: g }),
          ));
      }),
      A.on("message", (g) => {
        let I =
          H.activeConversation === g.conversation_id &&
          document.visibilityState === "visible";
        (g.user_id !== H.user.id &&
          !I &&
          (H.unread.messages++,
          xI(),
          location.hash.startsWith("#/messages") ||
            q(`${g.author_name}: ${g.body || "\u{1F4F7} Photo"}`, "info", {
              link: `#/messages/${g.conversation_id}`,
            })),
          window.dispatchEvent(new CustomEvent("nb:message", { detail: g })));
      }),
      A.on("typing", (g) =>
        window.dispatchEvent(new CustomEvent("nb:typing", { detail: g })),
      ),
      A.on("presence", (g) =>
        window.dispatchEvent(new CustomEvent("nb:presence", { detail: g })),
      ),
      A.on("banned", () => {
        (q("Your account has been suspended.", "error"), ZQ());
      }),
      A.on("refresh", async () => {
        (await $I(), rg());
      }));
  }
  async function vQ() {
    try {
      ((H.unread = await k("/unread")), xI());
    } catch {}
  }
  async function hi() {
    try {
      let A = await k("/auth/me");
      H.user = A.user;
    } catch {
      return ((H.token = ""), QQ.del("nb_token"), XQ());
    }
    (document.body.classList.remove("auth-mode"),
      await Promise.all([$I(), vQ()]),
      js(),
      zs(),
      resumeInvite() || Fi());
  }
  function wi(A) {
    H.user = A;
    let g = r("#me-btn");
    g && (g.innerHTML = CA(A, 36));
    let I = document.querySelector(".me-card");
    I &&
      (I.innerHTML = `${CA(A, 44)}<div><strong>${y(A.name)}</strong><small class="muted">${y(A.address || "View your profile")}</small></div>`);
  }
  window.addEventListener("hashchange", Fi);
  document.addEventListener("visibilitychange", () => {
    document.visibilityState === "visible" && H.user && vQ();
  });
  H.token ? hi() : XQ();
})();
