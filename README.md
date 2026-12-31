# Mistério da Virada

Aplicativo de mini-jogos interativos para festa de Ano Novo, otimizado para celular e pronto para funcionar offline (PWA e APK Android).

## Jogos incluídos

- **Murder Mystery** — Xerife, Impostor e Inocentes na vida real com missões, botão de emergência, votação aberta/secreta e som de revelação igual para todos.
- **Construtor de Parkour** — editor por tempo com blocos, plataformas móveis horizontais e verticais, espinhos, torretas, gelo, ventiladores giráveis, checkpoint obrigatório, detector físico de possibilidade e controle estilo Game Boy (apenas direcional lateral + botão **A** para pular).
- **O que é isso?** — descreva coisas e jogos famosos (como Roblox e Minecraft) com tempo de 2 a 9 minutos e troca de imagem.
- **Disco de Sons** — jogo de memória musical com toques, arraste com rastro luminoso e ranking.
- **Modo RPG** — Mestre, turnos automáticos, dado D12 animado, diário automático e editor completo de personagens.
- **Correr Atrás de Cores** — Juiz, exclusão de cores indisponíveis e controle para não repetir itens.
- **Jogo da Velha** — Rei da Mesa até 10 pontos.
- **Caça às Formas** — sorteio sem repetição com cronômetro e sino de dicas.

## Gerar e baixar o APK no GitHub Releases

Este repositório já inclui uma automação do **GitHub Actions** (`.github/workflows/android-apk.yml`):

1. Sincronize / envie o código para o GitHub na branch `main`.
2. Abra a aba **Actions** no seu repositório para acompanhar a geração automática do APK (~2–3 minutos).
3. Quando terminar, vá em **Releases** e baixe `misterio-da-virada.apk`.
4. No celular Android, abra o arquivo baixado e permita instalar apps de fontes desconhecidas.

Você também pode disparar a geração manualmente a qualquer momento em **Actions → Build Android APK & Release → Run workflow**.
