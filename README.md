# ABAP Tycoon — From Dev to CEO

**Code. Debug. Transport. Evolve.** · EpikoLabs · v0.1.0

Jogo web de gerenciamento de carreira no universo ABAP. Comece como estagiário em um home office e chegue a ABAP Sênior II.
Jogo independente, sem afiliação com a SAP SE.

## Jogar agora

Abra `dist/index.html` no navegador. É um único arquivo, sem backend e sem dependências externas.

## Desenvolvimento

Requer Node 22+.

```bash
npm install
npm run dev        # http://localhost:5173 (recompila a cada recarga)
npm test           # testes dos motores (node:test via tsx)
npm run balance    # jogador automático: mede o ritmo das promoções
npm run typecheck
npm run build      # gera dist/index.html
```

## Publicação

Produção: https://abap.epikolabs.com.br (versão em `/version.txt`). Cada push na `main` roda os testes e, se passarem,
publica pelo runner self-hosted do Ubuntu de casa (`.github/workflows/ci-deploy.yml`). Para refazer ou voltar uma versão,
use "Run workflow" na aba Actions escolhendo a branch/tag.

O ranking geral (`/api/ranking`, em [scripts/ranking.mjs](scripts/ranking.mjs)) guarda uma entrada por carreira em
`ranking.json`, ao lado do site no servidor, e o deploy não mexe nele. A ordem é cargo mais alto e, no empate, menos dias de carreira.
Aberto como arquivo local (`file://`), o jogo funciona, mas sem ranking. No `npm run dev` o ranking fica em `.dev-ranking.json`.

Estatísticas de uso ([scripts/analytics.mjs](scripts/analytics.mjs)): o jogo envia `open`, `new`, `level` e `play`
(a cada 5 min jogados) para `/api/event`. O servidor guarda só contagens por dia em `analytics.json`, sem cookies, sem IP e
sem identificador; visitantes únicos usam um hash com sal diário que fica só na memória. Respeita "Não rastrear"/GPC e a
opção em Configurações. Para ver: `/api/stats?key=<STATS_KEY>` (texto) ou `&format=json`, com `&days=N`.

Copie `dist/index.html` para qualquer hospedagem estática (Nginx, Apache, GitHub Pages, Netlify, S3).
O save fica no LocalStorage, vinculado ao endereço: ao mudar de domínio, exporte e importe o JSON em Configurações.

## Como jogar

1. Aceite um chamado, trabalhe, escolha o teste e transporte: DEV → QAS → UAT → PRD.
2. Cuide de energia e estresse. Estude, compre equipamentos, faça certificações.
3. Peça promoção em **Carreira**. Objetivo: ABAP Sênior II.

Atalhos: espaço (pausa), 1–4 (1x–8x), Esc (fecha painéis). O tempo para enquanto um painel, evento ou desafio está aberto.

## Arquitetura

```
src/
├── config/balance.ts   todas as constantes de balanceamento gerais
├── data/               conteúdo: chamados, eventos, habilidades, equipamentos, conquistas, carreira, desafios
├── engine/             simulação pura (sem DOM nem React): tempo, economia, chamados, eventos, progressão, tutorial
├── game/               renderização do escritório e do personagem em Canvas 2D
├── components/         interface React
├── store/              store e relógio central (única porta de escrita no estado)
├── services/           persistência (versionada, validada, migrável) e áudio
├── i18n/ · types/ · utils/ · tests/
```

- `tick(estado, minutos)` avança em passos de 10 minutos virtuais; o sorteio usa semente guardada no save.
- A cena recebe só um retrato do estado (`SceneView`), então o renderizador pode ser trocado.
- Novo chamado, evento, habilidade ou equipamento: acrescente dados em `src/data/`. Um **equipamento** novo também precisa de desenho em `office-scene.ts` e ícone na loja; uma habilidade precisa de pré-requisitos válidos.
- Preços de equipamentos, requisitos de carreira e certificações ficam em `src/data/`.

## Decisões técnicas (diferenças em relação à especificação)

O ambiente em que a v0.1 foi construída não permitia instalar pacotes. Substituições:

| Pedido | Usado | Para migrar |
|---|---|---|
| Vite | esbuild + compilador do Tailwind (`scripts/build.mjs`) | adicionar `index.html` e `vite.config.ts` |
| Phaser.js | renderizador isométrico próprio em Canvas | reescrever `src/game/` como cena Phaser |
| Zustand | `store/create-store.ts` (mesma ideia) | trocar pela `create` do Zustand |
| Vitest | `node:test` + `tsx` | trocar imports de teste |
| Lucide | ícones Lucide via `react-icons/lu` | trocar imports por `lucide-react` |

Não há `package-lock.json`: ele é criado no primeiro `npm install`. A checagem de tipos do motor passou em modo estrito;
a interface foi conferida sem `@types/react` (indisponível), portanto rode `npm run typecheck` após instalar.

## Balanceamento

Medido com o jogador automático (decisões quase ótimas, sem pausas): primeira entrega em menos de 1 min, primeira promoção
por volta de 5–6 min e Sênior II em cerca de 31–33 min a 1x. Pessoas tendem a levar mais tempo; ajuste após testes reais.

## Limitações da v0.1

- Cargos acima de Sênior II aparecem como “em breve”.
- Um chamado ativo por vez.
- Layout pensado para desktop.
- Música e sons são sintetizados e simples.

## Roadmap

Contratação e equipes, consultoria própria, projetos internacionais, concorrência, escritórios maiores, outsourcing,
especialização por módulo, IA no desenvolvimento, rankings online, desafios diários, sandbox, backend (FastAPI + PostgreSQL +
autenticação), multiplayer assíncrono, mercado de ações fictício e expansões. Para o backend, o ponto de entrada é
`services/save.ts` (o save já é um JSON versionado).

## Créditos e licenças

Arte, música e efeitos: originais, gerados por código. React (MIT), Tailwind CSS (MIT), react-icons (MIT) com ícones
Lucide (ISC), fonte Poppins (SIL Open Font License 1.1, em `src/assets/fonts/`).
