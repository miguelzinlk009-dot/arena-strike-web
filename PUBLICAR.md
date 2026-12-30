# Publicar o Arena Strike e jogar com amigos

Tudo de graça, em uns passos no navegador. Você precisa de contas no GitHub, na Upstash (guarda o progresso) e no Render (roda o jogo).
Os nomes dos botões podem mudar um pouco com o tempo.

## 1. Banco de dados (Upstash)
1. Entre em https://upstash.com e crie um banco **Redis** no plano gratuito.
2. Na página do banco, na parte **REST API**, copie `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`.
   O token é uma senha: cole só no Render, nunca no GitHub.

## 2. Código (GitHub)
1. Crie um repositório novo (pode ser privado).
2. Use "uploading an existing file" e envie o **conteúdo** da pasta `arena-strike` (o `package.json` precisa ficar na raiz).

## 3. Hospedagem (Render)
1. Em https://render.com escolha **New > Blueprint** e selecione o repositório.
2. Cole os dois valores da Upstash quando o Render pedir e confirme.
3. No fim do processo aparece o endereço do jogo, algo como `https://arena-strike-xxxx.onrender.com`. **Esse é o seu link público.**

Confira nos registros (Logs) a linha `contas em Upstash`. Se aparecer `contas em arquivo`, as variáveis não foram preenchidas e o progresso será perdido quando o servidor reiniciar.

## Compartilhar
- Mande o link para quem quiser. Funciona no Chrome do Android e no computador.
- Para jogar juntos: **Criar sala com amigos > Criar sala > Convidar pelo WhatsApp**. O convite já leva o código.
- O amigo abre o link, digita o nome e toca em **Entrar na sala**. O anfitrião toca em **Iniciar partida** (2 a 8 jogadores).
- Para o progresso dele ficar salvo, ele cria uma conta em **Entrar / criar conta** antes de entrar.

## Limites do plano gratuito
- Depois de 15 minutos sem uso o servidor dorme; o primeiro acesso seguinte leva cerca de 1 minuto.
- Salas abertas somem quando o servidor reinicia (as contas continuam, com a Upstash).
- Use uma única instância: as salas e as sessões ficam na memória do servidor.

## Testar no seu computador
Node.js 18 ou superior: `npm install`, `npm start`, abra http://localhost:8000.
No celular, na mesma rede Wi-Fi: `http://IP-DO-COMPUTADOR:8000`. As contas ficam em `dados/accounts.json`.
