# Revisão final contra a especificação

Revisão baseada em `spec.txt`, nos testes atuais e em inspeção do código. “Implementado” descreve o código presente; “verificado” indica que existe teste automatizado nesta rodada. Itens que exigem navegador ou aparelho real ficam registrados como pendência.

## Requisitos funcionais

| Requisito                                                      | Evidência                                                                                                                                                                                | Estado                                                                              |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| RF01 — Kanban, duas colunas, filtros, ordenação e movimentação | `KanbanPage`, consultas de domínio e layout medido entre 320 e 1280 px. Os botões acessíveis de estado foram testados; drag desktop e gesto mobile ainda não foram testados em aparelho. | Implementado; interação por arraste pendente de validação real.                     |
| RF02 — Cadastro e validações                                   | `TaskForm`, `validation.ts`, testes de limites e fluxo de criação ponta a ponta.                                                                                                         | Verificado.                                                                         |
| RF03 — Edição                                                  | `taskCommands.ts` e fluxo de edição ponta a ponta.                                                                                                                                       | Verificado.                                                                         |
| RF04 — Exclusão com confirmação                                | `ConfirmDialog` e fluxo de exclusão ponta a ponta.                                                                                                                                       | Verificado.                                                                         |
| RF05 — Conclusão e reabertura sem alterar data/hora            | `taskCommands.ts`, testes unitários e botões no fluxo ponta a ponta. Gesto e drag ainda pendentes de validação em dispositivo.                                                           | Verificado por ação acessível; gestos pendentes.                                    |
| RF06 — Visão Hoje                                              | `TodayPage`, lista diária ordenada, estado vazio, status e ações; exercitado no navegador automatizado.                                                                                  | Verificado parcialmente por fluxo ponta a ponta.                                    |
| RF07 — Navegação entre datas e seletor independente no Kanban  | Navegação civil e seletores presentes em `TodayPage` e `KanbanPage`.                                                                                                                     | Implementado; navegação de datas ainda sem teste ponta a ponta dedicado.            |
| RF08 — Persistência local/offline                              | Repositório IndexedDB, testes de reabertura e fluxo CRUD após desligar a rede no Edge.                                                                                                   | Verificado no Edge; demais navegadores pendentes.                                   |
| RF09 — Exportação/restauração de backup                        | Parser, validação, resumo, mesclagem transacional, testes de integração e exportação/prévia/cancelamento no Edge.                                                                        | Verificado; confirmação visual da restauração não tem teste ponta a ponta dedicado. |
| RF10 — PWA/offline                                             | Manifesto, Service Worker, precache de produção e navegação/CRUD offline no Edge.                                                                                                        | Verificado no Edge; instalação real e navegadores móveis pendentes.                 |

## Requisitos não funcionais e regras

| Área                                                                                                                                                                           | Evidência                                                                                                                                                 | Estado                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| RNF01 — Mobile-first, tema escuro, contraste e controles acessíveis                                                                                                            | Tema e duas colunas verificados; teclado, foco inicial e nomes de botões verificados. A checagem não substitui leitor de tela nem aparelho de toque real. | Parcial; leitor de tela e toque pendentes.                                               |
| RNF02 — Desempenho e sem chamadas externas normais                                                                                                                             | JavaScript de produção: 79,71 KiB gzip. Inspeção de `src`, `public` e `index.html` sem analytics nem chamadas externas.                                   | Verificado por inspeção/build.                                                           |
| RNF03 — Custo                                                                                                                                                                  | Sem servidor, API ou serviço pago exigido para o funcionamento local. A conta/plano da plataforma de hospedagem depende da escolha do usuário.            | Implementado sem serviço pago obrigatório.                                               |
| RNF04 — Privacidade                                                                                                                                                            | Tarefas persistidas no IndexedDB e arquivos de backup no dispositivo escolhido pelo usuário; nenhuma conta ou telemetria no código.                       | Verificado por inspeção.                                                                 |
| RN01–RN09 — campos obrigatórios, data única, status sem mudar horário, ordenação, empates, concluídas visíveis, atraso preservado, persistência imediata e estado inicial TODO | Cobertos por regras em `src/domain/task`, comandos, consultas e testes unitários/de integração.                                                           | Verificado em código/testes; testes de datas visuais adicionais permanecem recomendados. |

## Critérios de aceite

| Critério                      | Evidência/estado                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA01 — Cadastro               | Criação e estado inicial A fazer: teste ponta a ponta. Verificado.                                                                                         |
| CA02 — Visão diária           | Tarefa do dia aparece em Hoje: teste ponta a ponta. Verificado.                                                                                            |
| CA03 — Ordenação              | Ordenação crescente e empates: testes de domínio. Verificado por unidade.                                                                                  |
| CA04 — Navegação de data      | Controles e aritmética civil implementados; falta teste de interface dedicado. Implementado, não verificado ponta a ponta.                                 |
| CA05 — Persistência           | IndexedDB reaberto no teste de integração; reload offline preserva tarefa no Edge. Verificado.                                                             |
| CA06 — Offline                | CRUD completo após reload offline no Edge. Verificado no Edge.                                                                                             |
| CA07 — Tema/responsividade    | Tema escuro e overflow ausente verificados em larguras 320, 360, 375, 768 e 1280 px. Verificado nesses viewports.                                          |
| CA08 — Conclusão e reabertura | Ações por botão verificadas em Hoje/Kanban; drag e gesto físico pendentes. Parcial.                                                                        |
| CA09 — Backup                 | Exportação ponta a ponta; parse, validação, resumo e transação cobertos em integração; cancelamento da prévia testado. Confirmação ponta a ponta pendente. |
| CA10 — Instalação             | Manifesto e ícones existem; falta instalar em Android Chrome/iOS Safari e validar em origem HTTPS publicada. Parcial.                                      |
| CA11 — Kanban mobile          | Duas colunas lado a lado sem overflow nos viewports medidos. Verificado.                                                                                   |
| CA12 — Filtros Kanban         | Hoje, semana, todas e data específica exercitados; filtros de domínio também têm testes. Verificado.                                                       |

## Entrega e operação

- `README.md` documenta requisitos, instalação, scripts, problemas comuns, backup e armazenamento local.
- `vercel.json` define build, saída `dist` e rewrite SPA para abrir rotas diretamente.
- Build local e preview passam; ainda não foi feito deploy em uma conta Vercel. HTTPS, rotas profundas e Service Worker precisam ser confirmados no preview de produção publicado.
- `npm run build`, `npm test` (16 testes), `npm run lint`, `npm run test:e2e` (4 cenários no Edge) e `npm audit` passaram durante a revisão.

## Pendências antes do marco de entrega

1. Publicar um preview Vercel e verificar `/hoje`, `/kanban`, HTTPS e funcionamento offline depois da primeira visita.
2. Testar instalação, toque/gestos e leitor de tela em aparelhos e navegadores móveis-alvo.
3. Completar teste ponta a ponta de navegação entre datas, drag desktop e confirmação de restauração.

As rotas SPA seguem a configuração indicada pela [documentação Vercel para Vite](https://vercel.com/docs/frameworks/frontend/vite) e [rewrites](https://vercel.com/docs/routing/rewrites).
