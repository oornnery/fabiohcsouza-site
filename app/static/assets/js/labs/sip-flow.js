/* SIP call flow: reads a pasted trace (sngrep, ngrep, Asterisk "sip set debug", plain messages), draws the ladder diagram
   as SVG and lists what it finds (final response, post-dial delay, missing ACK, retransmissions). Also reads pcap and pcapng
   capture files. Runs in the browser only. */
(function (root) {
  "use strict";
  var FS = root.FS || { t: function (s) { return s; }, on: function () {} };
  var MAX_MESSAGES = 1500;
  var COMPACT = { v: "via", f: "from", t: "to", i: "call-id", m: "contact", c: "content-type", l: "content-length", k: "supported" };
  var STATIC_CODECS = { 0: "PCMU", 3: "GSM", 4: "G723", 8: "PCMA", 9: "G722", 13: "CN", 18: "G729" };

  /* ---------- parsing ---------- */

  function parseTime(s) {
    var m = /(?:(\d{4})[-\/](\d\d)[-\/](\d\d)[ T])?(\d\d):(\d\d):(\d\d)(?:[.,](\d+))?/.exec(s || "");
    if (!m) return null;
    var ms = ((+m[4] * 60 + +m[5]) * 60 + +m[6]) * 1000 + (m[7] ? +("0." + m[7]) * 1000 : 0);
    return m[1] ? Date.UTC(+m[1], +m[2] - 1, +m[3]) + ms : ms;
  }

  function endpoint(s) {
    s = String(s || "").replace(/^(?:UDP|TCP|TLS|WSS?|SCTP):/i, "").replace(/[,;]+$/, "");
    return s || null;
  }

  var TIME = "(?:\\d{4}[-/]\\d\\d[-/]\\d\\d[ T])?\\d\\d:\\d\\d:\\d\\d(?:[.,]\\d+)?";
  var LEAD = new RegExp("^(?:\\[?(" + TIME + ")\\]?\\s+)?");
  var ARROW = new RegExp("^\\s*(?:[UTW]\\s+)?(?:\\[?(" + TIME + ")\\]?\\s+)?(\\S+?)\\s*(?:->|=>)\\s*(\\S+)");
  var TIME_ONLY = new RegExp("^\\s*\\[?(" + TIME + ")\\]?\\s*$");
  var REQUEST = /^([A-Z][A-Z0-9_-]*)\s+(\S+)\s+SIP\/2\.0\s*$/;
  var RESPONSE = /^SIP\/2\.0\s+(\d{3})(?:\s+(.*?))?\s*$/;
  var NOISE = /^\s*(?:<-+>|-+\s*\(\d+ headers? \d+ lines?\)\s*-+)\s*$/;

  function wrapper(line) {
    var m = /^\s*<-+\s*(.*?)\s*-+>\s*$/.exec(line), f;
    if (m) {
      if ((f = /^(?:SIP read from|Received SIP (?:request|response)\b.*?\bfrom)\s+(\S+)$/i.exec(m[1]))) return { src: endpoint(f[1]), dst: "local" };
      if ((f = /^(?:Reliably )?(?:Transmitting|Sending)\b.*?\bto\s+(\S+)$/i.exec(m[1]))) return { src: "local", dst: endpoint(f[1]) };
      return {};
    }
    if (NOISE.test(line)) return {};
    if ((m = ARROW.exec(line)) && /[\d.\]:]/.test(m[2]) && m[2].indexOf("SIP/") < 0) {
      return { time: m[1] ? parseTime(m[1]) : null, src: endpoint(m[2]), dst: endpoint(m[3]) };
    }
    if ((m = TIME_ONLY.exec(line))) return { time: parseTime(m[1]) };
    return null;
  }

  function startLine(line) {
    var lead = LEAD.exec(line), rest = line.slice(lead[0].length).trim(), m;
    var time = lead[1] ? parseTime(lead[1]) : null;
    if ((m = REQUEST.exec(rest))) return { kind: "request", method: m[1], uri: m[2], time: time };
    if ((m = RESPONSE.exec(rest))) return { kind: "response", code: +m[1], reason: m[2] || "", time: time };
    return null;
  }

  function hostPort(uri) {
    var m = /^<?(sips?):(?:[^@;>]*@)?(\[[^\]]+\]|[^:;>\s?]+)(?::(\d+))?/i.exec(uri || "");
    if (!m) return null;
    return m[2] + ":" + (m[3] || (m[1].toLowerCase() === "sips" ? "5061" : "5060"));
  }

  function withPort(sentBy) {
    if (!sentBy) return null;
    return /^\[.*\]$/.test(sentBy) || sentBy.indexOf(":") < 0 ? sentBy + ":5060" : sentBy;
  }

  function nameAddr(value) {
    var v = value || "", uri = /<([^>]*)>/.exec(v), tag = /;\s*tag=([^;>\s]+)/i.exec(v);
    return { raw: v, uri: uri ? uri[1] : v.split(";")[0].trim(), tag: tag ? tag[1] : "" };
  }

  function parseVia(value) {
    var first = String(value || "").split(",")[0], m = /^\s*SIP\/2\.0\/(\S+)\s+([^;\s]+)/i.exec(first);
    if (!m) return null;
    var branch = /;\s*branch=([^;\s]+)/i.exec(first), recv = /;\s*received=([^;\s]+)/i.exec(first), rport = /;\s*rport=(\d+)/i.exec(first);
    return {
      transport: m[1].toUpperCase(), sentBy: withPort(m[2]), branch: branch ? branch[1] : "",
      received: recv ? recv[1] + ":" + (rport ? rport[1] : m[2].split(":")[1] || "5060") : "",
    };
  }

  function parseSdp(lines) {
    var sdp = { addr: "", port: 0, direction: "sendrecv", codecs: [], hold: false }, names = {}, payloads = [], m;
    lines.forEach(function (l) {
      if ((m = /^c=IN IP[46] (\S+)/.exec(l)) && !sdp.addr) sdp.addr = m[1];
      else if ((m = /^m=audio (\d+) \S+ ?(.*)$/.exec(l)) && !payloads.length) { sdp.port = +m[1]; payloads = m[2].split(/\s+/).filter(Boolean); }
      else if ((m = /^a=rtpmap:(\d+) ([^\/\s]+)/.exec(l))) names[m[1]] = m[2];
      else if ((m = /^a=(sendrecv|sendonly|recvonly|inactive)\s*$/.exec(l))) sdp.direction = m[1];
    });
    sdp.codecs = payloads.map(function (p) { return names[p] || STATIC_CODECS[p] || "PT" + p; });
    sdp.hold = sdp.direction === "sendonly" || sdp.direction === "inactive" || /^0\.0\.0\.0$/.test(sdp.addr);
    return sdp;
  }

  function header(msg, name) {
    var v = msg.headers.filter(function (h) { return h[0] === name; });
    return v.length ? v[0][1] : "";
  }

  function label(m) {
    var out = m.kind === "request" ? m.method : m.code + (m.reason ? " " + m.reason : "");
    if (m.sdp) {
      var dir = m.sdp.direction !== "sendrecv" ? "; " + m.sdp.direction : "";
      out += " (SDP: " + (m.sdp.codecs.slice(0, 3).join(", ") || "-") + dir + ")";
    }
    return out;
  }

  function buildMessage(start, hdrLines, bodyLines, rawLines) {
    var m = { kind: start.kind, method: start.method || "", uri: start.uri || "", code: start.code || 0, reason: start.reason || "", headers: [] };
    hdrLines.forEach(function (l) {
      var i = l.indexOf(":"), name = l.slice(0, i).trim().toLowerCase();
      m.headers.push([COMPACT[name] || name, l.slice(i + 1).trim()]);
    });
    var cseq = /^(\d+)\s+(\S+)/.exec(header(m, "cseq"));
    m.callId = header(m, "call-id");
    m.cseq = cseq ? { num: +cseq[1], method: cseq[2].toUpperCase() } : { num: 0, method: m.method };
    m.from = nameAddr(header(m, "from"));
    m.to = nameAddr(header(m, "to"));
    m.via = parseVia(header(m, "via"));
    m.contact = header(m, "contact");
    m.contentType = header(m, "content-type").toLowerCase();
    m.hasAuth = !!(header(m, "authorization") || header(m, "proxy-authorization"));
    m.body = bodyLines.join("\n");
    m.sdp = /sdp/.test(m.contentType) || /^v=0/.test(m.body) ? parseSdp(bodyLines) : null;
    m.raw = rawLines.join("\n").replace(/\s+$/, "");
    m.label = label(m);
    m.retrans = 0;
    m.retransOf = null;
    return m;
  }

  /* where a message came from and went to when the wrapper line does not say */
  function infer(m, call) {
    var sent, via = m.via;
    if (m.kind === "request") {
      var route = /<([^>]+)>/.exec(header(m, "route"));
      m.src = m.src || (via && via.sentBy) || "?";
      m.dst = m.dst || hostPort(route ? route[1] : m.uri) || "?";
    } else {
      m.dst = m.dst || (via && (via.received || via.sentBy)) || "?";
      if (!m.src) {
        sent = call.filter(function (o) { return o.kind === "request" && o.cseq.num === m.cseq.num && o.cseq.method === m.cseq.method && o.dst; })[0];
        m.src = (sent && sent.dst) || hostPort(m.contact) || "?";
      }
    }
  }

  function retransKey(m) {
    if (m.kind === "request") return m.via && m.via.branch ? ["q", m.callId, m.method, m.cseq.num, m.via.branch, m.src].join("|") : "";
    return ["r", m.callId, m.code, m.cseq.num, m.cseq.method, m.to.tag, m.src].join("|");
  }

  function parseTrace(text) {
    var out = { messages: [], calls: [], warnings: [] };
    try {
      var lines = String(text || "").split(/\r\n|\r|\n/), n = lines.length, pending = {}, i = 0, lastTime = null, byCall = {};
      while (i < n && out.messages.length < MAX_MESSAGES) {
        var w = wrapper(lines[i]), start;
        if (w) { for (var k in w) if (w[k] != null) pending[k] = w[k]; i++; continue; }
        start = startLine(lines[i]);
        if (!start) { i++; continue; }
        var j = i + 1, hdr = [], body = [];
        for (; j < n; j++) {
          var l = lines[j];
          if (!l.trim()) break;
          if (/^\s/.test(l) && hdr.length) hdr[hdr.length - 1] += " " + l.trim();
          else if (/^[A-Za-z][\w.!%*+`'~-]*\s*:/.test(l)) hdr.push(l);
          else break;
        }
        var msg = buildMessage(start, hdr, [], []);
        var hasBody = j < n && !lines[j].trim() && (header(msg, "content-length") !== "0") && (msg.contentType || +header(msg, "content-length") > 0);
        var end = j;
        if (hasBody) {
          for (end = j + 1; end < n && lines[end].trim() && !wrapper(lines[end]) && !startLine(lines[end]); end++) body.push(lines[end]);
        }
        msg = buildMessage(start, hdr, body, []);
        msg.raw = [lines[i].replace(LEAD, "").trim()].concat(lines.slice(i + 1, end)).join("\n").replace(/\s+$/, "");
        msg.time = start.time != null ? start.time : pending.time != null ? pending.time : null;
        if (msg.time != null && lastTime != null && msg.time < lastTime && msg.time < 86400000 && lastTime - msg.time > 43200000) msg.time += 86400000;
        if (msg.time != null) lastTime = msg.time;
        msg.src = pending.src || null;
        msg.dst = pending.dst || null;
        msg.wrapped = !!(msg.src || msg.dst);
        msg.transport = (msg.via && msg.via.transport) || "";
        pending = {};
        msg.index = out.messages.length;
        out.messages.push(msg);
        i = Math.max(end, i + 1);
      }
      if (i < n && out.messages.length >= MAX_MESSAGES) out.warnings.push("truncated");
      out.messages.forEach(function (m) {
        var key = m.callId || "(no Call-ID)";
        (byCall[key] = byCall[key] || { callId: key, messages: [] }).messages.push(m);
      });
      Object.keys(byCall).forEach(function (id) { out.calls.push(finishCall(byCall[id])); });
    } catch (e) {
      out.warnings.push("error");
    }
    return out;
  }

  function finishCall(call) {
    var seen = {}, eps = [];
    call.messages.forEach(function (m) {
      m.inferred = !(m.src && m.dst);
      infer(m, call.messages);
    });
    call.messages.forEach(function (m, idx) {
      m.callIndex = idx;
      [m.src, m.dst].forEach(function (e) { if (eps.indexOf(e) < 0) eps.push(e); });
      var key = retransKey(m);
      if (!key) return;
      if (seen[key]) { seen[key].count++; m.retransOf = seen[key].first; m.retrans = seen[key].count; } else seen[key] = { first: idx, count: 0 };
    });
    call.endpoints = eps;
    call.inferred = call.messages.some(function (m) { return m.inferred; });
    call.hasTime = call.messages.every(function (m) { return m.time != null; });
    call.analysis = analyze(call);
    return call;
  }

  /* ---------- capture files (pcap, pcapng) ---------- */

  var MAX_FILE = 50 * 1024 * 1024;
  var SIP_START = /^(?:SIP\/2\.0 \d{3}|[A-Z][A-Z0-9_-]* \S+ SIP\/2\.0\r?\n)/;

  function ip6(b, off) {
    var g = [], i, best = -1, len = 1, j;
    for (i = 0; i < 8; i++) g.push((b[off + 2 * i] << 8 | b[off + 2 * i + 1]).toString(16));
    for (i = 0; i < 8; i = j + 1) { /* longest run of zero groups becomes "::" (RFC 5952) */
      for (j = i; j < 8 && g[j] === "0"; j++);
      if (j - i > len) { best = i; len = j - i; }
    }
    return best < 0 ? g.join(":") : g.slice(0, best).join(":") + "::" + g.slice(best + len).join(":");
  }

  /* one captured frame -> {src, dst, payload} when it carries the start of a SIP message, else null */
  function sipPacket(b, link) {
    var off, type = 0, proto, end = b.length, v, src, dst, total, data, sport, dport;
    function u16(o) { return b[o] << 8 | b[o + 1]; }
    if (link === 1) { off = 14; type = u16(12); }
    else if (link === 113) { off = 16; type = u16(14); }
    else if (link === 276) { off = 20; type = u16(0); }
    else if (link === 101 || link === 12 || link === 228 || link === 229) off = 0;
    else return null;
    while (type === 0x8100 || type === 0x88a8) { type = u16(off + 2); off += 4; }
    if (type && type !== 0x0800 && type !== 0x86dd) return null;
    v = b[off] >> 4;
    if (v === 4 && off + 20 <= end) {
      if (u16(off + 6) & 0x3fff) return null; /* IP fragment */
      proto = b[off + 9];
      src = [b[off + 12], b[off + 13], b[off + 14], b[off + 15]].join(".");
      dst = [b[off + 16], b[off + 17], b[off + 18], b[off + 19]].join(".");
      total = u16(off + 2); /* 0 with segmentation offload: keep what was captured */
      if (total) end = Math.min(end, off + total);
      off += (b[off] & 15) * 4;
    } else if (v === 6 && off + 40 <= end) {
      proto = b[off + 6];
      src = "[" + ip6(b, off + 8) + "]";
      dst = "[" + ip6(b, off + 24) + "]";
      total = u16(off + 4);
      off += 40;
      if (total) end = Math.min(end, off + total);
      while ((proto === 0 || proto === 43 || proto === 60) && off + 8 <= end) { proto = b[off]; off += (b[off + 1] + 1) * 8; }
    } else return null;
    if (proto === 17 && off + 8 <= end) {
      if (u16(off + 4) >= 8) end = Math.min(end, off + u16(off + 4));
      data = off + 8;
    } else if (proto === 6 && off + 20 <= end) {
      /* shortcut: no TCP reassembly, a SIP message split across segments is skipped; upgrade if captures over TCP/TLS matter */
      data = off + (b[off + 12] >> 4) * 4;
    } else return null;
    if (data >= end) return null;
    sport = u16(off); dport = u16(off + 2);
    if (!SIP_START.test(String.fromCharCode.apply(null, b.subarray(data, Math.min(end, data + 2048))))) return null;
    return { src: src + ":" + sport, dst: dst + ":" + dport, payload: b.subarray(data, end) };
  }

  /* "2026/12/21 10:00:01.123456" in UTC; "" when the number is not a date */
  function stamp(secs, micro) {
    if (!(secs >= 0 && secs < 253402300800)) return "";
    return new Date(secs * 1000).toISOString().slice(0, 19).replace(/-/g, "/").replace("T", " ") + "." + ("00000" + Math.min(999999, Math.round(micro))).slice(-6);
  }

  /* calls add(frame, linktype, time) for each packet; returns false when the file is cut off or damaged */
  function eachPcap(b, view, le, nano, add) {
    var off = 24, len, link;
    if (b.length < 24) return false;
    link = view.getUint32(20, le) & 0xffff;
    while (off < b.length) {
      if (off + 16 > b.length) return false;
      len = view.getUint32(off + 8, le);
      if (off + 16 + len > b.length) return false;
      if (!add(b.subarray(off + 16, off + 16 + len), link, stamp(view.getUint32(off, le), view.getUint32(off + 4, le) / (nano ? 1000 : 1)))) return true;
      off += 16 + len;
    }
    return true;
  }

  function eachPcapng(b, view, add) {
    var off = 0, le = true, ifaces = [], type, len, o, code, size, iface, cap, units, secs, res;
    while (off < b.length) {
      if (off + 12 > b.length) return false;
      type = view.getUint32(off, le);
      if (type === 0x0a0d0d0a) { /* section header: sets the byte order, interfaces start again */
        le = view.getUint32(off + 8, true) === 0x1a2b3c4d;
        if (!le && view.getUint32(off + 8, false) !== 0x1a2b3c4d) return false;
        ifaces = [];
      }
      len = view.getUint32(off + 4, le);
      if (len < 12 || len % 4 || off + len > b.length) return false;
      if (type === 1 && len >= 20) {
        iface = { link: view.getUint16(off + 8, le), snap: view.getUint32(off + 12, le), perSec: 1e6 };
        for (o = off + 16; o + 4 <= off + len - 4; o += 4 + size + (4 - size % 4) % 4) {
          code = view.getUint16(o, le); size = view.getUint16(o + 2, le);
          if (!code) break;
          if (code === 9 && size === 1) { res = b[o + 4]; iface.perSec = Math.pow(res & 128 ? 2 : 10, res & 127); }
        }
        ifaces.push(iface);
      } else if (type === 6 && len >= 32) {
        iface = ifaces[view.getUint32(off + 8, le)];
        cap = view.getUint32(off + 20, le);
        if (!iface || cap > len - 32) return false;
        units = view.getUint32(off + 12, le) * 4294967296 + view.getUint32(off + 16, le);
        secs = Math.floor(units / iface.perSec);
        if (!add(b.subarray(off + 28, off + 28 + cap), iface.link, stamp(secs, (units - secs * iface.perSec) * 1e6 / iface.perSec))) return true;
      } else if (type === 3 && len >= 16) { /* simple packet: first interface, no time */
        iface = ifaces[0];
        if (!iface) return false;
        cap = Math.min(view.getUint32(off + 8, le), iface.snap || Infinity, len - 16);
        if (!add(b.subarray(off + 12, off + 12 + cap), iface.link, "")) return true;
      }
      off += len;
    }
    return true;
  }

  /* ArrayBuffer or Uint8Array -> {text: sngrep-style trace for parseTrace, error: "" or why it is missing or partial} */
  function readCapture(data) {
    var out = { text: "", error: "" }, found = [], whole;
    try {
      var b = data instanceof Uint8Array ? data : new Uint8Array(data);
      if (b.length > MAX_FILE) { out.error = FS.t("The capture file is larger than 50 MB. Filter it first, for example with tcpdump or Wireshark."); return out; }
      var view = new DataView(b.buffer, b.byteOffset, b.byteLength), utf8 = new TextDecoder();
      var magic = b.length >= 4 ? view.getUint32(0, false) : 0;
      var add = function (frame, link, time) {
        var p = sipPacket(frame, link);
        if (p) found.push((time ? time + " " : "") + p.src + " -> " + p.dst + "\n" + utf8.decode(p.payload).replace(/\r\n/g, "\n").replace(/\s+$/, "") + "\n");
        return found.length <= MAX_MESSAGES; /* one over, so that parseTrace says it was cut */
      };
      if (magic === 0x0a0d0d0a) whole = eachPcapng(b, view, add);
      else if (magic === 0xa1b2c3d4 || magic === 0xa1b23c4d) whole = eachPcap(b, view, false, magic === 0xa1b23c4d, add);
      else if (magic === 0xd4c3b2a1 || magic === 0x4d3cb2a1) whole = eachPcap(b, view, true, magic === 0x4d3cb2a1, add);
      else { out.error = FS.t("This is not a pcap or pcapng capture file."); return out; }
      out.text = found.join("\n");
      if (!whole) out.error = FS.t("The capture file is cut off or damaged: only what could be read is shown.");
      else if (!found.length) out.error = FS.t("No SIP messages found in the capture. SIP over TLS is encrypted and cannot be read.");
    } catch (e) {
      out.error = FS.t("Could not read the capture file.");
    }
    return out;
  }

  /* ---------- analysis ---------- */

  function analyze(call) {
    var ms = call.messages, a = { invite: null, request: null, retrans: {}, retransTotal: 0, reinvites: [], challenge: null, ended: null };
    ms.forEach(function (m) {
      if (m.retransOf != null) { var k = m.label.replace(/ \(SDP.*$/, ""); a.retrans[k] = (a.retrans[k] || 0) + 1; a.retransTotal++; }
    });
    var first = ms.filter(function (m) { return m.kind === "request"; })[0];
    var initial = ms.filter(function (m) { return m.kind === "request" && m.method === "INVITE" && !m.to.tag && m.retransOf == null; });
    if (!first) return a;
    var req = initial.length ? initial[0] : first;
    var resp = ms.filter(function (m) { return m.kind === "response" && m.cseq.method === req.method; });
    var finals = resp.filter(function (m) { return m.code >= 200; });
    a.request = { method: req.method, final: finals.length ? finals[finals.length - 1] : null };
    if (!initial.length) return a;

    var nums = initial.map(function (m) { return m.cseq.num; });
    var inv = ms.filter(function (m) { return m.kind === "response" && m.cseq.method === "INVITE" && nums.indexOf(m.cseq.num) >= 0; });
    var challenged = inv.filter(function (m) { return (m.code === 401 || m.code === 407) && ms.some(function (r) { return r.kind === "request" && r.method === "INVITE" && r.hasAuth && r.index > m.index; }); });
    if (challenged.length) a.challenge = challenged[0].code;
    var final = inv.filter(function (m) { return m.code >= 200 && challenged.indexOf(m) < 0; }).pop() || null;
    var first18x = inv.filter(function (m) { return m.code > 100 && m.code < 200; })[0] || null;
    var ok = inv.filter(function (m) { return m.code >= 200 && m.code < 300; })[0] || null;
    var t0 = initial[0].time;
    var ack = ok ? ms.filter(function (m) { return m.kind === "request" && m.method === "ACK" && m.cseq.num === ok.cseq.num && m.index > ok.index; })[0] || null : null;
    var cancel = ms.filter(function (m) { return m.kind === "request" && m.method === "CANCEL"; })[0] || null;
    var bye = ms.filter(function (m) { return m.kind === "request" && m.method === "BYE"; })[0] || null;
    var role = function (who) { return who === initial[0].src ? "caller" : ok && who === ok.src ? "callee" : ""; };
    a.invite = {
      src: initial[0].src, dst: initial[0].dst, final: final, ok: ok,
      ringMs: first18x && t0 != null && first18x.time != null ? first18x.time - t0 : null, ring: first18x,
      answerMs: ok && t0 != null && ok.time != null ? ok.time - t0 : null,
      ack: ok ? !!ack : null, okRetrans: ok ? ms.filter(function (m) { return m.kind === "response" && m.code === ok.code && m.cseq.num === ok.cseq.num && m.retransOf != null; }).length : 0,
      challenged: challenged.length ? challenged[0] : null,
      challengeAnswered: challenged.length > 0,
      unanswered: inv.filter(function (m) { return (m.code === 401 || m.code === 407) && challenged.indexOf(m) < 0 && m === inv[inv.length - 1]; })[0] || null,
    };
    if (cancel) a.ended = { method: "CANCEL", by: cancel.src, role: role(cancel.src), msg: cancel };
    if (bye) a.ended = { method: "BYE", by: bye.src, role: role(bye.src), msg: bye, talkMs: ok && ok.time != null && bye.time != null ? bye.time - ok.time : null };
    var held = false;
    ms.filter(function (m) { return m.kind === "request" && m.method === "INVITE" && m.to.tag && m.retransOf == null; }).forEach(function (m) {
      var kind = !m.sdp ? "no-sdp" : m.sdp.hold ? "hold" : held ? "resume" : "update";
      held = kind === "hold" ? true : kind === "no-sdp" ? held : false;
      var answer = ms.filter(function (r) { return r.kind === "response" && r.cseq.method === "INVITE" && r.cseq.num === m.cseq.num && r.code >= 200; })[0] || null;
      a.reinvites.push({ msg: m, kind: kind, by: m.src, direction: m.sdp ? m.sdp.direction : "", answer: answer });
    });
    return a;
  }

  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, function (all, k) { return vars && vars[k] != null ? vars[k] : all; });
  }

  function dur(ms) {
    return ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(3).replace(/\.?0+$/, "") + " s";
  }

  function findings(call, name) {
    var a = call.analysis, inv = a.invite, out = [], nm = name || function (e) { return e; };
    function add(level, text, vars) { out.push({ level: level, text: fill(text, vars) }); }
    if (!a.request) { add("note", FS.t("No SIP request in this dialog: only responses were captured.")); return out; }
    if (!inv) {
      add("note", a.request.final
        ? FS.t("This dialog is a {method} transaction. Final response: {code} {reason}.")
        : FS.t("This dialog is a {method} transaction with no final response in the trace."),
      { method: a.request.method, code: a.request.final ? a.request.final.code : "", reason: a.request.final ? a.request.final.reason : "" });
    } else {
      if (inv.final) {
        add(inv.final.code < 300 ? "ok" : "warn", FS.t("Final response to the INVITE: {code} {reason}."), { code: inv.final.code, reason: inv.final.reason });
      } else if (inv.unanswered) {
        add("warn", FS.t("The INVITE was challenged with {code} and the trace has no new INVITE with credentials."), { code: inv.unanswered.code });
      } else {
        add("warn", FS.t("The INVITE has no final response in the trace."));
      }
      if (inv.challengeAnswered) add("note", FS.t("The INVITE was challenged with {code} and sent again with credentials. That is the normal digest authentication, not a failure."), { code: inv.challenged.code });
      if (inv.ringMs != null) add("note", FS.t("Post-dial delay: {time} from the first INVITE to the first {code} ({reason})."), { time: dur(inv.ringMs), code: inv.ring.code, reason: inv.ring.reason });
      else if (inv.ring) add("note", FS.t("A {code} {reason} came before the answer. The trace has no timestamps to measure the delay."), { code: inv.ring.code, reason: inv.ring.reason });
      else if (inv.ok) add("note", FS.t("No 180 or 183 before the answer: the caller heard no ringback from the network."));
      if (inv.answerMs != null) add("note", FS.t("Answered after {time}: from the first INVITE to the 200 OK."), { time: dur(inv.answerMs) });
      if (inv.ok) {
        if (inv.ack) add("ok", FS.t("The ACK followed the 200 OK."));
        else add("warn", FS.t("The 200 OK to the INVITE has no ACK in the trace. If the ACK never reaches the callee, the 200 OK is retransmitted for about 32 seconds and then the call is torn down (RFC 3261, section 13.3.1.4). Check where the ACK goes: Contact or Record-Route unreachable, NAT, or a firewall."));
        if (inv.okRetrans) add("warn", FS.t("The 200 OK was retransmitted {n} times: the other side was still waiting for the ACK."), { n: inv.okRetrans });
      }
    }
    if (a.ended) {
      var by = nm(a.ended.by), role = a.ended.role ? " (" + (a.ended.role === "caller" ? FS.t("the caller") : FS.t("the callee")) + ")" : "";
      add("note", a.ended.method === "BYE" ? FS.t("The call was ended with BYE sent by {who}{role}.") : FS.t("The call was cancelled with CANCEL sent by {who}{role} before it was answered."), { who: by, role: role });
      if (a.ended.talkMs != null) add("note", FS.t("Time between the 200 OK and the BYE: {time}."), { time: dur(a.ended.talkMs) });
    } else if (inv && inv.ok) {
      add("note", FS.t("The trace ends with the call still up: no BYE or CANCEL."));
    }
    a.reinvites.forEach(function (r) {
      var key = r.kind === "hold" ? FS.t("Re-INVITE from {who}: hold ({dir}).")
        : r.kind === "resume" ? FS.t("Re-INVITE from {who}: resume ({dir}).")
          : r.kind === "no-sdp" ? FS.t("Re-INVITE from {who} without SDP: the offer comes in the 200 OK.") : FS.t("Re-INVITE from {who}: media update ({dir}).");
      add("note", key + (r.answer ? " " + FS.t("Answer: {code}.") : ""), { who: nm(r.by), dir: r.direction || "-", code: r.answer ? r.answer.code : "" });
    });
    if (a.retransTotal) {
      var parts = Object.keys(a.retrans).map(function (k) { return k + " x" + a.retrans[k]; }).join(", ");
      add("warn", FS.t("Retransmissions: {list}. Messages repeated with the same branch or CSeq mean the first copy went unanswered or the answer did not arrive."), { list: parts });
    } else {
      add("ok", FS.t("No retransmissions."));
    }
    if (call.inferred) add("note", FS.t("Some directions are inferred from the Via and the request URI, because the trace does not say where each message was sent. Check them."));
    if (!call.hasTime) add("note", FS.t("Not every message has a timestamp, so some delays cannot be measured."));
    return out;
  }

  /* ---------- text summary ---------- */

  function clock(ms) {
    var d = new Date(ms), p = function (v, n) { return ("000" + v).slice(-n); };
    return p(d.getUTCHours(), 2) + ":" + p(d.getUTCMinutes(), 2) + ":" + p(d.getUTCSeconds(), 2) + "." + p(d.getUTCMilliseconds(), 3);
  }

  function rows(call, name) {
    var nm = name || function (e) { return e; }, prev = null;
    return call.messages.map(function (m, i) {
      var delta = m.time != null && prev != null ? "+" + dur(m.time - prev) : "";
      if (m.time != null) prev = m.time;
      return [String(i + 1), m.time != null ? clock(m.time) : "", delta, nm(m.src), nm(m.dst),
        m.label + (m.retransOf != null ? " (" + fill(FS.t("retransmission {n}"), { n: m.retrans }) + ")" : ""), m.cseq.num ? m.cseq.num + " " + m.cseq.method : ""];
    });
  }

  function summaryText(call, name) {
    var head = [FS.t("#"), FS.t("Time"), FS.t("Delta"), FS.t("From"), FS.t("To"), FS.t("Message"), FS.t("CSeq")], data = rows(call, name), keep = [0, 3, 4, 5, 6];
    if (call.hasTime) keep = [0, 1, 2, 3, 4, 5, 6];
    var table = [head].concat(data).map(function (r) { return keep.map(function (k) { return r[k]; }); });
    var widths = table[0].map(function (_, c) { return Math.max.apply(null, table.map(function (r) { return r[c].length; })); });
    return table.map(function (r) { return r.map(function (cell, c) { return c === r.length - 1 ? cell : cell + new Array(widths[c] - cell.length + 1).join(" "); }).join("  ").replace(/\s+$/, ""); }).join("\n");
  }

  /* ---------- examples ---------- */

  function sip(start, headers, sdp) {
    var body = sdp ? sdp.join("\r\n") + "\r\n" : "";
    return (start + "\r\n" + headers.concat(["Content-Length: " + body.length]).join("\r\n") + "\r\n\r\n" + body).replace(/\r\n/g, "\n").replace(/\n+$/, "");
  }

  function offer(addr, port, codecs) {
    var map = { 8: "PCMA/8000", 0: "PCMU/8000", 101: "telephone-event/8000" }, lines = [
      "v=0", "o=- 1766311200 1766311200 IN IP4 " + addr, "s=-", "c=IN IP4 " + addr, "t=0 0", "m=audio " + port + " RTP/AVP " + codecs.join(" ")];
    codecs.forEach(function (c) { lines.push("a=rtpmap:" + c + " " + map[c]); });
    if (codecs.indexOf(101) >= 0) lines.push("a=fmtp:101 0-16");
    lines.push("a=sendrecv");
    return lines;
  }

  function buildExamples() {
    var A = "192.0.2.10:5060", P = "198.51.100.1:5060", B = "203.0.113.20:5060", S = "198.51.100.7:5060";
    var out = {}, cid = "a84b4c76e66710@192.0.2.10";
    function line(time, from, to, text) { return "2026/12/21 " + time + " " + from + " -> " + to + "\n" + text + "\n"; }
    var viaA = "Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK776asdhds", viaP = "Via: SIP/2.0/UDP 198.51.100.1:5060;branch=z9hG4bK2d4790.1";
    var fromA = "From: Alice <sip:alice@example.com>;tag=1928301774", toB = "To: Bob <sip:bob@example.com>", toBt = toB + ";tag=a6c85cf";
    var fromB = "From: Bob <sip:bob@example.com>;tag=a6c85cf", toA = "To: Alice <sip:alice@example.com>;tag=1928301774"; /* in-dialog requests from Bob: From and To swap (RFC 3261 §12.2.1.1) */
    var common = ["Call-ID: " + cid, "Max-Forwards: 70"];
    out.proxy = [
      line("10:00:00.000000", A, P, sip("INVITE sip:bob@example.com SIP/2.0", [viaA, fromA, toB].concat(common, ["CSeq: 314159 INVITE", "Contact: <sip:alice@192.0.2.10:5060>", "Content-Type: application/sdp"]), offer("192.0.2.10", 49170, [8, 0, 101]))),
      line("10:00:00.002000", P, A, sip("SIP/2.0 100 Trying", [viaA, fromA, toB, "Call-ID: " + cid, "CSeq: 314159 INVITE"])),
      line("10:00:00.004000", P, B, sip("INVITE sip:bob@203.0.113.20:5060 SIP/2.0", [viaP, viaA, "Max-Forwards: 69", fromA, toB, "Call-ID: " + cid, "CSeq: 314159 INVITE", "Contact: <sip:alice@192.0.2.10:5060>", "Content-Type: application/sdp"], offer("192.0.2.10", 49170, [8, 0, 101]))),
      line("10:00:00.020000", B, P, sip("SIP/2.0 180 Ringing", [viaP, viaA, fromA, toBt, "Call-ID: " + cid, "CSeq: 314159 INVITE", "Contact: <sip:bob@203.0.113.20:5060>"])),
      line("10:00:00.021000", P, A, sip("SIP/2.0 180 Ringing", [viaA, fromA, toBt, "Call-ID: " + cid, "CSeq: 314159 INVITE", "Contact: <sip:bob@203.0.113.20:5060>"])),
      line("10:00:03.250000", B, P, sip("SIP/2.0 200 OK", [viaP, viaA, fromA, toBt, "Call-ID: " + cid, "CSeq: 314159 INVITE", "Contact: <sip:bob@203.0.113.20:5060>", "Content-Type: application/sdp"], offer("203.0.113.20", 3456, [8, 101]))),
      line("10:00:03.251000", P, A, sip("SIP/2.0 200 OK", [viaA, fromA, toBt, "Call-ID: " + cid, "CSeq: 314159 INVITE", "Contact: <sip:bob@203.0.113.20:5060>", "Content-Type: application/sdp"], offer("203.0.113.20", 3456, [8, 101]))),
      line("10:00:03.290000", A, B, sip("ACK sip:bob@203.0.113.20:5060 SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK74b76", "Max-Forwards: 70", fromA, toBt, "Call-ID: " + cid, "CSeq: 314159 ACK"])),
      line("10:00:33.500000", B, A, sip("BYE sip:alice@192.0.2.10:5060 SIP/2.0", ["Via: SIP/2.0/UDP 203.0.113.20:5060;branch=z9hG4bK4b43c2ff8.1", "Max-Forwards: 70", fromB, toA, "Call-ID: " + cid, "CSeq: 231 BYE"])),
      line("10:00:33.512000", A, B, sip("SIP/2.0 200 OK", ["Via: SIP/2.0/UDP 203.0.113.20:5060;branch=z9hG4bK4b43c2ff8.1", fromB, toA, "Call-ID: " + cid, "CSeq: 231 BYE"])),
    ].join("\n");

    var D = "c3f2a9e1-8d41@192.0.2.10", fromU = "From: <sip:1001@example.com>;tag=9fxced76sl", toU = "To: <sip:1002@example.com>", viaU = "Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK";
    out.auth = [
      line("10:15:00.000000", A, S, sip("INVITE sip:1002@example.com SIP/2.0", [viaU + "nashds1", "Max-Forwards: 70", fromU, toU, "Call-ID: " + D, "CSeq: 1 INVITE", "Contact: <sip:1001@192.0.2.10:5060>", "Content-Type: application/sdp"], offer("192.0.2.10", 8000, [8, 0, 101]))),
      line("10:15:00.012000", S, A, sip("SIP/2.0 407 Proxy Authentication Required", [viaU + "nashds1", fromU, toU + ";tag=as5a1b2c3d", "Call-ID: " + D, "CSeq: 1 INVITE", 'Proxy-Authenticate: Digest realm="example.com", nonce="4f8a1c2e9b", algorithm=MD5'])),
      line("10:15:00.013000", A, S, sip("ACK sip:1002@example.com SIP/2.0", [viaU + "nashds1", "Max-Forwards: 70", fromU, toU + ";tag=as5a1b2c3d", "Call-ID: " + D, "CSeq: 1 ACK"])),
      line("10:15:00.050000", A, S, sip("INVITE sip:1002@example.com SIP/2.0", [viaU + "nashds2", "Max-Forwards: 70", fromU, toU, "Call-ID: " + D, "CSeq: 2 INVITE", "Contact: <sip:1001@192.0.2.10:5060>", 'Proxy-Authorization: Digest username="1001", realm="example.com", nonce="4f8a1c2e9b", uri="sip:1002@example.com", response="6629fae49393a05397450978507c4ef1", algorithm=MD5', "Content-Type: application/sdp"], offer("192.0.2.10", 8000, [8, 0, 101]))),
      line("10:15:00.060000", S, A, sip("SIP/2.0 100 Trying", [viaU + "nashds2", fromU, toU, "Call-ID: " + D, "CSeq: 2 INVITE"])),
      line("10:15:01.480000", S, A, sip("SIP/2.0 183 Session Progress", [viaU + "nashds2", fromU, toU + ";tag=as7d8e9f0a", "Call-ID: " + D, "CSeq: 2 INVITE", "Contact: <sip:1002@198.51.100.7:5060>", "Content-Type: application/sdp"], offer("198.51.100.7", 14000, [8, 101]))),
      line("10:15:06.020000", S, A, sip("SIP/2.0 200 OK", [viaU + "nashds2", fromU, toU + ";tag=as7d8e9f0a", "Call-ID: " + D, "CSeq: 2 INVITE", "Contact: <sip:1002@198.51.100.7:5060>", "Content-Type: application/sdp"], offer("198.51.100.7", 14000, [8, 101]))),
      line("10:15:06.045000", A, S, sip("ACK sip:1002@198.51.100.7:5060 SIP/2.0", [viaU + "nashds3", "Max-Forwards: 70", fromU, toU + ";tag=as7d8e9f0a", "Call-ID: " + D, "CSeq: 2 ACK"])),
      line("10:15:41.300000", A, S, sip("BYE sip:1002@198.51.100.7:5060 SIP/2.0", [viaU + "nashds4", "Max-Forwards: 70", fromU, toU + ";tag=as7d8e9f0a", "Call-ID: " + D, "CSeq: 3 BYE"])),
      line("10:15:41.310000", S, A, sip("SIP/2.0 200 OK", [viaU + "nashds4", fromU, toU + ";tag=as7d8e9f0a", "Call-ID: " + D, "CSeq: 3 BYE"])),
    ].join("\n");

    var E = "5d41402abc4b2a76@192.0.2.10", fromC = "From: \"Caller\" <sip:1001@example.com>;tag=7c3f1e", toC = "To: <sip:1003@example.com>";
    function asterisk(dir, text) { return (dir === "in" ? "<--- SIP read from UDP:192.0.2.10:5060 --->" : "<--- Transmitting (no NAT) to 192.0.2.10:5060 --->") + "\n" + text + "\n<------------->\n"; }
    out.busy = [
      asterisk("in", sip("INVITE sip:1003@example.com SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKbusy1;rport", "Max-Forwards: 70", fromC, toC, "Call-ID: " + E, "CSeq: 102 INVITE", "Contact: <sip:1001@192.0.2.10:5060>", "Content-Type: application/sdp"], offer("192.0.2.10", 10000, [8, 0, 101]))),
      asterisk("out", sip("SIP/2.0 100 Trying", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKbusy1;received=192.0.2.10;rport=5060", fromC, toC, "Call-ID: " + E, "CSeq: 102 INVITE", "Server: Asterisk PBX"])),
      asterisk("out", sip("SIP/2.0 486 Busy Here", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKbusy1;received=192.0.2.10;rport=5060", fromC, toC + ";tag=as1c2d3e4f", "Call-ID: " + E, "CSeq: 102 INVITE", "Server: Asterisk PBX"])),
      asterisk("in", sip("ACK sip:1003@example.com SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKbusy1;rport", "Max-Forwards: 70", fromC, toC + ";tag=as1c2d3e4f", "Call-ID: " + E, "CSeq: 102 ACK"])),
    ].join("\n");

    var F = "retrans-0f1e2d3c@192.0.2.10", fromR = "From: <sip:1001@example.com>;tag=rt1", toR = "To: <sip:1004@example.com>", viaR = "Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKretr1";
    function ngrep(n, time, from, to, text) { return "U " + "2026/12/21 " + time + " " + from + " -> " + to + " #" + n + "\n" + text + "\n"; }
    var inviteR = sip("INVITE sip:1004@example.com SIP/2.0", [viaR, "Max-Forwards: 70", fromR, toR, "Call-ID: " + F, "CSeq: 1 INVITE", "Contact: <sip:1001@192.0.2.10:5060>", "Content-Type: application/sdp"], offer("192.0.2.10", 6000, [0, 8, 101]));
    out.timeout = [
      ngrep(1, "11:30:00.000000", A, S, inviteR),
      ngrep(2, "11:30:00.500000", A, S, inviteR),
      ngrep(3, "11:30:01.500000", A, S, inviteR),
      ngrep(4, "11:30:01.520000", S, A, sip("SIP/2.0 100 Trying", [viaR, fromR, toR, "Call-ID: " + F, "CSeq: 1 INVITE"])),
      ngrep(5, "11:30:33.540000", S, A, sip("SIP/2.0 408 Request Timeout", [viaR, fromR, toR + ";tag=rt-srv", "Call-ID: " + F, "CSeq: 1 INVITE"])),
      ngrep(6, "11:30:33.541000", A, S, sip("ACK sip:1004@example.com SIP/2.0", [viaR, "Max-Forwards: 70", fromR, toR + ";tag=rt-srv", "Call-ID: " + F, "CSeq: 1 ACK"])),
    ].join("\n");
    return out;
  }

  var api = { parseTrace: parseTrace, findings: findings, summaryText: summaryText, rows: rows, buildExamples: buildExamples, analyze: analyze, dur: dur, readCapture: readCapture };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  /* ---------- the page ---------- */

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sip-flow"]');
    if (!lab) return;
    var NS = "http://www.w3.org/2000/svg", examples = buildExamples();
    var q = function (sel) { return lab.querySelector(sel); };
    var input = q("[data-input]"), pick = q("[data-example]"), out = q("[data-out]"), error = q("[data-error]"), callPick = q("[data-call]"), callRow = q("[data-call-row]");
    var aliasBox = q("[data-aliases]"), wrap = q("[data-ladder]"), detail = q("[data-detail]"), raw = q("[data-raw]"), list = q("[data-findings]");
    var picker = q("[data-file]"), tbl = q("[data-table]"), copy = q("[data-copy]"), parsed = null, call = null, aliases = {}, selected = 0;

    function node(ns, tag, attrs, text) {
      var e = ns ? document.createElementNS(NS, tag) : document.createElement(tag);
      Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (text != null) e.textContent = text;
      return e;
    }
    function name(e) { return aliases[e] || (e === "local" ? FS.t("this host") : e); }
    function cls(m) {
      if (m.kind === "request") return "is-request";
      return m.code < 200 ? "is-1xx" : m.code < 300 ? "is-2xx" : m.code < 400 ? "is-3xx" : "is-error";
    }

    function drawLadder() {
      var eps = call.endpoints, colW = 260, pad = 120, top = 64, row = 52, w = pad * 2 + (eps.length - 1) * colW, h = top + call.messages.length * row + 16;
      var x = function (e) { return pad + eps.indexOf(e) * colW; };
      var svg = node(true, "svg", { "class": "lab-ladder-svg", width: w, height: h, viewBox: "0 0 " + w + " " + h, role: "group", "aria-label": FS.t("Call flow diagram") });
      eps.forEach(function (e) {
        svg.appendChild(node(true, "line", { "class": "lab-ladder-life", x1: x(e), y1: top - 12, x2: x(e), y2: h - 8 }));
        var t = node(true, "text", { "class": "lab-ladder-node", x: x(e), y: aliases[e] ? 20 : 30, "text-anchor": "middle" });
        t.appendChild(node(true, "tspan", { x: x(e) }, name(e)));
        if (aliases[e]) t.appendChild(node(true, "tspan", { x: x(e), dy: 16, "class": "lab-ladder-sub" }, e));
        svg.appendChild(t);
      });
      var group = node(true, "g", { role: "listbox", "aria-label": FS.t("Messages, use the arrow keys to move") });
      var prev = null;
      call.messages.forEach(function (m, i) {
        var y = top + i * row + 26, x1 = x(m.src), x2 = x(m.dst), self = x1 === x2, tip = self ? x1 + 36 : x2, dir = tip >= x1 ? 1 : -1;
        var g = node(true, "g", {
          "class": "lab-arrow " + cls(m) + (m.retransOf != null ? " is-retrans" : "") + (m.inferred ? " is-inferred" : ""), role: "option", tabindex: i === selected ? "0" : "-1",
          "aria-selected": i === selected ? "true" : "false", "data-i": i,
          "aria-label": fill(FS.t("{n}. {label}, from {from} to {to}"), { n: i + 1, label: m.label + (m.retransOf != null ? ", " + FS.t("retransmission") : ""), from: name(m.src), to: name(m.dst) }),
        });
        var left = Math.min(x1, tip) - (self ? 4 : 0);
        g.appendChild(node(true, "rect", { "class": "lab-arrow-hit", x: left, y: y - 24, width: Math.max(Math.abs(tip - x1), 150), height: row - 4, rx: 4 }));
        g.appendChild(node(true, "line", { "class": "lab-arrow-line", x1: x1, y1: y, x2: tip - dir * 8, y2: y }));
        g.appendChild(node(true, "polygon", { "class": "lab-arrow-head", points: tip + "," + y + " " + (tip - dir * 9) + "," + (y - 4.5) + " " + (tip - dir * 9) + "," + (y + 4.5) }));
        var mid = self ? x1 + 18 : (x1 + tip) / 2;
        g.appendChild(node(true, "text", { "class": "lab-arrow-label", x: mid, y: y - 8, "text-anchor": self ? "start" : "middle" }, (m.retransOf != null ? "\u21BB " : "") + m.label));
        var sub = (m.time != null ? clock(m.time) : "") + (m.time != null && prev != null ? "  +" + dur(m.time - prev) : "") + (m.retransOf != null ? "  " + fill(FS.t("retransmission {n}"), { n: m.retrans }) : "");
        if (m.time != null) prev = m.time;
        if (sub) g.appendChild(node(true, "text", { "class": "lab-arrow-time", x: mid, y: y + 16, "text-anchor": self ? "start" : "middle" }, sub.trim()));
        group.appendChild(g);
      });
      svg.appendChild(group);
      wrap.replaceChildren(svg);
    }

    function drawTable() {
      var data = rows(call, name), heads = [FS.t("#"), FS.t("Time"), FS.t("Delta"), FS.t("From"), FS.t("To"), FS.t("Message"), FS.t("CSeq")];
      var keep = call.hasTime ? [0, 1, 2, 3, 4, 5, 6] : [0, 3, 4, 5, 6], table = tbl;
      var thead = node(false, "tr"), body = [];
      keep.forEach(function (k) { thead.appendChild(node(false, "th", { scope: "col", "class": k === 0 || k === 1 || k === 2 ? "num" : "" }, heads[k])); });
      data.forEach(function (r) {
        var tr = node(false, "tr");
        keep.forEach(function (k) { tr.appendChild(node(false, "td", { "class": k <= 2 ? "num" : "mono" }, r[k])); });
        body.push(tr);
      });
      var h = node(false, "thead"), b = node(false, "tbody");
      h.appendChild(thead);
      body.forEach(function (tr) { b.appendChild(tr); });
      table.replaceChildren(h, b);
    }

    function drawFindings() {
      list.replaceChildren();
      findings(call, name).forEach(function (f) {
        var li = node(false, "li", { "class": f.level === "ok" ? "lab-ok" : f.level === "warn" ? "lab-warn" : "" });
        li.appendChild(node(false, "span", { "class": "lab-tag" }, f.level === "ok" ? FS.t("OK") : f.level === "warn" ? FS.t("Check") : FS.t("Note")));
        li.appendChild(document.createTextNode(" " + f.text));
        list.appendChild(li);
      });
    }

    function drawDetail() {
      var m = call.messages[selected], kv = [];
      function add(k, v) { if (v) kv.push([k, v]); }
      add(FS.t("Message"), m.label + (m.retransOf != null ? " (" + fill(FS.t("retransmission {n}"), { n: m.retrans }) + ")" : ""));
      add(FS.t("From"), name(m.src) + " \u2192 " + name(m.dst) + (m.inferred ? " (" + FS.t("inferred") + ")" : ""));
      add(FS.t("Time"), m.time != null ? clock(m.time) : "");
      add(FS.t("Call-ID"), m.callId);
      add(FS.t("CSeq"), m.cseq.num ? m.cseq.num + " " + m.cseq.method : "");
      add(FS.t("From header"), m.from.uri + (m.from.tag ? "  tag=" + m.from.tag : ""));
      add(FS.t("To header"), m.to.uri + (m.to.tag ? "  tag=" + m.to.tag : ""));
      add(FS.t("Top Via"), m.via ? m.via.sentBy + (m.via.branch ? "  branch=" + m.via.branch : "") + "  " + m.via.transport : "");
      add(FS.t("Contact"), m.contact);
      if (m.sdp) add(FS.t("SDP"), m.sdp.addr + ":" + m.sdp.port + "  " + m.sdp.direction + "  " + m.sdp.codecs.join(", "));
      detail.replaceChildren();
      kv.forEach(function (p) { detail.appendChild(node(false, "dt", null, p[0])); detail.appendChild(node(false, "dd", null, p[1])); });
      raw.textContent = m.raw;
    }

    function select(i, focus) {
      selected = i;
      Array.prototype.forEach.call(wrap.querySelectorAll(".lab-arrow"), function (g, k) {
        g.setAttribute("tabindex", k === i ? "0" : "-1");
        g.setAttribute("aria-selected", k === i ? "true" : "false");
        g.classList.toggle("is-selected", k === i);
        if (k === i && focus) g.focus();
      });
      drawDetail();
    }

    function drawAliases() {
      aliasBox.replaceChildren();
      call.endpoints.forEach(function (e, i) {
        var label = node(false, "label", { "class": "lab-field" }), inp = node(false, "input", { type: "text", maxlength: "40", autocomplete: "off", "data-ep": e, placeholder: e === "local" ? FS.t("this host") : e });
        label.appendChild(node(false, "span", null, fill(FS.t("Name for {endpoint}"), { endpoint: e === "local" ? FS.t("this host") : e })));
        inp.value = aliases[e] || "";
        label.appendChild(inp);
        aliasBox.appendChild(label);
      });
    }

    function drawCall() {
      drawAliases();
      drawLadder();
      drawTable();
      drawFindings();
      select(0, false);
    }

    function redraw() {
      drawLadder();
      drawTable();
      drawFindings();
      select(Math.min(selected, call.messages.length - 1), false);
    }

    function run() {
      error.textContent = "";
      parsed = parseTrace(input.value);
      if (!parsed.messages.length) {
        out.hidden = true;
        error.textContent = input.value.trim() ? FS.t("No SIP messages found. Paste messages that start with a request line (INVITE sip:...) or a status line (SIP/2.0 200 OK).") : "";
        return;
      }
      if (parsed.warnings.indexOf("truncated") >= 0) error.textContent = fill(FS.t("Only the first {n} messages are drawn."), { n: MAX_MESSAGES });
      callPick.replaceChildren();
      parsed.calls.forEach(function (c, i) {
        var a = c.analysis, what = a.invite ? "INVITE" + (a.invite.final ? " \u2192 " + a.invite.final.code : "") : a.request ? a.request.method : "";
        callPick.appendChild(node(false, "option", { value: i }, (c.callId.length > 28 ? c.callId.slice(0, 28) + "\u2026" : c.callId) + "  " + what + "  (" + c.messages.length + ")"));
      });
      callRow.hidden = parsed.calls.length < 2;
      call = parsed.calls[0];
      aliases = {};
      selected = 0;
      out.hidden = false;
      copy.hidden = !(navigator.clipboard && navigator.clipboard.writeText);
      drawCall();
    }

    function show(r) {
      pick.value = "";
      input.value = r.text;
      run();
      if (r.error) error.textContent = r.error;
    }
    picker.addEventListener("change", function () {
      var file = picker.files[0];
      if (!file) return;
      if (file.size > MAX_FILE) return show({ text: "", error: FS.t("The capture file is larger than 50 MB. Filter it first, for example with tcpdump or Wireshark.") });
      file.arrayBuffer().then(function (buf) {
        if (picker.files[0] === file) show(readCapture(buf));
      }, function () { show({ text: "", error: FS.t("Could not read the capture file.") }); });
    });
    q("[data-run]").addEventListener("click", run);
    q("[data-clear]").addEventListener("click", function () { input.value = ""; pick.value = ""; picker.value = ""; out.hidden = true; error.textContent = ""; input.focus(); });
    pick.addEventListener("change", function () { if (examples[pick.value]) { input.value = examples[pick.value]; run(); } });
    callPick.addEventListener("change", function () { call = parsed.calls[+callPick.value]; aliases = {}; selected = 0; drawCall(); });
    aliasBox.addEventListener("input", function (ev) { aliases[ev.target.getAttribute("data-ep")] = ev.target.value.trim(); redraw(); });
    wrap.addEventListener("click", function (ev) { var g = ev.target.closest(".lab-arrow"); if (g) select(+g.getAttribute("data-i"), true); });
    wrap.addEventListener("focusin", function (ev) { var g = ev.target.closest && ev.target.closest(".lab-arrow"); if (g && +g.getAttribute("data-i") !== selected) select(+g.getAttribute("data-i"), false); });
    wrap.addEventListener("keydown", function (ev) {
      var g = ev.target.closest && ev.target.closest(".lab-arrow"), last = call.messages.length - 1, i = selected;
      if (!g) return;
      if (ev.key === "ArrowDown" || ev.key === "ArrowRight") i = Math.min(last, i + 1);
      else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") i = Math.max(0, i - 1);
      else if (ev.key === "Home") i = 0;
      else if (ev.key === "End") i = last;
      else return;
      ev.preventDefault();
      select(i, true);
    });
    copy.addEventListener("click", function () {
      navigator.clipboard.writeText(summaryText(call, name)).then(function () {
        copy.textContent = FS.t("Copied");
        setTimeout(function () { copy.textContent = FS.t("Copy as text"); }, 1500);
      }, function () { error.textContent = FS.t("Could not copy. Select the table and copy it by hand."); });
    });
  });
})(typeof self !== "undefined" ? self : this);
