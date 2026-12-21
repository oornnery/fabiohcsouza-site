/* SDP inspector: reads an SDP body (RFC 8866) and shows the session, every media section, the codec behind each
   payload type, direction, DTMF, RTCP, ICE, DTLS and SRTP attributes, and flags what usually breaks audio:
   private or 0.0.0.0 addresses, rejected streams, undefined payload types, hold. Runs in the browser; nothing is sent. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };

  function fmt(s) {
    var a = Array.prototype.slice.call(arguments, 1);
    return s.replace(/%s/g, function () { return String(a.shift()); });
  }

  /* RFC 3551 table 4 and 5: name, clock rate, channels */
  var STATIC = {
    0: ["PCMU", 8000, 1], 3: ["GSM", 8000, 1], 4: ["G723", 8000, 1], 5: ["DVI4", 8000, 1], 6: ["DVI4", 16000, 1], 7: ["LPC", 8000, 1],
    8: ["PCMA", 8000, 1], 9: ["G722", 8000, 1], 10: ["L16", 44100, 2], 11: ["L16", 44100, 1], 12: ["QCELP", 8000, 1], 13: ["CN", 8000, 1],
    14: ["MPA", 90000, null], 15: ["G728", 8000, 1], 16: ["DVI4", 11025, 1], 17: ["DVI4", 22050, 1], 18: ["G729", 8000, 1],
    25: ["CelB", 90000, null], 26: ["JPEG", 90000, null], 28: ["nv", 90000, null], 31: ["H261", 90000, null], 32: ["MPV", 90000, null],
    33: ["MP2T", 90000, null], 34: ["H263", 90000, null]
  };
  var DIRECTIONS = ["sendrecv", "sendonly", "recvonly", "inactive"];
  var HASH_BYTES = { "sha-1": 20, "sha-224": 28, "sha-256": 32, "sha-384": 48, "sha-512": 64, "md5": 16, "md2": 16 };
  var SRTP_KEY_BYTES = { "AES_CM_128_HMAC_SHA1_80": 30, "AES_CM_128_HMAC_SHA1_32": 30, "AES_256_CM_HMAC_SHA1_80": 46, "AES_256_CM_HMAC_SHA1_32": 46, "AEAD_AES_128_GCM": 28, "AEAD_AES_256_GCM": 44 };
  var EVENT_NAMES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "#", "A", "B", "C", "D", "flash"];
  var CONSUMED = ["rtpmap", "fmtp", "ptime", "maxptime", "rtcp", "rtcp-mux", "ice-ufrag", "ice-pwd", "ice-options", "ice-lite", "candidate",
    "end-of-candidates", "fingerprint", "setup", "crypto", "sendrecv", "sendonly", "recvonly", "inactive"];

  function isIPv4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    return !!m && m.slice(1).every(function (x) { return +x <= 255; });
  }
  /* what kind of address sits in c= */
  function classify(addr) {
    var m = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(addr);
    if (m && isIPv4(addr)) {
      var a = +m[1], b = +m[2];
      if (addr === "0.0.0.0") return "unspecified";
      if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return "private";
      if (a === 127) return "loopback";
      if (a === 169 && b === 254) return "linklocal";
      if (a === 100 && b >= 64 && b <= 127) return "cgnat";
      if (a >= 224 && a <= 239) return "multicast";
      return "public";
    }
    if (addr.indexOf(":") >= 0) {
      var low = addr.toLowerCase();
      if (/^[0:]+$/.test(low)) return "unspecified";
      if (/^[0:]*:0*1$/.test(low)) return "loopback";
      if (/^f[cd][0-9a-f]{2}:/.test(low)) return "private";
      if (/^fe[89ab][0-9a-f]:/.test(low)) return "linklocal";
      if (/^ff/.test(low)) return "multicast";
      return "public";
    }
    return /^[A-Za-z0-9.-]+$/.test(addr) ? "hostname" : "invalid";
  }

  function conn(v) {
    var m = /^(\S+)\s+(\S+)\s+(\S+)\s*$/.exec(v);
    if (!m) return null;
    var parts = m[3].split("/"), c = { nettype: m[1], addrtype: m[2], address: parts[0], ttl: null, count: null };
    if (m[2] === "IP4") { c.ttl = parts[1] || null; c.count = parts[2] || null; } else c.count = parts[1] || null;
    c.kind = classify(c.address);
    return c;
  }

  function ranges(v) {
    var set = {};
    String(v || "").split(",").forEach(function (p) {
      var m = /^\s*(\d+)(?:-(\d+))?\s*$/.exec(p);
      if (!m) return;
      for (var i = +m[1]; i <= +(m[2] || m[1]) && i < 256; i++) set[i] = true;
    });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }
  function eventLabel(events) {
    var low = events.filter(function (e) { return e <= 16; }), n = low.length;
    if (n && low[0] === 0 && low[n - 1] === n - 1 && n >= 16) return "0-9 * # A-D" + (n === 17 ? " + flash" : "");
    return low.map(function (e) { return EVENT_NAMES[e]; }).concat(events.length > n ? [fmt(FS.t("%s other events"), events.length - n)] : []).join(" ");
  }

  function attrsOf(list, name) { return list.filter(function (a) { return a.name === name; }); }
  function attr(list, name) { var x = attrsOf(list, name)[0]; return x ? x.value : undefined; }

  function parseCandidate(v) {
    var m = /^(\S+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(\d+)\s+typ\s+(\S+)(.*)$/.exec(v);
    if (!m) return null;
    var c = { foundation: m[1], component: +m[2], transport: m[3].toUpperCase(), priority: +m[4], ip: m[5], port: +m[6], type: m[7], raddr: null, rport: null };
    var r = /raddr\s+(\S+)/.exec(m[8]), p = /rport\s+(\d+)/.exec(m[8]);
    if (r) c.raddr = r[1];
    if (p) c.rport = +p[1];
    return c;
  }

  function parse(text) {
    var res = { empty: false, problems: [], session: null, media: [] };
    var src = String(text == null ? "" : text);
    if (!src.trim()) { res.empty = true; return res; }
    function add(level, msg, media) { res.problems.push({ level: level, msg: msg, media: media || 0 }); }

    var sess = { v: null, o: null, s: null, i: null, u: null, e: null, p: null, c: null, b: [], t: [], attrs: [] }, cur = null, lineNo = 0, firstType = null;
    src.split(/\r?\n/).forEach(function (raw) {
      lineNo++;
      var line = raw.replace(/\s+$/, "");
      if (!line) return;
      var m = /^([a-z])=(.*)$/.exec(line);
      if (!m) { add("error", fmt(FS.t("Line %s is not in the form x=value: %s"), lineNo, line.length > 50 ? line.slice(0, 50) + "…" : line)); return; }
      var k = m[1], val = m[2];
      if (!firstType) firstType = k;
      if (k === "m") {
        var mm = /^(\S+)\s+(\d+)(?:\/(\d+))?\s+(\S+)\s*(.*)$/.exec(val);
        cur = { n: res.media.length + 1, raw: val, type: "", port: null, portCount: null, proto: "", fmts: [], c: null, b: [], attrs: [], i: null };
        if (!mm) { add("error", fmt(FS.t("m= line is not in the form: media port proto formats (%s)"), val), cur.n); }
        else {
          cur.type = mm[1]; cur.port = +mm[2]; cur.portCount = mm[3] ? +mm[3] : null; cur.proto = mm[4];
          cur.fmts = mm[5].split(/\s+/).filter(Boolean);
          if (cur.port > 65535) add("error", fmt(FS.t("Port %s is out of range"), cur.port), cur.n);
        }
        res.media.push(cur);
        return;
      }
      var tgt = cur || sess;
      switch (k) {
        case "v": sess.v = val; break;
        case "o": sess.o = val; break;
        case "s": sess.s = val; break;
        case "i": tgt.i = val; break;
        case "u": sess.u = val; break;
        case "e": sess.e = val; break;
        case "p": sess.p = val; break;
        case "c": { var c = conn(val); if (!c) add("error", fmt(FS.t("c= is not in the form: IN IP4 address (%s)"), val), cur ? cur.n : 0); tgt.c = c || { raw: val, kind: "invalid", address: val }; break; }
        case "b": { var bm = /^([A-Za-z0-9-]+):(\d+)$/.exec(val); if (bm) tgt.b.push({ type: bm[1], value: +bm[2] }); else add("warn", fmt(FS.t("b= is not in the form type:value (%s)"), val), cur ? cur.n : 0); break; }
        case "t": sess.t.push(val); break;
        case "a": { var i = val.indexOf(":"); tgt.attrs.push(i < 0 ? { name: val, value: null } : { name: val.slice(0, i), value: val.slice(i + 1) }); break; }
        case "r": case "z": case "k": break;
        default: add("warn", fmt(FS.t("Unknown line type %s="), k), cur ? cur.n : 0);
      }
    });
    res.session = sess;
    sess.other = sess.attrs.filter(function (a) { return CONSUMED.indexOf(a.name) < 0; });

    /* session checks */
    if (firstType && firstType !== "v") add("warn", FS.t("v= must be the first line"));
    if (sess.v === null) add("error", FS.t("No v= line"));
    else if (sess.v.trim() !== "0") add("error", fmt(FS.t("v= is %s; the only version is 0"), sess.v));
    sess.origin = null;
    if (sess.o === null) add("error", FS.t("No o= (origin) line"));
    else {
      var o = sess.o.trim().split(/\s+/);
      if (o.length !== 6) add("error", FS.t("o= needs six fields: username session-id version nettype addrtype address"));
      else {
        sess.origin = { username: o[0], id: o[1], version: o[2], nettype: o[3], addrtype: o[4], address: o[5], kind: classify(o[5]) };
        if (!/^\d+$/.test(o[1]) || !/^\d+$/.test(o[2])) add("warn", FS.t("The session id and version in o= should be numbers"));
      }
    }
    if (sess.s === null) add("error", FS.t("No s= (session name) line; use s=- if there is no name"));
    if (!sess.t.length) add("error", FS.t("No t= (timing) line; t=0 0 means no time limit"));
    if (!res.media.length) add("warn", FS.t("There are no m= lines: the session describes no media"));
    var sessDir = DIRECTIONS.filter(function (d) { return attrsOf(sess.attrs, d).length; })[0] || null;
    var sessIce = { ufrag: attr(sess.attrs, "ice-ufrag"), pwd: attr(sess.attrs, "ice-pwd"), lite: attrsOf(sess.attrs, "ice-lite").length > 0 };
    sess.ice = sessIce;
    sess.direction = sessDir;

    /* media */
    res.media.forEach(function (m) {
      var n = m.n, A = m.attrs;
      var rtp = /(^|\/)RTP\//.test(m.proto);
      m.rtp = rtp;
      m.connection = m.c || sess.c;
      m.connectionFrom = m.c ? "media" : (sess.c ? "session" : null);
      if (!m.connection) add("error", FS.t("No connection address: c= is neither in the media section nor at session level"), n);
      var dirs = DIRECTIONS.filter(function (d) { return attrsOf(A, d).length; });
      if (dirs.length > 1) add("warn", fmt(FS.t("More than one direction attribute: %s"), dirs.join(", ")), n);
      m.direction = dirs[0] || sessDir || "sendrecv";
      m.directionFrom = dirs[0] ? "media" : (sessDir ? "session" : "default");
      m.ptime = attr(A, "ptime"); m.maxptime = attr(A, "maxptime");
      m.rtcp = attr(A, "rtcp");
      m.rtcpMux = attrsOf(A, "rtcp-mux").length > 0;
      m.bandwidth = m.b.length ? m.b : sess.b;

      /* payloads */
      var rtpmap = {}, fmtp = {};
      attrsOf(A, "rtpmap").forEach(function (a) {
        var x = /^(\d+)\s+([^\s/]+)\/(\d+)(?:\/(\d+))?\s*$/.exec(a.value || "");
        if (!x) { add("warn", fmt(FS.t("rtpmap is not in the form: pt name/clock[/channels] (%s)"), a.value), n); return; }
        rtpmap[x[1]] = { name: x[2], clock: +x[3], channels: x[4] ? +x[4] : null };
      });
      attrsOf(A, "fmtp").forEach(function (a) {
        var x = /^(\d+)\s+(.*)$/.exec(a.value || "");
        if (x) fmtp[x[1]] = x[2]; else add("warn", fmt(FS.t("fmtp is not in the form: pt parameters (%s)"), a.value), n);
      });
      m.payloads = [];
      if (rtp) {
        var seen = {};
        m.fmts.forEach(function (f) {
          if (!/^\d+$/.test(f) || +f > 127) { add("error", fmt(FS.t("%s is not a valid RTP payload type (0 to 127)"), f), n); return; }
          var pt = +f, st = STATIC[pt], mp = rtpmap[f], p = { pt: pt, name: "", clock: null, channels: null, fmtp: fmtp[f] || "", from: "" };
          if (seen[f]) add("warn", fmt(FS.t("Payload type %s is listed twice"), f), n);
          seen[f] = true;
          if (mp) {
            p.name = mp.name; p.clock = mp.clock; p.channels = mp.channels || (m.type === "audio" ? 1 : null); p.from = "rtpmap";
            if (st && st[0].toLowerCase() !== mp.name.toLowerCase()) add("warn", fmt(FS.t("Payload type %s is %s in RFC 3551 but rtpmap says %s"), f, st[0], mp.name), n);
          } else if (st) { p.name = st[0]; p.clock = st[1]; p.channels = st[2]; p.from = "static"; }
          else if (m.port === 0) p.from = "";
          else if (pt >= 96) add("warn", fmt(FS.t("Payload type %s is dynamic (96 to 127) and has no rtpmap, so the receiver cannot know the codec"), f), n);
          else add("warn", fmt(FS.t("Payload type %s is not a static type this tool knows and has no rtpmap"), f), n);
          m.payloads.push(p);
        });
        Object.keys(rtpmap).concat(Object.keys(fmtp)).forEach(function (k) {
          if (m.fmts.indexOf(k) < 0 && !seen["x" + k]) { seen["x" + k] = true; add("info", fmt(FS.t("Payload type %s has rtpmap or fmtp but is not in the m= line"), k), n); }
        });
      }
      var te = m.payloads.filter(function (p) { return p.name.toLowerCase() === "telephone-event"; });
      m.dtmf = te.map(function (p) {
        var events = ranges(p.fmtp || "0-15");
        return { pt: p.pt, clock: p.clock, events: p.fmtp || "0-15", explicit: !!p.fmtp, label: eventLabel(events) };
      });
      if (rtp && m.type === "audio" && m.port !== 0) {
        if (!te.length) add("info", FS.t("No telephone-event (RFC 4733): DTMF can only travel inside the audio or as SIP INFO. If the other side expects RFC 4733 digits, they will be lost"), n);
        var audio = m.payloads.filter(function (p) { return p.name.toLowerCase() !== "telephone-event" && p.name.toLowerCase() !== "cn"; });
        if (!audio.length) add("warn", FS.t("No audio codec in the m= line, only telephone-event or comfort noise"), n);
      }

      /* connection, port, hold */
      var c = m.connection;
      if (m.port === 0) add("info", FS.t("Port 0: this stream is rejected or removed (RFC 3264 §6 and §8.2)"), n);
      var cands = attrsOf(A, "candidate");
      var ice = m.ice = { ufrag: attr(A, "ice-ufrag") || sessIce.ufrag, pwd: attr(A, "ice-pwd") || sessIce.pwd, options: attr(A, "ice-options") || attr(sess.attrs, "ice-options") || "", lite: sessIce.lite, candidates: [], end: attrsOf(A, "end-of-candidates").length > 0 };
      cands.forEach(function (a) { var pc = parseCandidate(a.value || ""); if (pc) ice.candidates.push(pc); else add("warn", fmt(FS.t("candidate is not in the usual form (%s)"), a.value), n); });
      var hasIce = ice.candidates.length > 0 || !!ice.ufrag;
      if (c && c.address && m.port !== 0) {
        if (c.kind === "unspecified") {
          add(hasIce || m.port === 9 ? "info" : "warn", hasIce || m.port === 9 ? FS.t("Address 0.0.0.0 in c= with ICE: a placeholder, the candidates carry the real addresses") : FS.t("Address 0.0.0.0 in c=: no media is sent to it. That is the old RFC 2543 way of holding a call (RFC 3264 §8.4 recommends a=sendonly instead), or a broken SDP"), n);
        } else if (c.kind === "private") add(hasIce ? "info" : "warn", hasIce ? FS.t("Private address in c= (RFC 1918 or ULA): with ICE the candidates decide the path") : FS.t("Private address in c= (RFC 1918 or ULA): a peer on the Internet cannot send RTP there. Across NAT this is the classic cause of one-way or no audio unless the SBC or NAT rewrites it"), n);
        else if (c.kind === "loopback") add("warn", FS.t("Loopback address in c=: only this host can reach it"), n);
        else if (c.kind === "linklocal") add("warn", FS.t("Link-local address in c=: only the same network segment can reach it"), n);
        else if (c.kind === "cgnat") add("warn", FS.t("Carrier-grade NAT address (100.64.0.0/10) in c=: not routable on the Internet"), n);
        else if (c.kind === "hostname") add("info", FS.t("A hostname in c=: the receiver has to resolve it"), n);
        else if (c.kind === "invalid") add("error", fmt(FS.t("The address in c= is not an IP address or a hostname: %s"), c.address), n);
        if (c.addrtype === "IP4" && c.kind !== "hostname" && c.kind !== "invalid" && c.address.indexOf(":") >= 0) add("error", FS.t("c= says IP4 but the address is IPv6"), n);
        if (c.addrtype === "IP6" && isIPv4(c.address)) add("error", FS.t("c= says IP6 but the address is IPv4"), n);
      }
      if (m.port !== 0 && (m.direction === "sendonly" || m.direction === "inactive")) add("info", fmt(FS.t("a=%s: this side puts the stream on hold or does not receive (RFC 3264 §8.4)"), m.direction), n);
      if (rtp && m.port % 2 === 1 && !m.rtcpMux && m.port !== 9) add("info", FS.t("Odd RTP port without rtcp-mux: RTP normally uses an even port and RTCP the next one (RFC 3550 §11)"), n);
      ["ptime", "maxptime"].forEach(function (k) { if (m[k] !== undefined && !/^\d+(\.\d+)?$/.test(m[k])) add("warn", fmt(FS.t("%s is not a number"), k), n); });

      /* ICE */
      if (hasIce || ice.lite) {
        if (ice.ufrag && !ice.pwd) add("error", FS.t("ice-ufrag without ice-pwd"), n);
        if (ice.pwd && !ice.ufrag) add("error", FS.t("ice-pwd without ice-ufrag"), n);
        if (ice.ufrag && (ice.ufrag.length < 4 || ice.ufrag.length > 256)) add("warn", FS.t("ice-ufrag must have 4 to 256 characters (RFC 8839 §5.4)"), n);
        if (ice.pwd && (ice.pwd.length < 22 || ice.pwd.length > 256)) add("warn", FS.t("ice-pwd must have 22 to 256 characters (RFC 8839 §5.4)"), n);
        if (ice.candidates.length && !ice.ufrag) add("error", FS.t("Candidates without ice-ufrag and ice-pwd"), n);
        if (ice.candidates.length && !ice.candidates.some(function (x) { return x.type !== "host"; })) add("info", FS.t("Only host candidates: two peers behind different NATs need srflx or relay candidates to connect"), n);
      }

      /* DTLS-SRTP and SDES */
      var fp = attr(A, "fingerprint") || attr(sess.attrs, "fingerprint");
      m.dtls = null;
      if (fp !== undefined) {
        var fm = /^(\S+)\s+(\S+)$/.exec(fp), setup = attr(A, "setup") || attr(sess.attrs, "setup");
        m.dtls = { hash: fm ? fm[1].toLowerCase() : "", fingerprint: fm ? fm[2] : fp, setup: setup || null };
        if (!fm) add("error", FS.t("fingerprint is not in the form: hash AA:BB:…"), n);
        else {
          var bytes = fm[2].split(":");
          if (!(fm[1].toLowerCase() in HASH_BYTES)) add("warn", fmt(FS.t("Unknown fingerprint hash %s"), fm[1]), n);
          else if (bytes.length !== HASH_BYTES[fm[1].toLowerCase()] || !bytes.every(function (b) { return /^[0-9A-Fa-f]{2}$/.test(b); })) add("error", fmt(FS.t("The fingerprint does not look like a %s hash (%s colon-separated hex bytes)"), fm[1], HASH_BYTES[fm[1].toLowerCase()]), n);
        }
        if (!setup) add("warn", FS.t("fingerprint without setup: DTLS needs actpass, active or passive to know who starts the handshake (RFC 5763 §5)"), n);
        else if (["actpass", "active", "passive", "holdconn"].indexOf(setup) < 0) add("error", fmt(FS.t("Unknown setup value %s"), setup), n);
      }
      m.crypto = attrsOf(A, "crypto").map(function (a) {
        var x = /^(\d+)\s+(\S+)\s+(\S+)(?:\s+(.*))?$/.exec(a.value || "");
        if (!x) { add("error", fmt(FS.t("crypto is not in the form: tag suite inline:key (%s)"), (a.value || "").slice(0, 20) + "…"), n); return null; }
        var kp = x[3].split(";").map(function (k) {
          var parts = k.split("|"), im = /^inline:(.*)$/.exec(parts[0]);
          return { method: im ? "inline" : parts[0].split(":")[0], key: im ? im[1] : "", rest: parts.slice(1).join("|") };
        });
        var want = SRTP_KEY_BYTES[x[2]], key = kp[0] && kp[0].key;
        if (!(x[2] in SRTP_KEY_BYTES)) add("info", fmt(FS.t("SRTP suite %s is not one this tool knows"), x[2]), n);
        else if (key && Math.floor(key.replace(/=+$/, "").length * 3 / 4) !== want) add("warn", fmt(FS.t("The inline key for %s should carry %s bytes (key and salt)"), x[2], want), n);
        if (kp[0] && kp[0].method !== "inline") add("warn", fmt(FS.t("Key method %s is not inline"), kp[0].method), n);
        return { tag: x[1], suite: x[2], keys: kp, extra: x[4] || "" };
      }).filter(Boolean);
      if (m.crypto.length && m.dtls) add("warn", FS.t("Both crypto (SDES) and fingerprint (DTLS-SRTP) in the same media: pick one key exchange"), n);

      m.other = A.filter(function (a) { return CONSUMED.indexOf(a.name) < 0; });
    });
    return res;
  }

  var api = { parse: parse, classify: classify };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sdp-inspector"]');
    if (!lab) return;
    var input = lab.querySelector("[data-input]"), reveal = lab.querySelector("[data-reveal]"), out = lab.querySelector("[data-out]");

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function kv(rows) {
      var dl = el("dl", "lab-kv");
      rows.forEach(function (row) {
        if (row[1] === null || row[1] === undefined || row[1] === "") return;
        dl.appendChild(el("dt", "", row[0]));
        dl.appendChild(el("dd", "", row[1]));
      });
      return dl;
    }
    function table(head, rows, mono) {
      var wrap = el("div", "lab-table-wrap"), t = el("table", "lab-table"), tr = el("tr");
      head.forEach(function (h) { tr.appendChild(el("th", "", h)); });
      t.appendChild(el("thead")).appendChild(tr);
      var body = t.appendChild(el("tbody"));
      rows.forEach(function (row) {
        var r = el("tr");
        row.forEach(function (c, i) { r.appendChild(Array.isArray(c) ? el("td", c[1], c[0]) : el("td", i < mono ? "mono" : "", c)); });
        body.appendChild(r);
      });
      wrap.appendChild(t);
      return wrap;
    }
    var LEVEL = { error: [FS.t("Error"), "lab-warn"], warn: [FS.t("Warning"), "lab-warn"], info: [FS.t("Note"), ""] };
    var KIND = { unspecified: FS.t("unspecified"), private: FS.t("private"), loopback: FS.t("loopback"), linklocal: FS.t("link-local"), cgnat: FS.t("carrier-grade NAT"), multicast: FS.t("multicast"), hostname: FS.t("hostname"), public: FS.t("public"), invalid: FS.t("invalid") };
    var FROM = { media: FS.t("media level"), session: FS.t("session level"), "default": FS.t("default") };

    function connText(c, from) {
      if (!c) return "";
      return c.address + "  (" + c.addrtype + ", " + (KIND[c.kind] || "") + (from ? ", " + FROM[from] : "") + ")" + (c.ttl ? "  ttl " + c.ttl : "");
    }
    function mask(key) { return reveal.checked ? key : key.replace(/./g, "•").slice(0, 12) + "…"; }

    function render() {
      var r = parse(input.value);
      out.textContent = "";
      if (r.empty) return;
      function h(text) { out.appendChild(el("h3", "", text)); }
      if (r.problems.length) {
        h(FS.t("Checks"));
        out.appendChild(table([FS.t("Level"), FS.t("Where"), FS.t("Message")], r.problems.map(function (p) {
          return [[LEVEL[p.level][0], LEVEL[p.level][1]], p.media ? "m=" + (r.media[p.media - 1].type || "?") + " #" + p.media : FS.t("session"), p.msg];
        }), 0));
      }
      var s = r.session, o = s.origin;
      h(FS.t("Session"));
      var rows = [["v", s.v], [FS.t("Session name"), s.s], [FS.t("Information"), s.i]];
      if (o) rows.push([FS.t("Origin (o=)"), o.username + " " + o.id + " " + o.version + " " + o.nettype + " " + o.addrtype + " " + o.address], [FS.t("Username"), o.username], [FS.t("Session id"), o.id], [FS.t("Session version"), o.version], [FS.t("Origin address"), o.address + "  (" + (KIND[o.kind] || "") + ")"]);
      rows.push([FS.t("Connection (c=)"), connText(s.c)], [FS.t("Timing (t=)"), s.t.join("  |  ")], [FS.t("Direction"), s.direction]);
      s.b.forEach(function (b) { rows.push([FS.t("Bandwidth"), bw(b)]); });
      if (s.ice.lite) rows.push(["ice-lite", FS.t("yes")]);
      out.appendChild(kv(rows));
      if (s.other.length) out.appendChild(table([FS.t("Session attributes"), FS.t("Value")], s.other.map(function (a) { return [a.name, a.value === null ? "" : a.value]; }), 1));

      r.media.forEach(function (m) {
        h(fmt(FS.t("Media %s"), m.n) + ": " + m.type + " " + m.port + " " + m.proto);
        var mr = [[FS.t("Media type"), m.type], [FS.t("Port"), m.port === 0 ? "0  (" + FS.t("rejected") + ")" : String(m.port) + (m.portCount ? "/" + m.portCount : "")], [FS.t("Protocol"), m.proto],
          [FS.t("Connection"), connText(m.connection, m.connectionFrom)], [FS.t("Direction"), m.direction + "  (" + FROM[m.directionFrom] + ")"],
          ["ptime", m.ptime], ["maxptime", m.maxptime], ["rtcp", m.rtcp], ["rtcp-mux", m.rtcpMux ? FS.t("yes") : ""]];
        m.bandwidth.forEach(function (b) { mr.push([FS.t("Bandwidth"), bw(b)]); });
        if (!m.rtp) mr.push([FS.t("Formats"), m.fmts.join(" ")]);
        out.appendChild(kv(mr));
        if (m.payloads.length) {
          out.appendChild(table(["PT", FS.t("Codec"), FS.t("Clock rate"), FS.t("Channels"), "fmtp", FS.t("Defined by")], m.payloads.map(function (p) {
            return [String(p.pt), p.name || FS.t("unknown"), p.clock ? String(p.clock) : "", p.channels ? String(p.channels) : "", p.fmtp, p.from === "rtpmap" ? "rtpmap" : (p.from === "static" ? "RFC 3551" : "")];
          }), 2));
        }
        m.dtmf.forEach(function (d) {
          out.appendChild(kv([["telephone-event (RFC 4733)", "PT " + d.pt + ", " + d.clock + " Hz"], [FS.t("Events"), d.events + (d.explicit ? "" : "  (" + FS.t("default") + ")") + (d.label ? "  = " + d.label : "")]]));
        });
        if (m.ice.ufrag || m.ice.pwd || m.ice.candidates.length) {
          out.appendChild(kv([["ice-ufrag", m.ice.ufrag], ["ice-pwd", m.ice.pwd ? FS.t("present") + " (" + m.ice.pwd.length + " " + FS.t("characters") + ")" : ""], ["ice-options", m.ice.options], ["end-of-candidates", m.ice.end ? FS.t("yes") : ""]]));
        }
        if (m.ice.candidates.length) {
          out.appendChild(table([FS.t("Type"), FS.t("Address"), FS.t("Port"), FS.t("Transport"), FS.t("Component"), FS.t("Priority"), FS.t("Related")], m.ice.candidates.map(function (c) {
            return [c.type, c.ip, String(c.port), c.transport, String(c.component), String(c.priority), c.raddr ? c.raddr + (c.rport ? ":" + c.rport : "") : ""];
          }), 3));
        }
        if (m.dtls) out.appendChild(kv([[FS.t("DTLS fingerprint"), m.dtls.hash + " " + m.dtls.fingerprint], ["setup", m.dtls.setup]]));
        if (m.crypto.length) {
          out.appendChild(table(["crypto", FS.t("Suite"), FS.t("Key"), FS.t("Other")], m.crypto.map(function (c) {
            return [c.tag, c.suite, c.keys.map(function (k) { return k.method + ":" + mask(k.key) + (k.rest ? "|" + k.rest : ""); }).join(";"), c.extra];
          }), 3));
        }
        if (m.other.length) out.appendChild(table([FS.t("Other attributes"), FS.t("Value")], m.other.map(function (a) { return [a.name, a.value === null ? "" : a.value]; }), 1));
      });
    }
    function bw(b) {
      var unit = { AS: "kbit/s", CT: "kbit/s", TIAS: "bit/s", RS: "bit/s", RR: "bit/s" }[b.type];
      return b.type + ":" + b.value + (unit ? " " + unit : "");
    }

    input.addEventListener("input", render);
    reveal.addEventListener("change", render);
    lab.querySelector("[data-example]").addEventListener("click", function () { input.value = input.defaultValue; render(); input.focus(); });
    lab.querySelector("[data-example-webrtc]").addEventListener("click", function () { input.value = lab.querySelector("[data-webrtc]").content.textContent; render(); input.focus(); });
    lab.querySelector("[data-clear]").addEventListener("click", function () { input.value = ""; render(); input.focus(); });
    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
