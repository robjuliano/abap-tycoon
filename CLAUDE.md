# ABAP Tycoon

Jogo web de carreira ABAP (React 19 + TypeScript + Canvas 2D), gerado como um único `dist/index.html`.
Produção: https://abap.epikolabs.com.br — cada push na `main` que passa nos testes vai ao ar sozinho.

## Comandos

- `npm test` — testes dos motores e do ranking (node:test via tsx). Precisam passar.
- `npm run typecheck` — precisa passar.
- `npm run balance` — jogador automático: mede em que dia cada cargo é alcançado. Use para provar mudanças de balanceamento (antes e depois).
- `npm run build` — gera `dist/index.html`.

## Regras do projeto

- O motor (`src/engine/`) é puro: sem DOM, sem React, sem `Math.random` (use `src/utils/rng.ts`, que segue a semente). Toda escrita no estado passa por `act()` ou `tick()` em `src/store/game-store.ts`.
- Todo texto visível é bilíngue: `L = [português, inglês]`, os dois sempre preenchidos. Português do Brasil com acentos corretos.
- Constantes de balanceamento ficam em `src/config/balance.ts`; conteúdo (chamados, eventos, habilidades, desafios, conquistas) em `src/data/`.
- Mudou o formato de `GameState`? Suba `SAVE_VERSION` e escreva a migração em `src/services/save.ts`. Saves de jogadores nunca podem quebrar.
- O ranking (`scripts/ranking.mjs`, `scripts/serve.mjs`) é o servidor de produção: não mude o formato do `ranking.json` sem migração.
- O jogo é independente, sem afiliação com a SAP SE (o aviso fica na tela Como jogar). O conteúdo busca ser fiel à vida real de um dev ABAP, com estes limites:
  - Pode: nomes técnicos de uso comum como referência (ABAP, CDS, RAP, EML, AMDP, OData, Fiori, BTP, S/4HANA, ECC, ATC, ABAP Cloud, clean core), transações e comandos da linguagem.
  - Não pode: logos, cores ou identidade visual da SAP; nomes ou códigos oficiais de certificações (como C_ABAPD); trechos copiados de documentação, cursos, provas ou notícias oficiais; sugerir parceria ou endosso.
  - Certificações do jogo têm nomes próprios (ex.: "Desenvolvedor ABAP Associado") e questões originais. Notícias do mercado são parafraseadas, nunca copiadas.

## Como entregar

- Mudanças pequenas e focadas, uma por PR, com testes novos quando houver lógica nova.
- Não mexa em `.github/workflows/` nem em `CLAUDE.md`, a menos que o pedido seja exatamente isso.
- Na descrição do PR: o que mudou, por quê, e a evidência (saída de `npm test` e, se for balanceamento, o antes/depois de `npm run balance`).
