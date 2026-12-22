/* SIP URI parser: reads a sip:, sips: or tel: URI, bare or as a name-addr ("Name" <uri>;params), and lists its parts,
   parameters, headers and the problems it finds. Everything runs in the browser; nothing is sent or stored. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };

  function fmt(s) {
    var a = Array.prototype.slice.call(arguments, 1);
    return s.replace(/%s/g, function () { return String(a.shift()); });
  }
  function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function add(r, level, msg) { r.problems.push({ level: level, msg: msg }); }

  function isIPv4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
    return !!m && m.slice(1).every(function (x) { return +x <= 255; });
  }
  function groups(part, last) {
    if (part === "") return 0;
    var n = 0, g = part.split(":");
    for (var i = 0; i < g.length; i++) {
      if (last && i === g.length - 1 && g[i].indexOf(".") >= 0) { if (!isIPv4(g[i])) return -1; n += 2; }
      else if (/^[0-9A-Fa-f]{1,4}$/.test(g[i])) n += 1;
      else return -1;
    }
    return n;
  }
  function isIPv6(s) {
    if (!/^[0-9A-Fa-f:.]+$/.test(s) || s.indexOf(":") < 0) return false;
    var p = s.split("::");
    if (p.length > 2) return false;
    var a = groups(p[0], p.length === 1), b = p.length === 2 ? groups(p[1], true) : 0;
    if (a < 0 || b < 0) return false;
    return p.length === 1 ? a === 8 : a + b <= 7;
  }

  var DEFAULT_PORT = { udp: 5060, tcp: 5060, sctp: 5060, tls: 5061, dtls: 5061, ws: 80, wss: 443 };

  function describe(name) {
    switch (name) {
      case "transport": return FS.t("Transport protocol used to reach the host");
      case "user": return FS.t("What the user part holds: phone (a number) or ip");
      case "method": return FS.t("Method of the request this URI is meant to start");
      case "ttl": return FS.t("Time to live of multicast packets");
      case "maddr": return FS.t("Address to send to instead of the host");
      case "lr": return FS.t("Loose routing: the proxy keeps the Request-URI");
      case "phone-context": return FS.t("Scope of a local number");
      case "ext": return FS.t("Extension, dialled after the call is answered");
      case "isub": return FS.t("ISDN subaddress");
      case "tag": return FS.t("Dialog tag of the header this URI came from");
      default: return "";
    }
  }

  function splitParams(str) {
    if (!str) return [];
    return str.split(";").filter(function (p) { return p !== ""; }).map(function (p) {
      var i = p.indexOf("=");
      return i < 0 ? { name: p.toLowerCase(), value: null } : { name: p.slice(0, i).toLowerCase(), value: dec(p.slice(i + 1)) };
    });
  }
  function splitHeaders(str) {
    return str.split("&").filter(function (p) { return p !== ""; }).map(function (p) {
      var i = p.indexOf("=");
      return i < 0 ? { name: dec(p), value: "" } : { name: dec(p.slice(0, i)), value: dec(p.slice(i + 1)) };
    });
  }

  function checkChars(r, s, allowHash) {
    var bad = {}, list = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (!/[A-Za-z0-9\-_.!~*'()%;\/?:@&=+$,\[\]]/.test(ch) && !(allowHash && ch === "#") && !bad[ch]) { bad[ch] = 1; list.push(ch === " " ? FS.t("space") : ch); }
    }
    if (list.length) add(r, "warn", fmt(FS.t("Characters that must be percent-escaped: %s"), list.join("  ")));
    if (/%(?![0-9A-Fa-f]{2})/.test(s)) add(r, "error", FS.t("Malformed percent escape: % must be followed by two hex digits"));
  }

  function parseHost(r, s, out) {
    var host = s, port = null, type;
    if (s.charAt(0) === "[") {
      var end = s.indexOf("]");
      if (end < 0) { add(r, "error", FS.t("IPv6 reference without the closing ]")); out.host = s; out.hostType = "invalid"; return; }
      host = s.slice(1, end);
      var rest = s.slice(end + 1);
      if (rest.charAt(0) === ":") port = rest.slice(1);
      else if (rest) add(r, "error", FS.t("Unexpected text after the IPv6 reference"));
      type = isIPv6(host) ? "ipv6" : "invalid";
      if (type === "invalid") add(r, "error", FS.t("Not a valid IPv6 address"));
    } else {
      var colons = s.split(":").length - 1;
      if (colons > 1) {
        if (isIPv6(s)) { type = "ipv6"; add(r, "error", FS.t("An IPv6 host must be in brackets: sip:user@[2001:db8::1]:5060")); }
        else { host = s.slice(0, s.indexOf(":")); port = s.slice(s.lastIndexOf(":") + 1); type = "invalid"; add(r, "error", FS.t("More than one colon in the host and it is not an IPv6 address")); }
      } else {
        if (colons === 1) { host = s.slice(0, s.indexOf(":")); port = s.slice(s.indexOf(":") + 1); }
        if (isIPv4(host)) type = "ipv4";
        else if (/^[0-9.]+$/.test(host) && host.indexOf(".") >= 0) { type = "invalid"; add(r, "error", FS.t("Looks like an IPv4 address but is not a valid one")); }
        else if (/^([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)*[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.?$/.test(host)) type = "hostname";
        else { type = "invalid"; add(r, "warn", FS.t("The hostname has characters other than letters, digits, hyphens and dots")); }
      }
    }
    if (host === "") add(r, "error", FS.t("The host is empty"));
    out.host = host; out.hostType = type;
    if (port !== null) {
      if (!/^\d+$/.test(port)) add(r, "error", fmt(FS.t("The port is not a number: %s"), port === "" ? FS.t("(empty)") : port));
      else {
        out.port = +port;
        if (out.port > 65535) add(r, "error", fmt(FS.t("Port %s is out of range (1 to 65535)"), port));
        else if (out.port === 0) add(r, "warn", FS.t("Port 0 is reserved and cannot be used"));
      }
    }
  }

  var PHONE_GLOBAL = /^\+[0-9\-.()]*[0-9][0-9\-.()]*$/;
  var PHONE_LOCAL = /^[0-9A-Fa-f*#\-.()]*[0-9A-Fa-f*#][0-9A-Fa-f*#\-.()]*$/;

  /* number + parameters of a telephone-subscriber (the user part of user=phone, or a tel: URI) */
  function parsePhone(r, number, params, strict) {
    var global = number.charAt(0) === "+", p = { number: number, digits: number.replace(/[\-.()]/g, ""), global: global, params: params };
    var ok = global ? PHONE_GLOBAL.test(number) : PHONE_LOCAL.test(number);
    p.valid = ok;
    if (!ok) { add(r, strict ? "error" : "warn", FS.t("The user part is not a valid telephone number")); return p; }
    var ctx = params.filter(function (x) { return x.name === "phone-context"; })[0];
    if (global && ctx) add(r, "error", FS.t("phone-context must not be used with a global (+) number"));
    if (!global && !ctx) add(r, strict ? "error" : "warn", FS.t("A local number needs phone-context (RFC 3966)"));
    if (global && p.digits.replace(/\D/g, "").length > 15) add(r, "warn", FS.t("More than 15 digits: longer than any E.164 number"));
    if (ctx && ctx.value !== null) {
      if (ctx.value.charAt(0) === "+" ? !/^\+[0-9\-.()]*[0-9][0-9\-.()]*$/.test(ctx.value) : !/^([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)*[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?$/.test(ctx.value)) add(r, "warn", FS.t("phone-context must be a domain name or a + prefix of digits"));
    }
    params.forEach(function (x) { if (x.name === "ext" && !/^[0-9\-.()]+$/.test(x.value || "")) add(r, "warn", FS.t("ext should hold digits")); });
    return p;
  }

  function checkDuplicates(r, params) {
    var seen = {};
    params.forEach(function (p) {
      if (seen[p.name] === 1) add(r, "warn", fmt(FS.t("The parameter %s appears more than once"), p.name));
      seen[p.name] = (seen[p.name] || 0) + 1;
    });
  }

  function parseSip(r, scheme, rest) {
    var out = { scheme: scheme, user: null, password: null, host: "", hostType: "", port: null, params: [], headers: [] };
    var at = rest.indexOf("@"), q = rest.indexOf("?"), userinfo = null;
    if (at >= 0 && (q < 0 || at < q)) { userinfo = rest.slice(0, at); rest = rest.slice(at + 1); }
    q = rest.indexOf("?");
    if (q >= 0) { out.headers = splitHeaders(rest.slice(q + 1)); rest = rest.slice(0, q); }
    var semi = rest.indexOf(";");
    if (semi >= 0) { out.params = splitParams(rest.slice(semi + 1)); rest = rest.slice(0, semi); }
    if (userinfo !== null) {
      var c = userinfo.indexOf(":");
      out.user = dec(c >= 0 ? userinfo.slice(0, c) : userinfo);
      if (c >= 0) { out.password = dec(userinfo.slice(c + 1)); add(r, "warn", FS.t("A password in the URI is deprecated: it travels in clear text (RFC 3261 §19.1.1)")); }
      if (out.user === "") add(r, "error", FS.t("The user part is empty"));
    }
    parseHost(r, rest, out);
    checkDuplicates(r, out.params);
    var by = {};
    out.params.forEach(function (p) { by[p.name] = p; });
    var tr = by.transport;
    if (tr && !tr.value) add(r, "error", FS.t("transport needs a value (udp, tcp, tls, sctp, ws, wss)"));
    var transport = tr && tr.value ? tr.value.toLowerCase() : (scheme === "sips" ? "tls" : "udp");
    out.transport = { value: transport, implied: !(tr && tr.value) };
    if (tr && tr.value && !DEFAULT_PORT[transport]) add(r, "info", fmt(FS.t("Transport %s is not one this tool knows"), tr.value));
    if (scheme === "sips" && tr && /^udp$/i.test(tr.value || "")) add(r, "warn", FS.t("sips: needs TLS on every hop; UDP cannot give that"));
    /* RFC 7118 §5.2: sip with ws is 80, sips with ws is 443; RFC 3261 §26.2.2: sips over TCP or SCTP is valid, UDP is not */
    out.defaultPort = scheme === "sips" ? (/^wss?$/.test(transport) ? 443 : 5061) : (DEFAULT_PORT[transport] || 5060);
    if (out.port === null && out.hostType === "hostname" && !by.maddr) add(r, "info", FS.t("No port and the host is a name: a client looks up NAPTR and SRV records (RFC 3263) and falls back to the default port"));
    if (out.port !== null && out.hostType === "hostname") add(r, "info", FS.t("A numeric port skips the SRV lookup: the name is resolved to an address directly (RFC 3263 §4.2)"));
    if (by.user && by.user.value && !/^(phone|ip)$/i.test(by.user.value)) add(r, "info", FS.t("user= is normally phone or ip"));
    if (by.ttl) {
      if (!/^\d+$/.test(by.ttl.value || "") || +by.ttl.value > 255) add(r, "error", FS.t("ttl must be a number from 0 to 255"));
      if (!by.maddr) add(r, "warn", FS.t("ttl only makes sense together with a multicast maddr"));
    }
    if (by.maddr) {
      if (!by.maddr.value || !(isIPv4(by.maddr.value) || isIPv6(by.maddr.value.replace(/^\[|\]$/g, "")) || /^[A-Za-z0-9.-]+$/.test(by.maddr.value))) add(r, "error", FS.t("maddr needs a host or an address"));
      else add(r, "info", FS.t("maddr is set: requests go to that address, not to the host (RFC 3261 §19.1.1)"));
    }
    if (by.lr && by.lr.value !== null) add(r, "info", FS.t("lr with a value is the RFC 2543 style; RFC 3261 writes just lr"));
    if (by.method && !by.method.value) add(r, "error", FS.t("method needs a value"));
    var isPhone = by.user && /^phone$/i.test(by.user.value || "");
    if (out.user) {
      var semiU = out.user.indexOf(";"), number = semiU >= 0 ? out.user.slice(0, semiU) : out.user, like = PHONE_GLOBAL.test(number) || (PHONE_LOCAL.test(number) && /^[0-9\-.()*#]+$/.test(number));
      if (isPhone || (like && number.charAt(0) === "+")) {
        out.phone = parsePhone(r, number, splitParams(semiU >= 0 ? out.user.slice(semiU + 1) : ""), false);
        if (!isPhone) add(r, "info", FS.t("The user part looks like a phone number but user=phone is missing, so it is not marked as one"));
      }
    }
    return out;
  }

  function parseTel(r, rest) {
    var out = { scheme: "tel", params: [], headers: [] };
    if (rest.indexOf("?") >= 0) add(r, "error", FS.t("A tel: URI has no ?headers"));
    var semi = rest.indexOf(";"), number = dec(semi >= 0 ? rest.slice(0, semi) : rest);
    if (semi >= 0) out.params = splitParams(rest.slice(semi + 1));
    checkDuplicates(r, out.params);
    out.phone = parsePhone(r, number, out.params, true);
    return out;
  }

  /* the part around the URI: "Display" <uri>;params */
  function splitNameAddr(r, s) {
    var inq = false, lt = -1;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "\\" && inq) i++;
      else if (ch === '"') inq = !inq;
      else if (ch === "<" && !inq) { lt = i; break; }
    }
    if (lt < 0) return { form: "addr-spec", uri: s, display: null, after: "" };
    var gt = s.indexOf(">", lt), disp = s.slice(0, lt).trim(), res = { form: "name-addr", display: null, after: "" };
    if (gt < 0) { add(r, "error", FS.t("Missing the closing >")); res.uri = s.slice(lt + 1); }
    else { res.uri = s.slice(lt + 1, gt); res.after = s.slice(gt + 1).trim(); }
    if (disp.charAt(0) === '"') {
      var m = /^"((?:[^"\\]|\\.)*)"(.*)$/.exec(disp);
      if (m) { res.display = m[1].replace(/\\(.)/g, "$1"); if (m[2].trim()) add(r, "warn", FS.t("Text after the closing quote of the display name")); }
      else { res.display = disp.slice(1); add(r, "error", FS.t("The display name has no closing quote")); }
    } else if (disp) {
      res.display = disp;
      if (!/^[A-Za-z0-9\-.!%*_+`'~]+(\s+[A-Za-z0-9\-.!%*_+`'~]+)*$/.test(disp)) add(r, "warn", FS.t("A display name with special characters must be in quotes"));
    }
    return res;
  }

  function parse(text) {
    var r = { empty: false, problems: [] }, s = String(text == null ? "" : text).trim();
    if (!s) { r.empty = true; return r; }
    var na = splitNameAddr(r, s);
    r.form = na.form; r.display = na.display;
    var uri = na.uri.trim();
    if (/\s/.test(uri)) add(r, "error", FS.t("The URI has whitespace in it"));
    var m = /^([A-Za-z][A-Za-z0-9+.-]*):(.*)$/.exec(uri);
    if (!m) { add(r, "error", FS.t("No scheme: a URI starts with sip:, sips: or tel:")); r.params = []; r.headers = []; r.trailing = []; return r; }
    var scheme = m[1].toLowerCase();
    checkChars(r, uri.slice(m[1].length + 1), scheme === "tel");
    var out;
    if (scheme === "sip" || scheme === "sips") out = parseSip(r, scheme, m[2]);
    else if (scheme === "tel") out = parseTel(r, m[2]);
    else { add(r, "error", fmt(FS.t("Scheme %s is not sip, sips or tel"), scheme)); out = { scheme: scheme, params: [], headers: [] }; }
    Object.keys(out).forEach(function (k) { r[k] = out[k]; });
    r.trailing = [];
    if (na.after) {
      if (na.after.charAt(0) !== ";") add(r, "warn", FS.t("Unexpected text after the >"));
      else r.trailing = splitParams(na.after.slice(1));
    }
    r.params.forEach(function (p) { p.note = describe(p.name); });
    if (r.phone) r.phone.params.forEach(function (p) { p.note = describe(p.name); });
    r.trailing.forEach(function (p) { p.note = describe(p.name); });
    if (na.form === "addr-spec" && (r.params.length || r.headers.length) && r.scheme !== "tel") add(r, "info", FS.t("Without < > the parameters belong to the URI; inside a header such as From or Contact they would belong to the header"));
    return r;
  }

  var api = { parse: parse, isIPv4: isIPv4, isIPv6: isIPv6 };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sip-uri-parser"]');
    if (!lab) return;
    var input = lab.querySelector("[data-input]"), reveal = lab.querySelector("[data-reveal]"), out = lab.querySelector("[data-out]");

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
    function table(head, rows, mono) {
      var wrap = el("div", "lab-table-wrap"), t = el("table", "lab-table"), tr = el("tr");
      head.forEach(function (h) { tr.appendChild(el("th", "", h)); });
      t.appendChild(el("thead")).appendChild(tr);
      var body = t.appendChild(el("tbody"));
      rows.forEach(function (row) {
        var r = el("tr");
        row.forEach(function (c, i) { r.appendChild(Array.isArray(c) ? el("td", c[1], c[0]) : el("td", i < (mono || 2) ? "mono" : "", c)); });
        body.appendChild(r);
      });
      wrap.appendChild(t);
      return wrap;
    }
    var LEVEL = { error: [FS.t("Error"), "lab-warn"], warn: [FS.t("Warning"), "lab-warn"], info: [FS.t("Note"), ""] };

    function render() {
      var r = parse(input.value);
      out.textContent = "";
      if (r.empty) return;
      if (r.problems.length) {
        out.appendChild(heading(FS.t("Checks")));
        out.appendChild(table([FS.t("Level"), FS.t("Message")], r.problems.map(function (p) { return [[LEVEL[p.level][0], LEVEL[p.level][1]], p.msg]; }), 0));
      }
      var rows = [[FS.t("Form"), r.form === "name-addr" ? FS.t("name-addr (display name and <URI>)") : FS.t("addr-spec (URI only)")], [FS.t("Display name"), r.display], [FS.t("Scheme"), r.scheme]];
      if (r.scheme === "sip" || r.scheme === "sips") {
        var pw = r.password === null ? null : (reveal.checked ? r.password : FS.t("present, hidden"));
        var hostKind = { ipv4: "IPv4", ipv6: "IPv6", hostname: FS.t("hostname"), invalid: FS.t("invalid") }[r.hostType];
        rows.push([FS.t("User"), r.user], [FS.t("Password"), pw], [FS.t("Host"), r.host ? r.host + (hostKind ? "  (" + hostKind + ")" : "") : ""]);
        rows.push([FS.t("Port"), r.port !== null ? String(r.port) : fmt(FS.t("not given (default %s)"), r.defaultPort)]);
        rows.push([FS.t("Transport"), r.transport.value + (r.transport.implied ? "  (" + FS.t("implied") + ")" : "")]);
      }
      out.appendChild(heading(FS.t("Address")));
      out.appendChild(kv(rows));
      if (r.phone) {
        out.appendChild(heading(FS.t("Telephone number")));
        out.appendChild(kv([[FS.t("Number"), r.phone.number], [FS.t("Digits"), r.phone.digits], [FS.t("Type"), r.phone.valid ? (r.phone.global ? FS.t("global (E.164, starts with +)") : FS.t("local (needs phone-context)")) : FS.t("not valid")]]));
        if (r.phone.params.length && r.scheme !== "tel") out.appendChild(table([FS.t("Name"), FS.t("Value"), FS.t("Meaning")], r.phone.params.map(function (p) { return [p.name, p.value === null ? "" : p.value, p.note]; })));
      }
      var cols = [FS.t("Name"), FS.t("Value"), FS.t("Meaning")];
      function list(title, items) {
        if (!items.length) return;
        out.appendChild(heading(title));
        out.appendChild(table(cols, items.map(function (p) { return [p.name, p.value === null ? "" : p.value, p.note || ""]; })));
      }
      list(r.scheme === "tel" ? FS.t("Parameters") : FS.t("URI parameters"), r.params);
      if (r.headers.length) {
        out.appendChild(heading(FS.t("URI headers")));
        out.appendChild(table([FS.t("Name"), FS.t("Value")], r.headers.map(function (h) { return [h.name, h.value]; }), 2));
      }
      list(FS.t("Parameters after >"), r.trailing);
    }

    input.addEventListener("input", render);
    reveal.addEventListener("change", render);
    lab.querySelector("[data-example]").addEventListener("click", function () { input.value = input.defaultValue; render(); input.focus(); });
    lab.querySelector("[data-clear]").addEventListener("click", function () { input.value = ""; render(); input.focus(); });
    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
