/* Subnet calculator for IPv4 and IPv6: network, range, mask, type of address, binary form, neighbours and a split into smaller subnets.
   compute(text, split) is pure (BigInt arithmetic); the DOM part below only reads the form and writes the result. */
(function (root) {
  "use strict";

  /* ---- address parsing (the converter carries the same copy; tests/js compares them) ---- */
  function parse4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s), v = 0n;
    if (!m) return null;
    for (var i = 1; i <= 4; i++) {
      if (m[i].length > 1 && m[i].charAt(0) === "0") return null;   // 010 is octal in some stacks: refuse to guess
      if (Number(m[i]) > 255) return null;
      v = (v << 8n) | BigInt(m[i]);
    }
    return v;
  }

  function parse6(s) {
    var z = s.indexOf("%"), k, v4, halves, head, tail, n, groups, v = 0n, i;
    if (z >= 0) s = s.slice(0, z);   // a zone id (fe80::1%eth0) is not part of the address
    s = s.toLowerCase();
    if (s.indexOf(":") < 0 || /[^0-9a-f:.]/.test(s)) return null;
    if (s.indexOf(".") >= 0) {   // ::ffff:192.0.2.1: the last 32 bits in dotted form
      k = s.lastIndexOf(":");
      v4 = parse4(s.slice(k + 1));
      if (v4 === null) return null;
      s = s.slice(0, k + 1) + (v4 >> 16n).toString(16) + ":" + (v4 & 0xffffn).toString(16);
    }
    halves = s.split("::");
    if (halves.length > 2) return null;
    head = halves[0] === "" ? [] : halves[0].split(":");
    tail = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
    n = head.length + tail.length;
    if (halves.length === 2 ? n > 7 : n !== 8) return null;
    groups = head.concat(halves.length === 2 ? new Array(8 - n).fill("0") : [], tail);
    for (i = 0; i < 8; i++) {
      if (!/^[0-9a-f]{1,4}$/.test(groups[i])) return null;
      v = (v << 16n) | BigInt("0x" + groups[i]);
    }
    return v;
  }

  /* text -> {version: 4|6, value: BigInt} or null */
  function parseAddress(text) {
    var s = String(text == null ? "" : text).trim(), v;
    if (s.charAt(0) === "[" && s.slice(-1) === "]") s = s.slice(1, -1);
    if (s.indexOf(":") >= 0) { v = parse6(s); return v === null ? null : { version: 6, value: v }; }
    v = parse4(s);
    return v === null ? null : { version: 4, value: v };
  }

  function format4(v) {
    return [24n, 16n, 8n, 0n].map(function (sh) { return String((v >> sh) & 255n); }).join(".");
  }

  /* RFC 5952: lowercase, no leading zeros, "::" for the longest run of zero groups (leftmost on a tie), never for a single group */
  function format6(v) {
    var g = [], i, best = -1, len = 0, start = -1, run = 0, out;
    for (i = 7; i >= 0; i--) g.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16));
    for (i = 0; i < 8; i++) {
      if (g[i] === "0") { if (run === 0) start = i; run++; if (run > len) { len = run; best = start; } } else run = 0;
    }
    if (len < 2) return g.join(":");
    out = g.slice(0, best).join(":") + "::" + g.slice(best + len).join(":");
    return out;
  }

  function expand6(v) {
    var g = [], i;
    for (i = 7; i >= 0; i--) g.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16).padStart(4, "0"));
    return g.join(":");
  }

  /* ---- the input: "192.0.2.130/26", "192.0.2.130 255.255.255.192", "192.0.2.130 0.0.0.63", "2001:db8::1/56" ---- */
  function bitLength(x) { return x === 0n ? 0 : x.toString(2).length; }

  function maskToPrefix(m) {
    var inv = m ^ 0xffffffffn;
    if ((inv & (inv + 1n)) === 0n) return { prefix: 32 - bitLength(inv), read: "netmask" };
    if ((m & (m + 1n)) === 0n) return { prefix: 32 - bitLength(m), read: "wildcard" };
    return null;
  }

  function parseInput(text) {
    var s = String(text == null ? "" : text).trim(), addr = s, rest = null, parts, a, bits, prefix, read = "default", m, p;
    if (!s) return { error: "empty" };
    if (s.indexOf("/") >= 0) {
      parts = s.split("/");
      if (parts.length !== 2) return { error: "bad-prefix" };
      addr = parts[0].trim();
      rest = parts[1].trim();
    } else {
      parts = s.split(/\s+/);
      if (parts.length > 2) return { error: "bad-address" };
      addr = parts[0];
      if (parts.length === 2) rest = parts[1];
    }
    a = parseAddress(addr);
    if (!a) return { error: "bad-address" };
    bits = a.version === 4 ? 32 : 128;
    prefix = bits;
    if (rest !== null) {
      if (/^\d{1,3}$/.test(rest)) {
        prefix = Number(rest);
        read = "prefix";
        if (prefix > bits) return { error: "bad-prefix" };
      } else if (a.version === 4 && /^\d+\.\d+\.\d+\.\d+$/.test(rest)) {
        m = parse4(rest);
        if (m === null) return { error: "bad-prefix" };
        p = maskToPrefix(m);
        if (!p) return { error: "bad-mask" };
        prefix = p.prefix;
        read = p.read;
      } else {
        return { error: "bad-prefix" };
      }
    }
    return { version: a.version, value: a.value, prefix: prefix, read: read };
  }

  /* ---- special-purpose ranges (IANA special-purpose address registries); the base range of IPv6 is global unicast ---- */
  function table(version, list) {
    return list.map(function (r) {
      var a = parseAddress(r[0]);
      return { base: a.value, prefix: r[1], key: r[2], version: version };
    });
  }

  var RANGES = table(4, [
    ["0.0.0.0", 8, "this-network"], ["10.0.0.0", 8, "private"], ["100.64.0.0", 10, "cgnat"], ["127.0.0.0", 8, "loopback"],
    ["169.254.0.0", 16, "link-local"], ["172.16.0.0", 12, "private"], ["192.0.0.0", 24, "ietf"], ["192.0.2.0", 24, "documentation"],
    ["192.88.99.0", 24, "6to4-relay"], ["192.168.0.0", 16, "private"], ["198.18.0.0", 15, "benchmarking"], ["198.51.100.0", 24, "documentation"],
    ["203.0.113.0", 24, "documentation"], ["224.0.0.0", 4, "multicast"], ["240.0.0.0", 4, "reserved"], ["255.255.255.255", 32, "broadcast"]
  ]).concat(table(6, [
    ["::", 128, "unspecified"], ["::1", 128, "loopback"], ["::ffff:0:0", 96, "ipv4-mapped"], ["64:ff9b::", 96, "nat64"], ["64:ff9b:1::", 48, "nat64-local"],
    ["100::", 64, "discard"], ["2001::", 23, "ietf"], ["2001::", 32, "teredo"], ["2001:db8::", 32, "documentation"], ["2002::", 16, "6to4"],
    ["3fff::", 20, "documentation"], ["fc00::", 7, "ula"], ["fe80::", 10, "link-local"], ["fec0::", 10, "site-local"], ["ff00::", 8, "multicast"],
    ["2000::", 3, "global"]
  ]));

  /* the kind of block: the smallest special range holding all of it; "mixed" when a special range sits inside it */
  function scopeOf(version, net, prefix) {
    var bits = version === 4 ? 32 : 128, best = null, mixed = false;
    RANGES.forEach(function (r) {
      var rm, bm;
      if (r.version !== version) return;
      if (r.prefix <= prefix) {
        rm = ((1n << BigInt(bits)) - 1n) ^ ((1n << BigInt(bits - r.prefix)) - 1n);
        if ((net & rm) === r.base && (!best || r.prefix > best.prefix)) best = r;
      } else if (r.key !== "global") {
        bm = ((1n << BigInt(bits)) - 1n) ^ ((1n << BigInt(bits - prefix)) - 1n);
        if ((r.base & bm) === net) mixed = true;
      }
    });
    if (mixed) return "mixed";
    if (best) return best.key;
    return version === 4 ? "public" : "reserved";
  }

  function classful(v) {
    var top = Number(v >> 24n);
    return top < 128 ? "A" : top < 192 ? "B" : top < 224 ? "C" : top < 240 ? "D" : "E";
  }

  /* ---- one subnet ---- */
  function bitsOf(v, n) { return v.toString(2).padStart(n, "0"); }

  /* "11000000.00000000.…" cut at the prefix: {net, host} */
  function binary(v, prefix) {
    var b = bitsOf(v, 32), net = "", host = "", i;
    for (i = 0; i < 32; i++) {
      if (i > 0 && i % 8 === 0) { if (i < prefix) net += "."; else host += "."; }
      if (i < prefix) net += b.charAt(i); else host += b.charAt(i);
    }
    return { net: net, host: host };
  }

  function describe(version, net, prefix) {
    var bits = version === 4 ? 32 : 128, fmt = version === 4 ? format4 : format6, size = 1n << BigInt(bits - prefix), last = net + size - 1n;
    var d = { cidr: fmt(net) + "/" + prefix, network: fmt(net), last: fmt(last), total: size.toString(), power: "2^" + (bits - prefix) };
    if (version === 4) {
      d.broadcast = prefix <= 30 ? fmt(last) : null;
      d.first = fmt(prefix <= 30 ? net + 1n : net);
      d.lastHost = fmt(prefix <= 30 ? last - 1n : last);
      d.usable = (prefix <= 30 ? size - 2n : size).toString();
    } else {
      d.first = fmt(net);
      d.lastHost = fmt(last);
      d.usable = size.toString();
    }
    return d;
  }

  var SPLIT_ROWS = 256;

  function split(version, net, prefix, opts) {
    var bits = version === 4 ? 32 : 128, newPrefix, k, count, shown, rows = [], i, rounded = false;
    if (opts.prefix != null && opts.prefix !== "") {
      newPrefix = Number(opts.prefix);
    } else {
      k = Number(opts.count);
      if (!(k >= 2) || k !== Math.floor(k) || k > 4294967296) return { error: "bad-split" };
      k = bitLength(BigInt(k) - 1n);
      rounded = (1 << Math.min(k, 30)) !== Number(opts.count);
      newPrefix = prefix + k;
    }
    if (!(newPrefix > prefix) || newPrefix > bits || newPrefix !== Math.floor(newPrefix)) return { error: "bad-split" };
    count = 1n << BigInt(newPrefix - prefix);
    shown = count < BigInt(SPLIT_ROWS) ? Number(count) : SPLIT_ROWS;
    for (i = 0; i < shown; i++) rows.push(describe(version, net + (BigInt(i) << BigInt(bits - newPrefix)), newPrefix));
    return { prefix: newPrefix, count: count.toString(), shown: shown, capped: count > BigInt(shown), rounded: rounded, rows: rows };
  }

  /* text: "192.0.2.130/26"; opts: {count: 4} or {prefix: 28} to split. Returns {ok: false, error} or {ok: true, ...} */
  function compute(text, opts) {
    var r = parseInput(text), bits, hostMask, net, size, fmt, out, v4, nextNet, max, p;
    opts = opts || {};
    if (r.error) return { ok: false, error: r.error };
    v4 = r.version === 4;
    bits = v4 ? 32 : 128;
    p = r.prefix;
    hostMask = (1n << BigInt(bits - p)) - 1n;
    net = r.value & ~hostMask;
    size = hostMask + 1n;
    fmt = v4 ? format4 : format6;
    max = (1n << BigInt(bits)) - 1n;
    nextNet = net + size;
    out = describe(r.version, net, p);
    out.ok = true;
    out.version = r.version;
    out.prefix = p;
    out.read = r.read;
    out.address = fmt(r.value);
    out.scope = scopeOf(r.version, net, p);
    out.prev = net - size >= 0n ? fmt(net - size) + "/" + p : null;
    out.next = nextNet <= max ? fmt(nextNet) + "/" + p : null;
    if (v4) {
      out.netmask = format4(max ^ hostMask);
      out.wildcard = format4(hostMask);
      out.cls = classful(r.value);
      out.bin = { address: binary(r.value, p), netmask: binary(max ^ hostMask, p), network: binary(net, p) };
      out.note = p === 31 ? "p2p-31" : p === 32 ? "host-32" : null;
    } else {
      out.expanded = expand6(r.value);
      out.compressed = format6(r.value);
      out.slash64 = p <= 64 ? (1n << BigInt(64 - p)).toString() : null;
      out.arpa = p % 4 === 0 ? expand6(net).replace(/:/g, "").slice(0, p / 4).split("").reverse().concat("ip6.arpa").join(".") : null;
      out.note = p === 127 ? "p2p-127" : p === 128 ? "host-128" : null;
    }
    if (opts.count != null && opts.count !== "" || opts.prefix != null && opts.prefix !== "") out.split = split(r.version, net, p, opts);
    return out;
  }

  var api = { compute: compute, parseAddress: parseAddress, parseInput: parseInput, format4: format4, format6: format6, expand6: expand6, scopeOf: scopeOf, binary: binary };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="subnet-calculator"]');
    if (!lab) return;
    var input = lab.querySelector('[data-f="input"]'), splitCount = lab.querySelector('[data-f="split-count"]'), splitPrefix = lab.querySelector('[data-f="split-prefix"]');
    var out = lab.querySelector(".lab-out"), error = lab.querySelector(".lab-error");
    var ERRORS = {
      "bad-address": FS.t("That is not a valid IPv4 or IPv6 address."),
      "bad-prefix": FS.t("The prefix must be a number from 0 to 32 (IPv4) or 0 to 128 (IPv6), or an IPv4 netmask."),
      "bad-mask": FS.t("That mask is not contiguous: it is neither a netmask nor a wildcard mask."),
      "bad-split": FS.t("The split needs a prefix longer than the subnet's, up to the address length, or a number of subnets of at least 2.")
    };
    var SCOPES = {
      "this-network": FS.t("This network (0.0.0.0/8, RFC 791)"), "private": FS.t("Private network (RFC 1918)"), "cgnat": FS.t("Shared address space, carrier-grade NAT (100.64.0.0/10, RFC 6598)"),
      "loopback": FS.t("Loopback"), "link-local": FS.t("Link-local"), "ietf": FS.t("IETF protocol assignments (RFC 6890)"), "documentation": FS.t("Documentation (RFC 5737, RFC 3849, RFC 9637)"),
      "6to4-relay": FS.t("6to4 relay anycast (192.88.99.0/24, deprecated by RFC 7526)"), "benchmarking": FS.t("Benchmarking (198.18.0.0/15, RFC 2544)"), "multicast": FS.t("Multicast"),
      "reserved": FS.t("Reserved"), "broadcast": FS.t("Limited broadcast (255.255.255.255)"), "public": FS.t("Public, globally routable"), "mixed": FS.t("Spans several special-purpose ranges"),
      "unspecified": FS.t("Unspecified address (::)"), "ipv4-mapped": FS.t("IPv4-mapped (::ffff:0:0/96, RFC 4291)"), "nat64": FS.t("NAT64 well-known prefix (64:ff9b::/96, RFC 6052)"),
      "nat64-local": FS.t("NAT64 local-use prefix (64:ff9b:1::/48, RFC 8215)"), "discard": FS.t("Discard-only (100::/64, RFC 6666)"), "teredo": FS.t("Teredo (2001::/32, RFC 4380)"),
      "6to4": FS.t("6to4 (2002::/16, RFC 3056, deprecated by RFC 7526)"), "ula": FS.t("Unique local address, ULA (fc00::/7, RFC 4193)"), "site-local": FS.t("Site-local (fec0::/10, deprecated by RFC 3879)"),
      "global": FS.t("Global unicast (2000::/3)")
    };
    var NOTES = {
      "p2p-31": FS.t("A /31 has two addresses and no broadcast: it is used on point-to-point links (RFC 3021)."),
      "host-32": FS.t("A /32 is a single address: a host route."),
      "p2p-127": FS.t("A /127 has two addresses for a point-to-point link (RFC 6164)."),
      "host-128": FS.t("A /128 is a single address: a host route.")
    };
    var NONE = "—", reads = { netmask: FS.t("Read as a netmask."), wildcard: FS.t("Read as a wildcard mask.") };

    function set(name, value) {
      Array.prototype.forEach.call(lab.querySelectorAll('[data-f="' + name + '"]'), function (el) { el.textContent = value == null ? NONE : value; });
    }

    function bits(name, parts) {
      var el = lab.querySelector('[data-f="' + name + '"]'), n = document.createElement("span"), h = document.createElement("span");
      n.className = "net"; n.textContent = parts.net;
      h.className = "host"; h.textContent = parts.host;
      el.textContent = "";
      el.append(n, h);
    }

    function cell(text, cls) {
      var td = document.createElement("td");
      td.textContent = text;
      if (cls) td.className = cls;
      return td;
    }

    function showSplit(s) {
      var box = lab.querySelector('[data-f="split-out"]'), body = lab.querySelector('[data-f="split-rows"]'), note = lab.querySelector('[data-f="split-note"]'), msg = "";
      box.hidden = !s;
      if (!s) return;
      body.textContent = "";
      if (s.error) { note.textContent = ERRORS[s.error]; return; }
      s.rows.forEach(function (r) {
        var tr = document.createElement("tr");
        tr.append(cell(r.cidr, "mono"), cell(r.first + " – " + r.lastHost, "mono"));
        body.append(tr);
      });
      msg = s.count + " " + FS.t("subnets of") + " /" + s.prefix;
      if (s.rounded) msg += ". " + FS.t("The number of subnets was rounded up to a power of two.");
      if (s.capped) msg += ". " + FS.t("Showing the first") + " " + s.shown + ".";
      note.textContent = msg;
    }

    function render() {
      var r = compute(input.value, { count: splitCount.value, prefix: splitPrefix.value }), v4;
      if (!r.ok) {
        out.hidden = true;
        error.hidden = false;
        error.textContent = r.error === "empty" ? "" : ERRORS[r.error];
        return;
      }
      v4 = r.version === 4;
      error.hidden = true;
      out.hidden = false;
      Array.prototype.forEach.call(lab.querySelectorAll("[data-v]"), function (el) { el.hidden = el.dataset.v !== String(r.version); });
      ["address", "cidr", "first", "lastHost", "usable", "prev", "next", "broadcast", "netmask", "wildcard", "cls", "expanded", "compressed", "arpa", "slash64"].forEach(function (k) {
        set(k, r[k]);
      });
      set("addresses", v4 ? r.total : r.power + " = " + r.total);
      set("scope", SCOPES[r.scope]);
      lab.querySelector('[data-f="note"]').textContent = [r.note ? NOTES[r.note] : "", reads[r.read] || ""].filter(Boolean).join(" ");
      if (v4) { bits("bin-address", r.bin.address); bits("bin-netmask", r.bin.netmask); bits("bin-network", r.bin.network); }
      showSplit(r.split);
    }

    splitCount.addEventListener("input", function () { splitPrefix.value = ""; render(); });
    splitPrefix.addEventListener("input", function () { splitCount.value = ""; render(); });
    input.addEventListener("input", render);
    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
