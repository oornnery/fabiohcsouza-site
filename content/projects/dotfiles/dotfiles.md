---
title: dotfiles
kind: open_source
category: libraries
updated: 2026-12-21
summary: My Arch Linux with Hyprland, as GNU Stow packages.
tags: [shell, linux, hyprland, stow, lua]
repo: https://github.com/oornnery/dotfiles
---

The configuration of my machine: Arch Linux with Hyprland, zsh, Helix, Neovim, Zellij and Alacritty. The goal is to
set up a new machine with one command.

## What it delivers

- `install.sh` installs the packages, creates the links, applies the theme and starts the services
- `dots` for day-to-day use: pull, apply, see the status and open the documentation
- `theme <name>` recolors the terminal, shell, editors and desktop from 24 palettes
- The Windows side and the configuration of my AI agents

## Architecture

Each folder at the root is a GNU Stow package linked into `$HOME`, with no framework around it. On WSL the same
packages go in without the desktop.

## Challenges

Stow links file by file, so what programs write at runtime does not land in the repository. Each step of
`install.sh` can run again and on its own.
