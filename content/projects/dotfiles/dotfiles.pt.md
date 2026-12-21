---
title: dotfiles
summary: Meu desktop Arch Linux com Hyprland em pacotes do GNU Stow, com um script de instalação, um comando de tema que recolore tudo e o mesmo ambiente no WSL.
---

A configuração da minha máquina: Arch Linux com Hyprland e o shell Noctalia, zsh e bash, Helix e Neovim, Zellij,
Alacritty. Cada pasta da raiz é um pacote do GNU Stow ligado no `$HOME`, sem framework em volta. No WSL os mesmos
pacotes entram sem o desktop.

## Máquina nova

```bash
git clone https://github.com/oornnery/dotfiles ~/dotfiles
cd ~/dotfiles && ./install.sh
```

O `install.sh` instala os pacotes, cria os links, as pastas da home, aplica o primeiro tema, troca o shell para zsh e
sobe os serviços. Cada etapa pode rodar de novo e também sozinha, como em `./install.sh links`. O Stow liga arquivo
por arquivo, então o que os programas gravam em tempo de execução nunca cai no repositório.

## No dia a dia

O `dots` é a porta de entrada, com um arquivo por subcomando: `pull` puxa o repositório, aplica o que mudou e
recarrega; `status` mostra o que falta commitar ou enviar; os outros editam, ligam, testam, atualizam, abrem a
documentação ou a lista de atalhos. O `theme <nome>` recolore terminal, shell, editores e desktop a partir de 24
paletas, e cada atalho, comando e script está documentado em `docs/`, com busca também por um menu do desktop.

O repositório guarda ainda o lado do Windows (PowerShell, Windows Terminal, GlazeWM, YASB, pacotes do winget) e a
configuração dos meus agentes de IA: Claude Code, opencode e skills compartilhadas.

## Limites

Por enquanto só Arch; suporte a Debian está na lista de pendências. As configurações do desktop pressupõem Hyprland e
Noctalia. Um script de teste roda shellcheck, actionlint, stow e as checagens de shell e Lua num contêiner Arch a cada
push; as checagens de WSL e do desktop rodam só na minha máquina.
