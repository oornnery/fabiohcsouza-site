/* SIP message parser: reads a raw SIP request or response (from sngrep, a pcap, a log), expands compact headers, joins
   folded lines, splits multi-value headers, explains Via, From/To, CSeq, Contact, Route and the authentication headers,
   checks Content-Length against the body and lists the problems. Runs in the browser; nothing is sent or stored. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };

  function fmt(s) {
    var a = Array.prototype.slice.call(arguments, 1);
    return s.replace(/%s/g, function () { return String(a.shift()); });
  }
  function add(r, level, msg) { r.problems.push({ level: level, msg: msg }); }

  var COMPACT = {
    v: "Via", f: "From", t: "To", i: "Call-ID", m: "Contact", l: "Content-Length", c: "Content-Type", k: "Supported",
    s: "Subject", e: "Content-Encoding", o: "Event", u: "Allow-Events", r: "Refer-To", b: "Referred-By",
    x: "Session-Expires", a: "Accept-Contact", j: "Reject-Contact", d: "Request-Disposition", y: "Identity", n: "Identity-Info"
  };
  var CANON = {};
  ("Via From To Call-ID CSeq Contact Max-Forwards Route Record-Route Content-Length Content-Type Content-Encoding Content-Disposition " +
    "Content-Language Supported Require Proxy-Require Unsupported Allow Accept Accept-Encoding Accept-Language Alert-Info Call-Info " +
    "Error-Info Expires Min-Expires In-Reply-To MIME-Version Organization Priority Reply-To Retry-After Server Subject Timestamp " +
    "User-Agent Warning Date Authorization WWW-Authenticate Proxy-Authenticate Proxy-Authorization Authentication-Info Event " +
    "Allow-Events Subscription-State Refer-To Referred-By Replaces Session-Expires Min-SE RSeq RAck Path Service-Route " +
    "P-Asserted-Identity P-Preferred-Identity Privacy Diversion History-Info Reason Remote-Party-ID P-Charging-Vector Identity " +
    "Identity-Info Accept-Contact Reject-Contact Request-Disposition Security-Client Security-Server Security-Verify " +
    "P-Access-Network-Info P-Visited-Network-ID P-Early-Media P-Called-Party-ID P-Associated-URI Geolocation").split(" ").forEach(function (n) { CANON[n.toLowerCase()] = n; });

  var LISTS = {};
  ("Via Contact Route Record-Route Path Service-Route Allow Supported Require Proxy-Require Unsupported Accept Accept-Encoding " +
    "Accept-Language Content-Encoding Content-Language Allow-Events Alert-Info Call-Info Error-Info In-Reply-To Warning Security-Client " +
    "Security-Server Security-Verify P-Associated-URI History-Info").split(" ").forEach(function (n) { LISTS[n] = true; });
  var SINGLE = ["From", "To", "Call-ID", "CSeq", "Max-Forwards", "Content-Length", "Content-Type"];
  var AUTH = ["WWW-Authenticate", "Proxy-Authenticate", "Authorization", "Proxy-Authorization", "Authentication-Info"];
  var METHODS = ["INVITE", "ACK", "BYE", "CANCEL", "OPTIONS", "REGISTER", "SUBSCRIBE", "NOTIFY", "REFER", "MESSAGE", "INFO", "PRACK", "UPDATE", "PUBLISH"];
  var STREAM = ["TCP", "TLS"]; /* byte streams; UDP, SCTP and WebSocket keep message boundaries (RFC 7118 §5) */

  function classOf(code) {
    switch (Math.floor(code / 100)) {
      case 1: return FS.t("1xx provisional");
      case 2: return FS.t("2xx success");
      case 3: return FS.t("3xx redirection");
      case 4: return FS.t("4xx client error");
      case 5: return FS.t("5xx server error");
      case 6: return FS.t("6xx global failure");
      default: return "";
    }
  }

  function utf8len(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) { n += 4; i++; }
      else n += 3;
    }
    return n;
  }

  /* split on a separator outside "quotes" and <angle brackets> */
  function splitTop(s, sep) {
    var out = [], cur = "", inq = false, depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (inq) { cur += ch; if (ch === "\\" && i + 1 < s.length) cur += s.charAt(++i); else if (ch === '"') inq = false; continue; }
      if (ch === '"') inq = true;
      else if (ch === "<") depth++;
      else if (ch === ">" && depth > 0) depth--;
      else if (ch === sep && depth === 0) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); }).filter(function (x) { return x !== ""; });
  }
  function unquote(v) { return /^".*"$/.test(v) ? v.slice(1, -1).replace(/\\(.)/g, "$1") : v; }
  function params(parts) {
    return parts.map(function (p) {
      var i = p.indexOf("=");
      return i < 0 ? { name: p.toLowerCase(), value: null } : { name: p.slice(0, i).trim().toLowerCase(), value: unquote(p.slice(i + 1).trim()) };
    });
  }
  function pget(list, name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    return null;
  }

  /* From, To, Contact, Route: "Display" <uri>;params or uri;params */
  function addr(v) {
    var s = v.trim(), out = { display: null, uri: "", params: [] }, lt = -1, inq = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "\\" && inq) i++;
      else if (ch === '"') inq = !inq;
      else if (ch === "<" && !inq) { lt = i; break; }
    }
    if (lt >= 0) {
      var gt = s.indexOf(">", lt), disp = s.slice(0, lt).trim();
      out.uri = s.slice(lt + 1, gt < 0 ? s.length : gt);
      if (disp) out.display = unquote(disp);
      var after = gt < 0 ? "" : s.slice(gt + 1).trim();
      out.params = params(splitTop(after.charAt(0) === ";" ? after.slice(1) : "", ";"));
    } else {
      var parts = splitTop(s, ";");
      out.uri = parts.shift() || "";
      out.params = params(parts);
    }
    return out;
  }

  function parseVia(r, v, n) {
    var m = /^SIP\s*\/\s*([^\s/]+)\s*\/\s*([^\s/]+)\s+([^;\s]+)\s*(.*)$/i.exec(v);
    if (!m) { add(r, "error", fmt(FS.t("Via %s is not in the form SIP/2.0/UDP host:port;branch=…"), n)); return { raw: v, n: n }; }
    var via = { n: n, raw: v, version: m[1], transport: m[2].toUpperCase(), sentBy: m[3], params: params(splitTop(m[4].replace(/^;/, ""), ";")) };
    var h = /^\[([^\]]+)\](?::(\d+))?$/.exec(via.sentBy) || /^([^:]+)(?::(\d+))?$/.exec(via.sentBy);
    via.host = h ? h[1] : via.sentBy;
    via.port = h && h[2] ? +h[2] : null;
    var branch = pget(via.params, "branch"), rport = pget(via.params, "rport"), received = pget(via.params, "received");
    via.branch = branch ? branch.value : null;
    via.cookie = !!(via.branch && via.branch.indexOf("z9hG4bK") === 0);
    via.received = received ? received.value : null;
    via.rport = rport ? (rport.value === null || rport.value === "" ? "" : rport.value) : null;
    if (via.version !== "2.0") add(r, "error", fmt(FS.t("Via %s: the protocol version is SIP/%s, not SIP/2.0"), n, via.version));
    if (!branch || !branch.value) add(r, "error", fmt(FS.t("Via %s has no branch (RFC 3261 §8.1.1.7)"), n));
    else if (!via.cookie) add(r, "warn", fmt(FS.t("Via %s: the branch does not start with z9hG4bK, so it is not an RFC 3261 transaction id (an RFC 2543 element)"), n));
    if (via.received && via.host !== via.received) {
      add(r, "info", fmt(FS.t("Via %s: sent-by %s but received %s: the sender is behind NAT or its address was rewritten"), n, via.host, via.received));
    }
    if (via.rport !== null && via.rport !== "" && !/^\d+$/.test(via.rport)) add(r, "error", fmt(FS.t("Via %s: rport is not a number"), n));
    return via;
  }

  function parseAuth(h) {
    var m = /^(\S+)\s*(.*)$/.exec(h.value) || [null, "", ""], scheme = m[1], rest = m[2];
    if (h.canon === "Authentication-Info") { scheme = ""; rest = h.value; }
    var list = splitTop(rest, ",").map(function (p) {
      var i = p.indexOf("=");
      return i < 0 ? { name: p, value: "" } : { name: p.slice(0, i).trim().toLowerCase(), value: unquote(p.slice(i + 1).trim()) };
    });
    return { header: h.canon, scheme: scheme, params: list };
  }

  function parse(text, opts) {
    opts = opts || {};
    var r = { empty: false, problems: [], headers: [], details: {}, body: null, startLine: null, kind: "unknown", lineEnding: "none" };
    var s = String(text == null ? "" : text).replace(/^(?:[ \t]*\r?\n)+/, "");
    if (!s.trim()) { r.empty = true; return r; }
    var hasCR = s.indexOf("\r") >= 0, bareLF = /(^|[^\r])\n/.test(s);
    r.lineEnding = hasCR ? (bareLF ? "mixed" : "crlf") : (s.indexOf("\n") >= 0 ? "lf" : "none");
    if (!opts.textarea && (r.lineEnding === "lf" || r.lineEnding === "mixed")) add(r, "info", FS.t("The lines end in LF only; SIP uses CRLF. Parsed anyway."));

    var sep = /\r?\n\r?\n/.exec(s), head = sep ? s.slice(0, sep.index) : s, bodyText = sep ? s.slice(sep.index + sep[0].length) : "";
    var lines = head.split(/\r?\n/), first = lines.shift();

    /* start line */
    var resp = /^SIP\/(\S+)\s+(\d+)\s*(.*)$/i.exec(first), req = /^(\S+)\s+(\S+)\s+(SIP\/\S+)\s*$/i.exec(first);
    if (resp) {
      var code = +resp[2];
      r.kind = "response";
      r.startLine = { version: "SIP/" + resp[1], code: code, reason: resp[3].trim(), cls: classOf(code) };
      if (resp[2].length !== 3 || code < 100 || code > 699) add(r, "error", fmt(FS.t("Status code %s is not in 100 to 699"), resp[2]));
      if (resp[1] !== "2.0") add(r, "error", fmt(FS.t("The version is SIP/%s, not SIP/2.0"), resp[1]));
      if (!r.startLine.reason) add(r, "warn", FS.t("The status line has no reason phrase"));
    } else if (req) {
      r.kind = "request";
      r.startLine = { method: req[1], uri: req[2], version: req[3] };
      if (!/^[A-Za-z0-9\-.!%*_+`'~]+$/.test(req[1])) add(r, "error", fmt(FS.t("%s is not a valid method token"), req[1]));
      else if (req[1] !== req[1].toUpperCase()) add(r, "warn", FS.t("Methods are case-sensitive and written in capitals"));
      else if (METHODS.indexOf(req[1]) < 0) add(r, "info", fmt(FS.t("Method %s is not one this tool knows; checked as a generic request"), req[1]));
      if (req[3].toUpperCase() !== "SIP/2.0") add(r, "error", fmt(FS.t("The version is %s, not SIP/2.0"), req[3]));
      if (/^</.test(req[2])) add(r, "warn", FS.t("The Request-URI is written without < >"));
    } else {
      add(r, "error", FS.t("The first line is neither a request line (METHOD uri SIP/2.0) nor a status line (SIP/2.0 200 OK)"));
      r.startLine = { raw: first };
    }

    /* headers: join folded lines, expand compact names */
    var raw = [];
    lines.forEach(function (ln) {
      if (/^[ \t]/.test(ln) && raw.length) { raw[raw.length - 1].value += " " + ln.trim(); raw[raw.length - 1].folded = true; return; }
      var i = ln.indexOf(":");
      if (i < 1 || /\s/.test(ln.slice(0, i).trim()) || ln.slice(0, i).trim() === "") { if (ln.trim()) add(r, "error", fmt(FS.t("Not a header line (no name before the colon): %s"), ln.length > 60 ? ln.slice(0, 60) + "…" : ln)); return; }
      raw.push({ name: ln.slice(0, i).trim(), value: ln.slice(i + 1).trim(), folded: false });
    });
    raw.forEach(function (h, idx) {
      var low = h.name.toLowerCase();
      h.compact = h.name.length === 1 && !!COMPACT[low];
      h.canon = h.compact ? COMPACT[low] : (CANON[low] || h.name);
      h.values = LISTS[h.canon] && h.value !== "*" ? splitTop(h.value, ",") : [h.value];
      if (!h.values.length) h.values = [""];
      h.line = idx + 2;
      if (h.name.length === 1 && !h.compact) add(r, "info", fmt(FS.t("Unknown one-letter header name %s"), h.name));
    });
    r.headers = raw;
    function all(name) { return raw.filter(function (h) { return h.canon === name; }); }
    function vals(name) { return all(name).reduce(function (a, h) { return a.concat(h.values); }, []); }
    var d = r.details;
    function count(name) { return all(name).length; }

    /* mandatory headers (RFC 3261 §8.1.1 for requests, §8.2.6 for responses) */
    var need = r.kind === "request" ? ["To", "From", "CSeq", "Call-ID", "Max-Forwards", "Via"] : (r.kind === "response" ? ["To", "From", "CSeq", "Call-ID", "Via"] : []);
    need.forEach(function (n) { if (!count(n)) add(r, "error", fmt(FS.t("Missing %s, which every %s must have (RFC 3261 %s)"), n, r.kind === "request" ? FS.t("request") : FS.t("response"), r.kind === "request" ? "§8.1.1" : "§8.2.6")); });
    SINGLE.forEach(function (n) { if (count(n) > 1) add(r, "warn", fmt(FS.t("%s appears %s times; it may appear only once"), n, count(n))); });

    /* Via */
    d.via = vals("Via").map(function (v, i) { return parseVia(r, v, i + 1); });
    var transport = d.via[0] && d.via[0].transport;

    /* From, To */
    ["From", "To"].forEach(function (n) {
      var v = vals(n)[0];
      if (v === undefined) return;
      var a = addr(v);
      a.tag = (pget(a.params, "tag") || {}).value || null;
      if (!/^(sips?|tel):/i.test(a.uri)) add(r, "warn", fmt(FS.t("The URI in %s is not sip:, sips: or tel:"), n));
      d[n === "From" ? "from" : "to"] = a;
    });
    if (r.kind === "request") {
      if (d.from && !d.from.tag) add(r, "error", FS.t("From has no tag; a request must carry one (RFC 3261 §8.1.1.3)"));
      if (d.to) add(r, "info", d.to.tag ? FS.t("To has a tag: this request is inside a dialog (re-INVITE, BYE, UPDATE…)") : FS.t("To has no tag: this request is outside a dialog (it starts one or stands alone)"));
    }

    /* CSeq */
    var cs = vals("CSeq")[0];
    if (cs !== undefined) {
      var m = /^(\d+)\s+(\S+)$/.exec(cs);
      if (!m) add(r, "error", FS.t("CSeq is not in the form: number METHOD"));
      else {
        d.cseq = { number: +m[1], method: m[2] };
        if (+m[1] > 2147483647) add(r, "warn", FS.t("The CSeq number must be below 2^31 (RFC 3261 §8.1.1.5)"));
        if (r.kind === "request" && m[2] !== r.startLine.method) add(r, "error", fmt(FS.t("The CSeq method (%s) differs from the request method (%s)"), m[2], r.startLine.method));
      }
    }
    d.callId = vals("Call-ID")[0] || null;
    if (count("Call-ID") && !d.callId) add(r, "error", FS.t("Call-ID is empty"));

    /* Max-Forwards */
    var mf = vals("Max-Forwards")[0];
    if (mf !== undefined) {
      if (!/^\d+$/.test(mf) || +mf > 255) add(r, "error", FS.t("Max-Forwards must be a number from 0 to 255"));
      else if (+mf === 0 && r.kind === "request") add(r, "warn", FS.t("Max-Forwards is 0: a proxy answers this request with 483 Too Many Hops"));
      d.maxForwards = mf;
    }

    /* Contact, Route, Record-Route */
    d.contact = vals("Contact").map(function (v) { return v === "*" ? { star: true } : addr(v); });
    d.route = vals("Route").map(addr);
    d.recordRoute = vals("Record-Route").map(addr);
    [d.route, d.recordRoute].forEach(function (list) {
      list.forEach(function (a) {
        a.lr = /(^|;)lr(=|;|\?|$)/i.test(a.uri.replace(/^[^;]*/, ""));
        if (!a.lr) add(r, "info", fmt(FS.t("%s has no lr: that hop is a strict router (RFC 2543) and rewrites the Request-URI"), a.uri));
      });
    });
    var cseqMethod = d.cseq && d.cseq.method;
    if (r.kind === "request" && r.startLine.method === "INVITE" && !d.contact.length) add(r, "error", FS.t("An INVITE needs a Contact, or the dialog has no remote target (RFC 3261 §8.1.1.8)"));
    if (r.kind === "response" && r.startLine.code >= 200 && r.startLine.code < 300 && cseqMethod === "INVITE" && !d.contact.length) add(r, "error", FS.t("A 2xx to an INVITE needs a Contact (RFC 3261 §12.1.1)"));
    if (r.kind === "response" && d.to && !d.to.tag && r.startLine.code !== 100) {
      if (r.startLine.code >= 200 && r.startLine.code < 300) add(r, "error", FS.t("A 2xx response must have a tag in To (RFC 3261 §8.2.6.2)"));
      else add(r, "warn", FS.t("The To header has no tag; every response except 100 should have one (RFC 3261 §8.2.6.2)"));
    }

    /* authentication */
    d.auth = raw.filter(function (h) { return AUTH.indexOf(h.canon) >= 0; }).map(parseAuth);
    d.auth.forEach(function (a) {
      if (a.scheme.toLowerCase() === "digest" && !pget(a.params, "algorithm")) add(r, "info", fmt(FS.t("%s has no algorithm: MD5 is assumed"), a.header));
      if (a.scheme.toLowerCase() === "digest" && /^(WWW|Proxy)-Authenticate$/.test(a.header) && !pget(a.params, "nonce")) add(r, "error", fmt(FS.t("%s has no nonce"), a.header));
    });
    if (r.kind === "response" && r.startLine.code === 401 && !all("WWW-Authenticate").length) add(r, "error", FS.t("A 401 needs a WWW-Authenticate header"));
    if (r.kind === "response" && r.startLine.code === 407 && !all("Proxy-Authenticate").length) add(r, "error", FS.t("A 407 needs a Proxy-Authenticate header"));

    /* body and Content-Length */
    var ctype = (vals("Content-Type")[0] || "").split(";")[0].trim().toLowerCase();
    var norm = bodyText.replace(/\r\n/g, "\n"), nl = (norm.match(/\n/g) || []).length;
    var lenLF = utf8len(norm), lenCRLF = lenLF + nl, cl = vals("Content-Length")[0];
    r.body = { text: bodyText, type: ctype, length: hasCR ? utf8len(bodyText) : lenCRLF, declared: null, sdp: ctype === "application/sdp" };
    if (cl !== undefined) {
      if (!/^\d+$/.test(cl)) add(r, "error", fmt(FS.t("Content-Length is not a number: %s"), cl));
      else {
        var n = +cl;
        r.body.declared = n;
        var real = r.body.length, okLF = !hasCR && n === lenLF && nl > 0;
        if (n !== real && !okLF) {
          var diff = n - real, hint = "", chars = hasCR ? bodyText : norm.replace(/\n/g, "\r\n");
          if (diff === 2 || (!hasCR && n - lenLF === 1)) hint = " " + FS.t("The paste may have lost the final line break.");
          else if (diff < 0 && real === chars.length && /^\s*$/.test(chars.slice(n))) hint = " " + FS.t("The extra bytes are only whitespace (blank lines at the end of the paste?).");
          add(r, "error", fmt(FS.t("Content-Length says %s bytes but the body has %s (%s)."), n, real, (diff > 0 ? "+" : "") + diff) + hint);
        } else if (okLF) add(r, "info", FS.t("Content-Length matches only if each line break counts as one byte (bare LF); on the wire SIP bodies use CRLF."));
      }
    } else if (STREAM.indexOf(transport || "") >= 0) add(r, "warn", fmt(FS.t("No Content-Length: it is required over %s (RFC 3261 §18.3)"), transport));
    else if (bodyText.length) add(r, "info", FS.t("No Content-Length: allowed over UDP, where the body is the rest of the datagram"));
    if (bodyText.length && !ctype) add(r, "error", FS.t("The message has a body but no Content-Type (RFC 3261 §20.15)"));
    if (/^multipart\//.test(ctype)) add(r, "info", FS.t("Multipart body: shown as plain text, parts are not split"));
    return r;
  }

  var api = { parse: parse, addr: addr, splitTop: splitTop, utf8len: utf8len };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sip-message-parser"]');
    if (!lab) return;
    var input = lab.querySelector("[data-input]"), out = lab.querySelector("[data-out]"), sdpNote = lab.querySelector("[data-sdp-note]");

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function heading(text) { return el("h3", "", text); }
    function kv(rows) {
      var dl = el("dl", "lab-kv");
      rows.forEach(function (row) {
        if (row[1] === null || row[1] === undefined || row[1] === "") return;
        dl.appendChild(el("dt", "", row[0]));
        dl.appendChild(el("dd", "", row[1]));
      });
      return dl;
    }
    /* a cell is a string, [string, class], or {lines: [...]} (one line per value) */
    function table(head, rows, mono) {
      var wrap = el("div", "lab-table-wrap"), t = el("table", "lab-table"), tr = el("tr");
      head.forEach(function (h) { tr.appendChild(el("th", "", h)); });
      t.appendChild(el("thead")).appendChild(tr);
      var body = t.appendChild(el("tbody"));
      rows.forEach(function (row) {
        var r = el("tr");
        row.forEach(function (c, i) {
          var td;
          if (c && c.lines) { td = el("td", "mono"); c.lines.forEach(function (l) { td.appendChild(el("div", "", l)); }); }
          else if (Array.isArray(c)) td = el("td", c[1], c[0]);
          else td = el("td", i < mono ? "mono" : "", c);
          r.appendChild(td);
        });
        body.appendChild(r);
      });
      wrap.appendChild(t);
      return wrap;
    }
    var LEVEL = { error: [FS.t("Error"), "lab-warn"], warn: [FS.t("Warning"), "lab-warn"], info: [FS.t("Note"), ""] };
    var yes = function (b) { return b ? FS.t("yes") : FS.t("no"); };
    function addrRows(label, a) {
      return [[label, a.display ? '"' + a.display + '" <' + a.uri + ">" : a.uri], [FS.t("tag"), a.tag]];
    }

    function render() {
      var r = parse(input.value, { textarea: true }), d = r.details;
      out.textContent = "";
      sdpNote.hidden = true;
      if (r.empty) return;
      if (r.problems.length) {
        out.appendChild(heading(FS.t("Checks")));
        out.appendChild(table([FS.t("Level"), FS.t("Message")], r.problems.map(function (p) { return [[LEVEL[p.level][0], LEVEL[p.level][1]], p.msg]; }), 0));
      }
      var sl = r.startLine;
      out.appendChild(heading(r.kind === "response" ? FS.t("Status line") : FS.t("Request line")));
      if (r.kind === "request") out.appendChild(kv([[FS.t("Method"), sl.method], [FS.t("Request-URI"), sl.uri], [FS.t("Version"), sl.version]]));
      else if (r.kind === "response") out.appendChild(kv([[FS.t("Status code"), String(sl.code)], [FS.t("Reason"), sl.reason], [FS.t("Class"), sl.cls], [FS.t("Version"), sl.version]]));
      else out.appendChild(kv([[FS.t("Line"), sl.raw]]));

      if (r.headers.length) {
        out.appendChild(heading(FS.t("Headers")));
        out.appendChild(table(["#", FS.t("Header"), FS.t("Value")], r.headers.map(function (h, i) {
          var name = h.canon + (h.compact ? " (" + h.name + ")" : "") + (h.folded ? " ↵" : "");
          return [String(i + 1), name, { lines: h.values }];
        }), 2));
      }
      if (d.via && d.via.length) {
        out.appendChild(heading("Via"));
        out.appendChild(table(["#", FS.t("Protocol"), "sent-by", "branch", FS.t("Cookie"), "received", "rport", FS.t("Other")], d.via.map(function (v) {
          if (!v.transport) return [String(v.n), v.raw, "", "", "", "", "", ""];
          var other = v.params.filter(function (p) { return ["branch", "received", "rport"].indexOf(p.name) < 0; }).map(function (p) { return p.value === null ? p.name : p.name + "=" + p.value; }).join(";");
          return [String(v.n), "SIP/" + v.version + "/" + v.transport, v.sentBy, v.branch || "", v.branch ? yes(v.cookie) : "", v.received || "", v.rport === null ? "" : (v.rport === "" ? FS.t("requested") : v.rport), other];
        }), 8));
      }
      if (d.from || d.to) {
        out.appendChild(heading("From / To"));
        out.appendChild(kv([].concat(d.from ? addrRows("From", d.from) : [], d.to ? addrRows("To", d.to) : [])));
      }
      var ids = [];
      if (d.cseq) ids.push(["CSeq", d.cseq.number + " " + d.cseq.method]);
      if (d.callId) ids.push(["Call-ID", d.callId]);
      if (d.maxForwards !== undefined) ids.push(["Max-Forwards", d.maxForwards]);
      if (ids.length) { out.appendChild(heading(FS.t("Transaction and dialog"))); out.appendChild(kv(ids)); }
      if (d.contact && d.contact.length) {
        out.appendChild(heading("Contact"));
        out.appendChild(table([FS.t("URI"), FS.t("Display name"), FS.t("Parameters")], d.contact.map(function (c) {
          return c.star ? ["*", "", ""] : [c.uri, c.display || "", c.params.map(function (p) { return p.value === null ? p.name : p.name + "=" + p.value; }).join(";")];
        }), 1));
      }
      [["Route", d.route], ["Record-Route", d.recordRoute]].forEach(function (x) {
        if (!x[1] || !x[1].length) return;
        out.appendChild(heading(x[0]));
        out.appendChild(table(["#", FS.t("URI"), "lr"], x[1].map(function (a, i) { return [String(i + 1), a.uri, yes(a.lr)]; }), 2));
      });
      (d.auth || []).forEach(function (a) {
        out.appendChild(heading(a.header));
        out.appendChild(kv([[FS.t("Scheme"), a.scheme]].concat(a.params.map(function (p) { return [p.name, p.value]; }))));
      });
      if (r.body && (r.body.text.length || r.body.declared !== null)) {
        out.appendChild(heading(FS.t("Body")));
        out.appendChild(kv([["Content-Type", r.body.type], [FS.t("Content-Length (declared)"), r.body.declared === null ? FS.t("absent") : String(r.body.declared)], [FS.t("Body length (bytes, CRLF)"), String(r.body.length)]]));
        if (r.body.text.trim()) out.appendChild(el("pre", "lab-pre", r.body.text.replace(/\s+$/, "")));
        sdpNote.hidden = !r.body.sdp;
      }
    }

    input.addEventListener("input", render);
    lab.querySelector("[data-example]").addEventListener("click", function () { input.value = input.defaultValue; render(); input.focus(); });
    lab.querySelector("[data-example-response]").addEventListener("click", function () { input.value = lab.querySelector("[data-response]").content.textContent; render(); input.focus(); });
    lab.querySelector("[data-clear]").addEventListener("click", function () { input.value = ""; render(); input.focus(); });
    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
