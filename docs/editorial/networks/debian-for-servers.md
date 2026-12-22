# Debian as a server base

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Debian as a server base |
| Working title (PT) | Debian como base de servidor |
| Slug | `debian-for-servers` |
| Category | `web` (Web & Systems) |
| Tags | debian, apt, linux, servers |
| Series | `homelab-ops`, part 2 |
| Project | none |
| Labs tools | none |
| State | outline |

## Reader and outcome

Someone choosing a distribution for servers: after reading, they know how Debian's releases and packages behave and how to keep a machine updated safely.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why Debian for servers instead of your desktop's Arch or an RPM distribution? (Your dotfiles use Arch; make the contrast honest.)
- Question: Which apt habit saved you (pinning, `apt-mark hold`, backports)?
- Question: How do you handle a release upgrade?

## Outline

1. Releases: stable, testing, unstable; security support; what you check before you start a new machine (read the current stable release notes).
1. apt basics that matter: `apt update`/`upgrade` versus `full-upgrade`, `apt-mark`, `apt-cache policy`, sources format.
1. Backports and third-party repositories: when to use them and how to pin.
1. Unattended security updates (`unattended-upgrades`) and reboot handling.: 
1. Packages versus containers for services: your rule.
1. Release upgrade: backup, read the notes, do it in a VM first.

## Material to collect

- Output of `apt-cache policy` for a package you pinned, from a VM.
- Your `apt` configuration for unattended upgrades.
- Which Debian release you run and since when.

## References to check

- Debian release notes and administrator's handbook: https://www.debian.org/doc/
- Debian Wiki: https://wiki.debian.org/

## Risks: what not to publish

- Real sources lists with private mirrors, internal repositories.
