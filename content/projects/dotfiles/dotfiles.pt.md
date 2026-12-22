---
title: dotfiles
summary: Meu Arch Linux com Hyprland, em pacotes do GNU Stow.
---

A configuração da minha máquina: Arch Linux com Hyprland, zsh, Helix, Neovim, Zellij e Alacritty. O objetivo é
montar uma máquina nova com um comando.

## O que entrega

- `install.sh` instala os pacotes, cria os links, aplica o tema e sobe os serviços
- `dots` para o dia a dia: puxar, aplicar, ver o status e abrir a documentação
- `theme <nome>` recolore terminal, shell, editores e desktop a partir de 24 paletas
- O lado do Windows e a configuração dos meus agentes de IA

## Arquitetura

Cada pasta da raiz é um pacote do GNU Stow ligado no `$HOME`, sem framework em volta. No WSL os mesmos pacotes entram
sem o desktop.

## Desafios

O Stow liga arquivo por arquivo, para o que os programas gravam em tempo de execução não cair no repositório. Cada
etapa do `install.sh` pode rodar de novo e também sozinha.
