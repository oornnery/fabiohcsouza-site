---
title: dotfiles
kind: open_source
category: libraries
updated: 2026-12-21
summary: My Arch Linux and Hyprland desktop as GNU Stow packages, with one install script, a theme command that recolors everything and the same setup on WSL.
tags: [shell, linux, hyprland, stow, lua]
repo: https://github.com/oornnery/dotfiles
---

The configuration of my machine: Arch Linux with Hyprland and the Noctalia shell, zsh and bash, Helix and Neovim,
Zellij, Alacritty. Each top-level folder is a GNU Stow package linked into `$HOME`, with no framework around them. On
WSL the same packages go in without the desktop.

## A new machine

```bash
git clone https://github.com/oornnery/dotfiles ~/dotfiles
cd ~/dotfiles && ./install.sh
```

`install.sh` installs the packages, links everything, creates the home folders, sets the first theme, makes zsh the
shell and starts the services. Each step is safe to repeat and runs on its own, as in `./install.sh links`. Stow links
file by file, so the files an app writes at runtime never end up in the repo.

## Day to day

`dots` is the front door, with one file per subcommand: `pull` fetches the repo, applies what changed and reloads;
`status` shows changes not yet committed or pushed; others edit, link, test, update, open the docs or the key list.
`theme <name>` recolors the terminal, the shell, the editors and the desktop from 24 palettes, and every key, command
and script is documented in `docs/`, also searchable from a desktop menu.

The repo also holds the Windows side (PowerShell, Windows Terminal, GlazeWM, YASB, winget packages) and my AI agent
setup: Claude Code and opencode configs and shared skills.

## Limits

Arch only for now; Debian support is on the to-do list. The desktop configs assume Hyprland and Noctalia. A test
script runs shellcheck, actionlint, stow and the shell and Lua checks in an Arch container on every push; the WSL and
desktop checks run only on my machine.
