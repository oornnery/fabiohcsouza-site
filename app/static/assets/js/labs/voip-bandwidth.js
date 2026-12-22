/* VoIP bandwidth: bytes per packet, packets per second and kbit/s of N simultaneous calls, per direction, from the codec,
   the packetization time and the headers of each layer. Runs in the browser; nothing leaves the page. */
(function (root) {
  "use strict";

  /* kbps: codec bitrate; frameMs/frameBytes: the unit the encoder produces (payload = whole frames); Opus has no fixed
     frame size, its payload is bitrate × ptime ÷ 8. Same rows as codec-calculator.js (a test compares them). */
  var CODECS = [
    { id: "g711u", name: "G.711 µ-law (PCMU)", kbps: 64, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60] },
    { id: "g711a", name: "G.711 A-law (PCMA)", kbps: 64, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60] },
    { id: "g722", name: "G.722", kbps: 64, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60] },
    { id: "g726", name: "G.726-32", kbps: 32, frameMs: 10, frameBytes: 40, ptimes: [10, 20, 30, 40, 60] },
    { id: "g729", name: "G.729", kbps: 8, frameMs: 10, frameBytes: 10, ptimes: [10, 20, 30, 40, 60] },
    { id: "gsm", name: "GSM-FR", kbps: 13.2, frameMs: 20, frameBytes: 33, ptimes: [20, 40, 60] },
    { id: "ilbc20", name: "iLBC 20 ms", kbps: 15.2, frameMs: 20, frameBytes: 38, ptimes: [20, 40, 60] },
    { id: "ilbc30", name: "iLBC 30 ms", kbps: 13.33, frameMs: 30, frameBytes: 50, ptimes: [30, 60] },
    { id: "opus", name: "Opus", kbps: 32, frameMs: 10, frameBytes: 0, ptimes: [10, 20, 30, 40, 60] },
  ];
  var L2 = { none: 0, eth: 18, vlan: 22 };
  var TUNNEL = { none: 0, gre: 4, wg: 40 };  /* GRE header 4 and WireGuard UDP 8 + header 16 + tag 16, plus the outer IP header */

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }
  function own(table, key) { return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : 0; }

  function finite(n, min, max) { return typeof n === "number" && isFinite(n) && n >= min && n <= max; }

  function find(id) {
    for (var i = 0; i < CODECS.length; i++) if (CODECS[i].id === id) return CODECS[i];
    return null;
  }

  function compute(input) {
    var i = input || {};
    var codec = find(i.codec);
    if (!codec) return { error: "codec" };
    var ptime = num(i.ptime);
    if (codec.ptimes.indexOf(ptime) < 0) return { error: "ptime" };
    var kbps = codec.id === "opus" ? num(i.opusKbps) : codec.kbps;
    if (!finite(kbps, 6, 510)) return { error: "opus" };
    var calls = num(i.calls);
    if (!finite(calls, 1, 100000) || Math.floor(calls) !== calls) return { error: "calls" };
    var activity = i.vad ? num(i.activity) : 100;
    if (!finite(activity, 1, 100)) return { error: "activity" };
    var mpls = num(i.mpls === undefined || i.mpls === "" ? 0 : i.mpls);
    if (!finite(mpls, 0, 8) || Math.floor(mpls) !== mpls) return { error: "mpls" };

    var ipHeader = Number(i.ip) === 6 ? 40 : 20;
    var tag = i.srtp === "80" ? 10 : i.srtp === "32" ? 4 : 0;
    var payload = codec.id === "opus" ? Math.round(kbps * ptime / 8) : (ptime / codec.frameMs) * codec.frameBytes;
    var rtp = payload + 12 + tag;
    var udp = rtp + 8;
    var ip = udp + ipHeader;
    var tunnelExtra = 0, tunnelEstimate = false;
    if (i.tunnel === "esp") {  /* AES-CBC + HMAC-SHA1-96, tunnel mode: outer IP, SPI+seq 8, IV 16, padding, pad length + next header 2, ICV 12 */
      var pad = (16 - ((ip + 2) % 16)) % 16;
      tunnelExtra = ipHeader + 8 + 16 + pad + 2 + 12;
      tunnelEstimate = true;
    } else if (own(TUNNEL, i.tunnel)) {
      tunnelExtra = TUNNEL[i.tunnel] + ipHeader;
    }
    var tunnel = ip + tunnelExtra;
    var l2Header = own(L2, i.l2) + (i.pppoe ? 8 : 0) + mpls * 4 + (i.preamble && own(L2, i.l2) ? 20 : 0);
    var frame = tunnel + l2Header;
    var pps = 1000 / ptime;
    var scale = (activity / 100) * (i.rtcp ? 1.05 : 1);
    var ipKbps = tunnel * 8 * pps / 1000 * scale;
    var l2Kbps = frame * 8 * pps / 1000 * scale;
    return {
      codec: codec.id, ptime: ptime, kbps: kbps, calls: calls, ipHeader: ipHeader, tag: tag, l2Header: l2Header,
      tunnelExtra: tunnelExtra, tunnelEstimate: tunnelEstimate, activity: activity, rtcp: !!i.rtcp,
      payload: payload, rtp: rtp, udp: udp, ip: ip, tunnel: tunnel, frame: frame, pps: pps, scale: scale,
      ipKbps: ipKbps, l2Kbps: l2Kbps, totalIpKbps: ipKbps * calls, totalL2Kbps: l2Kbps * calls,
    };
  }

  var api = { compute: compute, codecs: CODECS };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="voip-bandwidth"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      calls: FS.t("The number of calls must be a whole number from 1 to 100000."),
      opus: FS.t("The Opus bitrate must be between 6 and 510 kbit/s."),
      activity: FS.t("The activity factor must be between 1 and 100 %."),
      mpls: FS.t("The number of MPLS labels must be a whole number from 0 to 8."),
      ptime: FS.t("This codec does not allow that packetization time."),
    };

    function fmt(n, digits) {
      return n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
    function field(name) { return form.elements[name]; }
    function put(key, text) {
      var el = lab.querySelector('[data-out="' + key + '"]');
      if (el) el.textContent = text;
    }

    function syncPtimes() {
      var codec = find(field("codec").value);
      var select = field("ptime");
      var keep = Number(select.value);
      Array.prototype.forEach.call(select.options, function (o) { o.disabled = codec.ptimes.indexOf(Number(o.value)) < 0; });
      if (codec.ptimes.indexOf(keep) < 0) select.value = String(codec.ptimes.indexOf(20) >= 0 ? 20 : codec.ptimes[0]);
      lab.querySelector('[data-show="opus"]').hidden = codec.id !== "opus";
      lab.querySelector('[data-show="activity"]').hidden = !field("vad").checked;
    }

    function formula(r) {
      var lines = [];
      lines.push(FS.t("payload") + " = " + (r.codec === "opus" ? fmt(r.kbps, 0) + " kbit/s × " + r.ptime + " ms ÷ 8" : r.payload + " B") + " = " + fmt(r.payload, 0) + " B");
      lines.push(FS.t("packet") + " = " + fmt(r.payload, 0) + " + 12 RTP" + (r.tag ? " + " + r.tag + " SRTP" : "") + " + 8 UDP + " + r.ipHeader + " IP" +
        (r.tunnelExtra ? " + " + fmt(r.tunnelExtra, 0) + " " + FS.t("tunnel") : "") + " = " + fmt(r.tunnel, 0) + " B");
      lines.push(FS.t("packets/s") + " = 1000 ÷ " + r.ptime + " = " + fmt(r.pps, r.pps % 1 ? 2 : 0));
      var factor = (r.activity < 100 ? " × " + fmt(r.activity / 100, 2) : "") + (r.rtcp ? " × " + fmt(1.05, 2) : "");
      lines.push(FS.t("IP rate") + " = " + fmt(r.tunnel, 0) + " × 8 × " + fmt(r.pps, r.pps % 1 ? 2 : 0) + factor + " = " + fmt(r.ipKbps, 2) + " kbit/s");
      lines.push(FS.t("L2 rate") + " = (" + fmt(r.tunnel, 0) + " + " + r.l2Header + ") × 8 × " + fmt(r.pps, r.pps % 1 ? 2 : 0) + factor + " = " + fmt(r.l2Kbps, 2) + " kbit/s");
      lines.push(FS.t("total") + " = " + fmt(r.l2Kbps, 2) + " × " + fmt(r.calls, 0) + " = " + fmt(r.totalL2Kbps, 2) + " kbit/s");
      return lines.join("\n");
    }

    function render() {
      syncPtimes();
      var r = compute({
        codec: field("codec").value, ptime: field("ptime").value, calls: field("calls").value, ip: field("ip").value,
        srtp: field("srtp").value, l2: field("l2").value, preamble: field("preamble").checked, pppoe: field("pppoe").checked,
        mpls: field("mpls").value, tunnel: field("tunnel").value, vad: field("vad").checked, activity: field("activity").value,
        rtcp: field("rtcp").checked, opusKbps: field("opusKbps").value,
      });
      error.textContent = r.error ? ERRORS[r.error] || "" : "";
      out.hidden = !!r.error;
      if (r.error) return;
      put("payload", fmt(r.payload, 0));
      put("pps", fmt(r.pps, r.pps % 1 ? 2 : 0));
      put("rtp", fmt(r.rtp, 0));
      put("udp", fmt(r.udp, 0));
      put("ip", fmt(r.ip, 0));
      put("tunnel", fmt(r.tunnel, 0));
      put("frame", fmt(r.frame, 0));
      put("callIp", fmt(r.ipKbps, 2));
      put("callL2", fmt(r.l2Kbps, 2));
      put("totalIp", fmt(r.totalIpKbps, 2));
      put("totalL2", fmt(r.totalL2Kbps, 2));
      put("totalMbit", fmt(r.totalL2Kbps / 1000, 3));
      put("formula", formula(r));
      lab.querySelector('[data-show="esp"]').hidden = !r.tunnelEstimate;
      lab.querySelector('[data-show="vadnote"]').hidden = r.activity >= 100;
    }

    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
