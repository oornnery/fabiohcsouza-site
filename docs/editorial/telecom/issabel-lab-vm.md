# Building an Issabel lab in a VM

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Building an Issabel lab in a VM |
| Working title (PT) | Montando um laboratório Issabel em uma VM |
| Slug | `issabel-lab-vm` |
| Category | `voice` (Voice & SIP) |
| Tags | issabel, asterisk, lab, virtualization |
| Series | `issabel-lab`, part 1 |
| Project | none |
| Labs tools | `subnet-calculator` |
| State | outline |

## Reader and outcome

Someone who wants a safe PBX to break: after reading, they have a VM with Issabel, a fixed address, snapshots and one registered softphone.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why a VM and not a container or a cloud server? What did you try before?
- Question: Which hypervisor and which network mode (bridged, NAT, host-only) did you settle on, and what failed with the others (for example, SDP announcing the wrong address)?
- Question: What is the first thing you do after the install, and what do you always snapshot?

## Outline

1. Goal and scope: a lab PBX that never touches a carrier. State which Issabel and Asterisk version you used (check the current ISO; versions differ in chan_sip versus PJSIP).
1. VM sizing and hypervisor: what you gave it (vCPU, RAM, disk) and the hypervisor (VirtualBox, KVM/libvirt or Proxmox).
1. Network: a bridged or host-only interface, a static address from `192.0.2.0/24`, DNS and time sync (chrony), why NAT hides the problems you want to study.
1. Install and first boot: the installer steps worth a screenshot, the admin password, the web interface over HTTPS.
1. Snapshots: after install, after first config, before each experiment, and how to roll back.
1. First check: register one softphone (simple-phone or Sonare) to an extension and place a call to an echo test; confirm with `asterisk -rvvv`.
1. Hygiene: do not expose the lab; what the built-in firewall module does and does not do.

## Material to collect

- Screenshots of the installer and web interface (blur nothing real: it is a lab).
- The VM settings screen and the network mode.
- Output of `asterisk -rx 'core show version'` and the Issabel version page.
- A `pjsip show endpoints` or `sip show peers` output after the first registration (whichever channel driver the extension uses).
- A capture of the first REGISTER and its 401/200 exchange (`tcpdump -n -i any -w register.pcap port 5060`).

## References to check

- Issabel project: https://www.issabel.com/
- Asterisk documentation: https://docs.asterisk.org/
- RFC 3261 §10 (registration) and §22 (digest authentication)
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA Softphone | Issabel
Softphone -> Issabel: REGISTER
Softphone <- Issabel: 401 Unauthorized
Softphone -> Issabel: REGISTER (Authorization)
Softphone <- Issabel: 200 OK
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- The admin and extension passwords, even lab ones: show them as placeholders.
