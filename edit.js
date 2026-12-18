/* ==========================================================================
   Edit mode — click-to-edit for this website.
   Open any page with ?edit at the end of its address, e.g.
     https://<your-site>/?edit
   Visitors never load this file; pages only fetch it when ?edit is present.
   ========================================================================== */
(async function (scriptUrl) {
  // Work out the site's root and GitHub repository from where edit.js was loaded, so this keeps
  // working if the account or repository is renamed (e.g. dongjunkim.github.io).
  const BASE = new URL(".", scriptUrl).pathname;            // "/dongjunkim/" or "/"
  const owner = location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "Dongjun0101";
  const REPO = BASE === "/" ? `${owner}/${owner}.github.io` : `${owner}${BASE.replace(/\/$/, "")}`;
  const BRANCH = "main";

  const isPost = !!document.querySelector(".container.post");
  const EDITABLE = isPost
    ? ".post > h1, .post > .post-meta, .post-body"
    : ".hero h1, .hero .role, .hero p, .hero-links a, .news li > span, .section-title, " +
      ".card-title, .card-meta, .card-foot .badge, .card-foot a, .year";
  const BLOCKS = isPost ? "" : ".hero p, .hero-links a, .news li, .card, .year";

  // File path of this page inside the repository (e.g. "index.html", "blog/x/index.html")
  let filePath = location.pathname.startsWith(BASE)
    ? location.pathname.slice(BASE.length) : location.pathname.replace(/^\//, "");
  if (filePath === "" || filePath.endsWith("/")) filePath += "index.html";
  const github = `https://github.com/${REPO}`;

  /* ---------- 1. Load the page's original source (untouched by scripts) ---------- */
  let srcText;
  try {
    const r = await fetch(location.pathname, { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    srcText = await r.text();
  } catch (e) {
    alert("Edit mode only works on the live website, not on a file opened from your computer.");
    return;
  }
  const parse = t => new DOMParser().parseFromString(t, "text/html");
  const fresh = document.importNode(parse(srcText).querySelector(".container"), true);
  document.querySelector(".container").replaceWith(fresh);
  if (typeof window.show === "function") window.show(location.hash.slice(1));

  /* ---------- 2. Styles for the editor UI ---------- */
  const css = document.createElement("style");
  css.setAttribute("data-edit-ui", "");
  css.textContent = `
    body.editing { padding-bottom: 120px; }
    body.editing [contenteditable="true"] { outline: 1px dashed transparent; outline-offset: 3px; cursor: text; }
    body.editing [contenteditable="true"]:hover { outline-color: var(--accent); }
    body.editing [contenteditable="true"]:focus { outline: 2px solid var(--accent); }
    body.editing .post-body[contenteditable="true"] { outline-offset: 14px; min-height: 200px; }
    body.editing .card:hover { transform: none; }
    body.editing .edit-hover { box-shadow: 0 0 0 2px var(--badge-bg); border-radius: 8px; }
    #block-tools { position: absolute; z-index: 50; display: none; gap: 4px; }
    #block-tools button, #edit-bar button {
      font: 12.5px 'PT Mono', monospace; cursor: pointer; border-radius: 6px;
      border: 1px solid var(--border); background: var(--bg-card); color: var(--text); padding: 3px 9px;
      box-shadow: 0 2px 6px rgba(0,0,0,.08);
    }
    #block-tools button:hover, #edit-bar button:hover { border-color: var(--accent); color: var(--accent); }
    #block-tools button.danger:hover { border-color: #c0392b; color: #c0392b; }
    #edit-bar {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
      background: var(--bg-card); border-top: 2px solid var(--accent);
      box-shadow: 0 -8px 24px rgba(0,0,0,.08); padding: 10px 20px 12px; font-size: 13px;
    }
    #edit-bar .eb-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; max-width: 1100px; margin: 0 auto; }
    #edit-bar .eb-title { margin-right: 10px; color: var(--accent); }
    #edit-bar .eb-spacer { flex: 1; }
    #edit-bar button.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
    #edit-bar button.primary:hover { background: var(--accent-hover); color: #fff; }
    #edit-bar .eb-info { max-width: 1100px; margin: 8px auto 0; color: var(--muted); line-height: 1.6; }
    #edit-bar .eb-info a { word-break: break-all; }
    #edit-bar .eb-info ol { margin: 4px 0 4px 20px; color: var(--text); }
    #edit-bar kbd { border: 1px solid var(--border); border-radius: 4px; padding: 0 4px; background: var(--bg); }
  `;
  document.head.appendChild(css);
  document.body.classList.add("editing");

  /* ---------- 3. Make text editable ---------- */
  const makeEditable = root => {
    if (root.matches && root.matches(EDITABLE)) root.setAttribute("contenteditable", "true");
    root.querySelectorAll(EDITABLE).forEach(el => el.setAttribute("contenteditable", "true"));
  };
  makeEditable(fresh);
  document.execCommand("defaultParagraphSeparator", false, "p");
  document.execCommand("styleWithCSS", false, false);

  let dirty = false;
  const markDirty = () => { dirty = true; };
  fresh.addEventListener("input", markDirty);
  window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  const editableOf = node => {
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    return el ? el.closest('[contenteditable="true"]') : null;
  };
  const inPostBody = node => { const e = editableOf(node); return !!(e && e.classList.contains("post-body")); };

  // Enter: new paragraph inside a blog post; ignored in one-line fields
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && editableOf(e.target) && !inPostBody(e.target)) e.preventDefault();
  });
  // Paste as plain text so formatting from Word/PDFs doesn't leak in
  document.addEventListener("paste", e => {
    if (!editableOf(e.target)) return;
    e.preventDefault();
    let text = (e.clipboardData || window.clipboardData).getData("text/plain");
    if (!inPostBody(e.target)) text = text.replace(/\s*\n\s*/g, " ");
    document.execCommand("insertText", false, text);
  });
  // Don't follow links while editing them
  fresh.addEventListener("click", e => {
    const a = e.target.closest("a");
    if (a && editableOf(a)) e.preventDefault();
  });

  /* ---------- 4. Bottom edit bar ---------- */
  const bar = document.createElement("div");
  bar.id = "edit-bar";
  bar.setAttribute("data-edit-ui", "");
  bar.innerHTML = `
    <div class="eb-row">
      <span class="eb-title">✏️ Edit mode</span>
      <button data-cmd="bold" title="Bold (select text first)"><b>B</b></button>
      <button data-cmd="italic" title="Italic (select text first)"><i>I</i></button>
      <button data-cmd="link" title="Add or change a link (select text first)">🔗 Link</button>
      ${isPost ? `
      <button data-cmd="h2" title="Turn this line into a heading">Heading</button>
      <button data-cmd="p" title="Turn this line back into normal text">Text</button>
      <button data-cmd="ul" title="Bullet list">• List</button>
      <button data-cmd="quote" title="Quote block">❝ Quote</button>
      <button data-cmd="img" title="Insert an image">🖼 Image</button>` : ""}
      <span class="eb-spacer"></span>
      ${isPost ? `<button data-cmd="saveas" title="Publish this as a separate new post">Save as new post</button>` : ""}
      <button data-cmd="save" class="primary">Save</button>
      <button data-cmd="exit">Exit</button>
    </div>
    <div class="eb-info"></div>`;
  document.body.appendChild(bar);
  const info = bar.querySelector(".eb-info");
  const HINT = isPost
    ? "Click the title or text to edit. <kbd>Enter</kbd> starts a new paragraph. Math like $x^2$ shows as code here and renders on the live page."
    : "Click any text to edit it. Hover over a paper, news item, year or link for move / duplicate / delete buttons. Use the tabs above to edit publications and blog.";
  let panelOpen = false;
  const setInfo = html => { info.innerHTML = html; };
  setInfo(HINT);

  // keep the text selection when pressing bar buttons
  bar.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });

  let savedRange = null;
  const saveRange = () => { const s = getSelection(); savedRange = s.rangeCount ? s.getRangeAt(0).cloneRange() : null; };
  const restoreRange = () => { if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
  const selectionEditable = () => { const s = getSelection(); return s.rangeCount && editableOf(s.anchorNode); };
  const linkAtCaret = () => {
    const s = getSelection(); if (!s.rangeCount) return null;
    const n = s.anchorNode; const el = n && (n.nodeType === 1 ? n : n.parentElement);
    const a = el && el.closest("a");
    return a && editableOf(a) && fresh.contains(a) ? a : null;
  };

  function editLink(a) {
    const url = prompt("Link address (leave empty to remove the link):", a.getAttribute("href") || "");
    if (url === null) return;
    if (url.trim() === "") {
      if (a.closest(".card-foot") || a.matches(".hero-links a")) { if (confirm(`Delete the "${a.textContent}" link?`)) a.remove(); }
      else if (a.hasAttribute("contenteditable")) { alert("This title must keep a link. Type a new address instead."); return; }
      else a.replaceWith(...a.childNodes);
    } else a.setAttribute("href", url.trim());
    markDirty(); showLinkInfo();
  }

  function cmdLink() {
    const a = linkAtCaret();
    if (a) return editLink(a);
    const s = getSelection();
    if (!selectionEditable() || !s.rangeCount || s.getRangeAt(0).collapsed) {
      alert("Select (highlight) some text first, then click Link."); return;
    }
    saveRange();
    const url = prompt("Link address (URL):", "https://");
    if (!url || url.trim() === "https://") return;
    restoreRange();
    document.execCommand("createLink", false, url.trim());
    markDirty();
  }

  function cmdImage() {
    const name = prompt("Image: first upload the image into this post's folder on GitHub,\nthen type its file name here (e.g. figure1.png). A full https:// address also works.");
    if (!name) return;
    const cap = prompt("Caption (optional):", "") || "";
    const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    const html = `<figure><img src="${esc(name.trim())}" alt="${esc(cap)}">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure><p><br></p>`;
    if (inPostBody(getSelection().anchorNode)) document.execCommand("insertHTML", false, html);
    else { fresh.querySelector(".post-body").insertAdjacentHTML("beforeend", html); }
    markDirty();
  }

  function needPostCaret() {
    if (inPostBody(getSelection().anchorNode)) return true;
    alert("Click inside the post text first."); return false;
  }

  bar.addEventListener("click", e => {
    const b = e.target.closest("button[data-cmd]"); if (!b) return;
    const c = b.dataset.cmd;
    if (c === "bold" || c === "italic") { if (selectionEditable()) { document.execCommand(c); markDirty(); } }
    else if (c === "link") cmdLink();
    else if (c === "h2" || c === "p" || c === "quote") {
      if (!needPostCaret()) return;
      // A list item can't become a heading: take the line out of its list first
      const n = getSelection().anchorNode, el = n.nodeType === 1 ? n : n.parentElement, li = el.closest("li");
      if (li && fresh.contains(li)) document.execCommand(li.closest("ol") ? "insertOrderedList" : "insertUnorderedList");
      document.execCommand("formatBlock", false, c === "quote" ? "blockquote" : c);
      markDirty();
    }
    else if (c === "ul") { if (needPostCaret()) { document.execCommand("insertUnorderedList"); markDirty(); } }
    else if (c === "img") cmdImage();
    else if (c === "save") save(false);
    else if (c === "saveas") save(true);
    else if (c === "exit") {
      if (dirty && !confirm("You have unsaved changes. Leave edit mode and lose them?")) return;
      dirty = false; location.href = location.pathname + location.hash;
    }
  });

  // Show the address of the link under the cursor
  function showLinkInfo() {
    if (panelOpen) return;
    const a = linkAtCaret();
    if (!a) return setInfo(HINT);
    const href = a.getAttribute("href") || "";
    info.innerHTML = `🔗 This link goes to: <a href="${href.replace(/"/g, "&quot;")}" target="_blank" rel="noopener"></a> &nbsp;
      <button data-link="change">Change address</button> <button data-link="remove">Remove link</button>`;
    info.querySelector("a").textContent = href;
    info.querySelector('[data-link="change"]').onclick = () => editLink(a);
    info.querySelector('[data-link="remove"]').onclick = () => {
      if (a.closest(".card-foot") || a.matches(".hero-links a")) { if (!confirm(`Delete the "${a.textContent}" link?`)) return; a.remove(); }
      else if (a.hasAttribute("contenteditable")) { alert("This title must keep a link."); return; }
      else a.replaceWith(...a.childNodes);
      markDirty(); setInfo(HINT);
    };
  }
  document.addEventListener("selectionchange", showLinkInfo);

  /* ---------- 5. Move / duplicate / delete buttons (main page) ---------- */
  if (BLOCKS) {
    const tools = document.createElement("div");
    tools.id = "block-tools";
    tools.setAttribute("data-edit-ui", "");
    tools.innerHTML = `
      <button data-act="up" title="Move up / left">↑</button>
      <button data-act="down" title="Move down / right">↓</button>
      <button data-act="dup" title="Make a copy right after this one">Duplicate</button>
      <button data-act="link" title="Add a link (e.g. paper, code) under this item">+ Link</button>
      <button data-act="del" class="danger" title="Delete">Delete</button>`;
    document.body.appendChild(tools);
    let current = null;

    const place = b => {
      if (current && current !== b) current.classList.remove("edit-hover");
      current = b; b.classList.add("edit-hover");
      tools.querySelector('[data-act="link"]').style.display = b.matches(".card") && !b.querySelector("a.card-title") ? "" : "none";
      tools.style.display = "flex";
      const r = b.getBoundingClientRect();
      tools.style.top = (r.top + scrollY - 16) + "px";
      tools.style.left = Math.max(8, r.right + scrollX - tools.offsetWidth - 6) + "px";
    };
    const hide = () => { tools.style.display = "none"; if (current) current.classList.remove("edit-hover"); current = null; };

    document.addEventListener("mousemove", e => {
      if (tools.contains(e.target) || bar.contains(e.target)) return;
      const b = e.target.closest && e.target.closest(BLOCKS);
      if (b && fresh.contains(b) && b.closest("section.tab.active")) { if (b !== current) place(b); }
      else if (current) hide();
    });
    window.addEventListener("scroll", () => { if (current) place(current); }, { passive: true });

    // Move an element together with the whitespace in front of it (keeps the HTML tidy)
    const chunk = el => {
      const ws = el.previousSibling;
      return ws && ws.nodeType === 3 && !ws.textContent.trim() ? [ws, el] : [el];
    };
    const moveDown = el => {
      const next = el.nextElementSibling;
      if (!next || !next.matches(BLOCKS)) return false;
      next.after(...chunk(el)); return true;
    };

    tools.addEventListener("mousedown", e => e.preventDefault());
    tools.addEventListener("click", e => {
      const btn = e.target.closest("button"); if (!btn || !current) return;
      const b = current, act = btn.dataset.act;
      if (act === "down") { if (moveDown(b)) markDirty(); }
      else if (act === "up") { const prev = b.previousElementSibling; if (prev && prev.matches(BLOCKS) && moveDown(prev)) markDirty(); }
      else if (act === "dup") {
        const ws = b.previousSibling, copy = b.cloneNode(true);
        copy.classList.remove("edit-hover");
        if (ws && ws.nodeType === 3 && !ws.textContent.trim()) b.after(ws.cloneNode(), copy); else b.after(copy);
        markDirty();
      } else if (act === "link") {
        const label = prompt("Link text (e.g. paper, code, slides):", "paper"); if (!label) return;
        const url = prompt("Link address (URL):", "https://"); if (!url || url.trim() === "https://") return;
        const a = document.createElement("a");
        a.href = url.trim(); a.textContent = label.trim(); a.setAttribute("contenteditable", "true");
        b.querySelector(".card-foot").appendChild(a); markDirty();
      } else if (act === "del") {
        const what = (b.querySelector(".card-title") || b).textContent.trim().slice(0, 70);
        if (!confirm(`Delete this?\n\n"${what}"`)) return;
        chunk(b).forEach(n => n.remove()); hide(); markDirty(); return;
      }
      place(b);
    });
  }

  /* ---------- 6. Save: build clean HTML and send it to GitHub ---------- */
  function buildHtml() {
    const c = fresh.cloneNode(true);
    c.querySelectorAll("[data-edit-ui]").forEach(n => n.remove());
    // The browser sometimes adds inline styles and bare <span>s while you type: drop them
    c.querySelectorAll('[contenteditable="true"]').forEach(root => {
      [root, ...root.querySelectorAll("*")].forEach(el => el.removeAttribute("style"));
      root.querySelectorAll("span:not([class])").forEach(sp => { if (!sp.attributes.length) sp.replaceWith(...sp.childNodes); });
      root.querySelectorAll("font").forEach(f => f.replaceWith(...f.childNodes));
    });
    if (isPost) {
      const body = c.querySelector(".post-body");
      // a paragraph/heading can't contain a list or another block: unwrap it
      body.querySelectorAll("p, h2, h3").forEach(el => {
        if (el.querySelector("p, h2, h3, ul, ol, blockquote, figure, pre, div")) el.replaceWith(...el.childNodes);
      });
      // remove empty paragraphs / headings / lists left behind by Enter presses
      const dropEmpty = () => body.querySelectorAll("p, h2, h3, blockquote, li, ul, ol, div").forEach(el => {
        if (!el.textContent.trim() && !el.querySelector("img")) el.remove();
      });
      dropEmpty();
      // one block per line, so the HTML stays readable
      body.innerHTML = body.innerHTML.replace(/(<\/(p|h2|h3|ul|ol|blockquote|figure|pre)>)(?=<(p|h2|h3|ul|ol|blockquote|figure|pre)[ >])/g, "$1\n\n  ");
      dropEmpty();
    }
    [c, ...c.querySelectorAll("*")].forEach(el => {
      el.removeAttribute("contenteditable");
      el.classList.remove("edit-hover");
      if (el.getAttribute("class") === "") el.removeAttribute("class");
      if (el.getAttribute("style") === "") el.removeAttribute("style");
    });
    c.querySelectorAll("section.tab").forEach(s => s.classList.toggle("active", s.id === "tab-main"));
    let out = srcText;
    if (isPost) {
      const body = c.querySelector(".post-body");
      body.innerHTML = body.innerHTML.replace(/<p><br><\/p>\s*$/, "");   // stray empty line at the end
      const t = c.querySelector(".post > h1");
      const esc = x => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      if (t) out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(t.textContent.trim())} · Dongjun Kim</title>`);
    }
    // Replace only the page content (<div class="container"> … </div>); everything else stays byte-for-byte
    const start = out.indexOf('<div class="container');
    const footer = out.indexOf("<footer", start);
    const end = out.lastIndexOf("</div>", footer) + "</div>".length;
    if (start < 0 || footer < 0 || end <= start) {          // unexpected layout: fall back to full serialization
      const doc = parse(out);
      doc.querySelector(".container").replaceWith(doc.importNode(c, true));
      return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML + "\n";
    }
    return out.slice(0, start) + c.outerHTML + out.slice(end);
  }

  async function save(asNew) {
    let target = filePath, editUrl = `${github}/edit/${BRANCH}/${filePath}`, isNewFile = false;
    if (asNew) {
      const slug = (prompt("Folder name for the new post (lowercase letters, numbers and dashes, e.g. my-first-post):", "") || "")
        .trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
      if (!slug) return;
      target = `blog/${slug}/index.html`; isNewFile = true;
      editUrl = `${github}/new/${BRANCH}?filename=${encodeURIComponent(target)}`;
    }
    const html = buildHtml();
    let copied = true;
    try { await navigator.clipboard.writeText(html); } catch (e) { copied = false; }

    panelOpen = true;
    const pasteSteps = isNewFile
      ? `In the GitHub tab, click into the big text box and paste (<kbd>Ctrl</kbd>+<kbd>V</kbd>, Mac <kbd>⌘</kbd>+<kbd>V</kbd>).`
      : `In the GitHub tab, click into the code, select everything (<kbd>Ctrl</kbd>+<kbd>A</kbd>, Mac <kbd>⌘</kbd>+<kbd>A</kbd>) and paste (<kbd>Ctrl</kbd>+<kbd>V</kbd>, Mac <kbd>⌘</kbd>+<kbd>V</kbd>).`;
    info.innerHTML = `
      <strong style="color:var(--text)">${copied ? "✅ Your page is copied." : "⚠️ Couldn't copy automatically. Use “Download file” and upload it instead."} Now publish it:</strong>
      <ol>
        <li><a href="${editUrl}" target="_blank" rel="noopener">Open ${target} on GitHub ↗</a> (sign in if asked).</li>
        <li>${pasteSteps}</li>
        <li>Click <b>Commit changes…</b> → <b>Commit changes</b>. The site updates in about a minute.</li>
        ${isNewFile ? `<li>Then add a card for it on the main page: open the main page with <code>?edit</code>, go to the blog tab, <b>Duplicate</b> a card and change its title, date, summary and link (<code>blog/${target.split("/")[1]}/</code>).</li>` : ""}
      </ol>
      <button data-p="copy">Copy again</button> <button data-p="dl">Download file</button> <button data-p="close">Back to editing</button>`;
    info.querySelector('[data-p="copy"]').onclick = async () => {
      try { await navigator.clipboard.writeText(buildHtml()); alert("Copied."); } catch (e) { alert("Copy failed. Use Download file."); }
    };
    info.querySelector('[data-p="dl"]').onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([buildHtml()], { type: "text/html" }));
      a.download = "index.html"; a.click(); URL.revokeObjectURL(a.href);
    };
    info.querySelector('[data-p="close"]').onclick = () => { panelOpen = false; setInfo(HINT); };
    dirty = false;
  }
})(document.currentScript.src);
