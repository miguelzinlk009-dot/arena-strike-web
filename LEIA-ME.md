# Arena Strike v8

Para publicar e jogar com amigos, veja **PUBLICAR.md**. Para testar: `npm install` e `npm start`.
Abrir `index.html` direto também funciona, só no modo solo como convidado.

## Modos
- **Jogar solo:** contra 5 bots (todos contra todos, equipes 3x3 ou treino), com pontos, vitórias, derrotas e moedas.
- **Jogar online:** entrar por código, link ou lista de salas públicas.
- **Criar sala com amigos:** privada ou pública, todos contra todos (20 eliminações) ou equipes (30), 4 minutos.
  Mensagens rápidas: botão Chat ou tecla T e depois 1 a 8.

## Progresso
- Com conta: salvo no servidor, disponível em qualquer aparelho.
- Convidado: salvo só naquele navegador e não é transferido para a conta.

## O que o servidor valida
Online: cadência, pente, recarga, acertos, dano, vida, placar, armas desbloqueadas e respawn; a posição vem do aparelho, limitada por velocidade e paredes.
Solo: roda no aparelho; o servidor só aceita um resultado por partida e recusa números impossíveis. Alguém com conhecimento técnico ainda consegue trapacear no solo.

## Limitações
- Sem recuperação de senha.
- No online não há bots, barris explosivos, assistência de mira nem compensação de atraso.

## Arquivos
server.js, accounts.js, store.js (servidor) · online.js, account.js (cliente) · data.js (armas, mapa, recompensas) ·
game.js, gfx.js, chars.js, mats.js, v3.js, v4.js, v5.js, v7.js, menu.js (jogo)
