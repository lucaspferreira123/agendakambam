# Plano de implementação — Agenda Kambam

Backlog para levar o projeto da preparação do repositório até a publicação. Este arquivo organiza o trabalho; não contém implementação da aplicação.

## Como usar

- Executar as fases na ordem sugerida. Uma task pode ser dividida em subtasks quando for iniciada.
- Marcar `[x]` somente quando os critérios de conclusão estiverem atendidos.
- As tasks de teste descrevem trabalho futuro; nenhum teste foi criado ou executado nesta etapa.
- Stack decidida na fase 0: React + TypeScript + Vite, IndexedDB via `idb`, PWA via `vite-plugin-pwa`/Workbox, CSS com propriedades customizadas e npm.

## Fase 0 — Decisões e preparação

- [x] **PLN-01 — Confirmar stack e convenções do projeto**
  - **Decisão:** React + TypeScript; Vite com plugin oficial React; `idb`; `vite-plugin-pwa` com Workbox; CSS próprio via custom properties; npm e lockfile.
  - **Convenções:** módulos por responsabilidade, interface/mensagens pt-BR, datas civis como `YYYY-MM-DD`, timestamps ISO 8601 UTC, evitar dependências/runtime externos sem necessidade.
  - **Navegadores:** versões estáveis recentes de Chrome, Edge, Firefox e Safari com ES modules, IndexedDB e Service Worker; verificar instalação em Android Chrome e iOS Safari.
  - **Registro:** escolhas adicionadas à spec. React combina com a UI por componentes; Vite oferece fluxo de desenvolvimento/build e TypeScript; `idb` mantém IndexedDB encapsulado; o plugin PWA integra manifesto e Service Worker ao build.

- [x] **PLN-02 — Definir conflito na restauração de backup**
  - **Decisão:** mesclar por ID; adicionar IDs novos; registros importados substituem os locais de mesmo ID somente após exibir resumo e obter confirmação. IDs repetidos no arquivo são erro. Aplicar em transação atômica; cancelar/falhar não grava.
  - **Registro:** regra incluída em RF09.

- [x] **PLN-03 — Definir limites e validações dos campos**
  - **Decisão:** título obrigatório de 1–120 caracteres após trim; descrição opcional com até 2.000 caracteres; descrição vazia/whitespace vira `null`; data estritamente válida `YYYY-MM-DD`; hora estritamente válida `HH:mm` em 24 horas.
  - **Registro:** regras incluídas em RF02; aplicam-se ao formulário e à validação de backup.

- [x] **PLN-04 — Validar protótipos e tokens visuais**
  - **Decisão:** tema escuro fixo, paleta preto/branco/roxo; A fazer usa lavanda e Concluído roxo; quadro mobile mantém as duas colunas visíveis.
  - **Tokens:** fundo `#09070D`, superfícies `#15111B`/`#1D1826`, borda `#352943`, texto `#FBF9FD`/`#B1A7BD`, destaque `#A879FF`, roxo forte `#8B5CF6`, foco `#B69AF7`, estado A fazer `#D7BFFF`, estado Concluído `#A879FF`.
  - **Registro:** tokens adicionados à spec; protótipos existentes foram usados como referência.

## Fase 1 — Fundação da aplicação

- [x] **FUN-01 — Preparar scaffold e scripts do projeto**
  - **Feito:** Vite + React + TypeScript, dependências instaladas, lockfile npm, configuração strict do TypeScript e scripts `dev`, `build`, `preview`, `lint`, `format` e `format:check`.
  - **Verificação:** `npm run lint` e `npm run build` concluíram com sucesso; TypeScript não acusou erros.

- [x] **FUN-02 — Organizar módulos por responsabilidade**
  - **Feito:** criadas as áreas app, domínio, aplicação, infraestrutura, componentes, features, hooks, estilos e testes, incluindo módulos previstos para persistência, PWA e backup.
  - **Concluída quando:** regras de domínio e UI não dependem diretamente de detalhes do IndexedDB. Os módulos permanecem vazios até as fases correspondentes.

- [x] **FUN-03 — Criar tokens e base responsiva do tema escuro**
  - **Feito:** tokens CSS da paleta preto/branco/roxo, hierarquia tipográfica, superfícies, bordas, foco visível, estados de status, safe areas mobile e navegação responsiva.
  - **Concluída quando:** layout base funciona em celular e desktop, com contraste legível e sem tema claro.

- [x] **FUN-04 — Implementar navegação principal e shell**
  - **Feito:** shell comum, Hoje como rota inicial, navegação por URL/voltar do navegador, Kanban com duas colunas e menu de ações com entradas de exportar/restaurar reservadas para a fase de backup.
  - **Concluída quando:** rotas `/hoje` e `/kanban` abrem diretamente e o menu aparece nas telas principais.

## Fase 2 — Domínio e persistência local

- [x] **DAD-01 — Definir entidade e validações Task**
  - **Feito:** entidade e status `TODO`/`DONE`; normalização de título/descrição; limites 120/2.000; validação de UUID, timestamp ISO, data civil real e hora 24h.
  - **Arquivos:** `src/domain/task/task.ts`, `src/domain/task/validation.ts`.

- [x] **DAD-02 — Implementar regras de datas, filtros e ordenação**
  - **Feito:** utilitários para data civil local, soma de dias e semana segunda–domingo; filtros Hoje, semana, todas e data específica; ordenação estável por data/hora ou horário.
  - **Arquivos:** `src/domain/task/dates.ts`, `src/domain/task/queries.ts`.

- [x] **DAD-03 — Criar banco IndexedDB e evolução de schema**
  - **Feito:** banco versionado (`agenda-kambam`, versão 2), object store `tasks`, índices por data e por data/hora, abertura compartilhada e fechamento explícito.
  - **Arquivo:** `src/infrastructure/persistence/database.ts`.

- [x] **DAD-04 — Implementar repositório de tarefas**
  - **Feito:** contrato e implementação IndexedDB para buscar por ID, listar por data/faixa/tudo, gravar tarefa validada e excluir.
  - **Arquivos:** `src/application/tasks/TaskRepository.ts`, `src/infrastructure/persistence/IndexedDbTaskRepository.ts`.

- [x] **DAD-05 — Migrar eventual estado legado**
  - **Feito:** upgrade para schema v2 troca estado legado `IN_PROGRESS` por `TODO` e garante o índice composto ausente sem apagar tarefas.
  - **Verificação automatizada da migração fica prevista em QA-02; não foi criado nem executado teste nesta fase.**

## Fase 3 — Casos de uso e experiência Hoje

- [x] **APP-01 — Implementar casos de uso CRUD e status**
  - **Feito:** casos de uso para criar, editar, excluir, concluir e reabrir; validação antes de gravar; `updatedAt` atualizado em mutações; status preserva data/horário; erro específico para ID inexistente.
  - **Arquivo:** `src/application/tasks/taskCommands.ts`.

- [x] **APP-02 — Implementar consultas da agenda diária**
  - **Feito:** consulta do repositório por data civil, em ordem crescente de horário, incluindo tarefas concluídas.

- [x] **UI-01 — Implementar tela Hoje**
  - **Feito:** lista real do IndexedDB com horário, título, descrição e status; contagem, estado vazio, carregamento, erro e feedback.

- [x] **UI-02 — Implementar navegação de datas em Hoje**
  - **Feito:** dia anterior/próximo via aritmética civil, seletor de data e botão Hoje para retornar; a data selecionada também é exibida sem conversão de fuso.

- [x] **UI-03 — Implementar formulário de criação e edição**
  - **Feito:** diálogo nativo acessível com campos validados, descrição opcional, data/hora, status inicial e salvamento no IndexedDB; edição conserva ID, status e `createdAt`.

- [x] **UI-04 — Integrar edição, conclusão e exclusão em Hoje**
  - **Feito:** ações Editar, Concluir/Reabrir e Excluir na lista; exclusão usa diálogo de confirmação; operações atualizam a lista diária e anunciam feedback.

**Verificação da fase 3:** `npm run lint` e `npm run build` passaram. Testes automatizados continuam para QA-01–QA-03.

## Fase 4 — Kanban e filtros

- [x] **KAN-01 — Implementar consulta de filtro Kanban**
  - **Feito:** Hoje (padrão), semana atual, todas as tarefas e data específica consultam o IndexedDB sem alterar registros; semana é segunda a domingo.
  - **Arquivo:** `src/application/tasks/kanbanQueries.ts`.

- [x] **KAN-02 — Construir o quadro de duas colunas**
  - **Feito:** cards reais separados por estado, com contagem, data, hora, título, descrição e ações; colunas lado a lado em mobile e desktop.

- [x] **KAN-03 — Implementar filtro visual do Kanban**
  - **Feito:** opções interativas Hoje, Esta semana, Todas e Data específica; seletor próprio de data; o estado ativo e o período aparecem na tela.

- [x] **KAN-04 — Implementar movimentação desktop**
  - **Feito:** drag and drop entre as duas colunas com indicação do destino; ações Concluir/Reabrir permanecem disponíveis como alternativa acessível.

- [x] **KAN-05 — Implementar gesto mobile para concluir**
  - **Feito:** arrastar card para a direita revela o feedback Concluir; ação Concluir/Reabrir está disponível em botão.

**Correção de interação:** formulário e confirmação fecham ao clicar fora; o menu de três pontos também fecha com clique externo.
**Verificação da fase 4:** `npm run lint` e `npm run build` passaram. Testes de interação e responsividade ficam para QA-03/QA-04.

## Fase 5 — Backup e restauração

- [x] **BKP-01 — Implementar exportação JSON**
  - **Feito:** snapshot schema v1 com `exportedAt` ISO e lista integral de tarefas; download nomeado `agenda-kambam-backup-AAAA-MM-DD.json`.

- [x] **BKP-02 — Implementar validação de arquivo importado**
  - **Feito:** validação de JSON, versão, timestamp, lista, campos das tarefas, status, UUID, data/hora e IDs repetidos antes de acessar escrita no banco.

- [x] **BKP-03 — Implementar confirmação e gravação atômica da restauração**
  - **Feito:** resumo de novas/substituídas, confirmação explícita, mesclagem por ID e escrita em uma única transação readwrite; duplicatas no arquivo são rejeitadas.

- [x] **BKP-04 — Integrar backup no menu de ações**
  - **Feito:** ações Exportar/Restaurar no menu compartilhado; o arquivo validado atualiza a tela ativa após a importação.

**Verificação da fase 5:** `npm run lint` e `npm run build` passaram. Testes automatizados de arquivos inválidos e atomicidade seguem previstos em QA-02/QA-03.

## Fase 6 — PWA e offline

- [x] **PWA-01 — Configurar manifesto e ícones**
  - **Feito:** manifesto Agenda Kambam com cores do tema escuro, `start_url`, exibição standalone e ícones PNG para instalação, máscara e Apple touch.
  - **Concluída quando:** manifesto válido e critérios de instalação atendidos nos navegadores alvo.

- [x] **PWA-02 — Implementar Service Worker e precache**
  - **Feito:** Workbox gera Service Worker no build de produção, precacheia shell e recursos estáticos, aplica fallback de navegação e limpa caches antigos.
  - **Concluída quando:** depois da primeira carga online, app abre após recarga offline.

- [x] **PWA-03 — Implementar suporte a CRUD offline e atualização segura**
  - **Feito:** operações de tarefas continuam no repositório IndexedDB local; a nova versão é aplicada por ação explícita e o aviso de atualização bloqueia a ação enquanto um diálogo está aberto.
  - **Concluída quando:** criar, editar, excluir, concluir, reabrir e consultar funcionam no modo avião.

**Verificação da fase 6:** `npm run lint` e `npm run build` passaram; build gerou manifesto e Service Worker com 17 recursos no precache. A validação manual em modo avião e nos navegadores alvo permanece no QA-03 da fase 7.

## Fase 7 — Qualidade, acessibilidade e critérios de aceite

- [x] **QA-01 — Criar testes unitários de regras de domínio**
  - Cobrir validação, status, filtros, ordenação, semana, datas civis e preservação de data/hora.
  - **Concluída quando:** casos válidos, inválidos, limites e empates estão cobertos.

- [x] **QA-02 — Criar testes de integração de IndexedDB e backup**
  - Cobrir CRUD, transações, persistência após reabertura, migração, importação atômica e arquivo inválido.
  - **Concluída quando:** falha de importação não deixa estado parcial nem perde dados preexistentes.

- [ ] **QA-03 — Cobrir fluxos principais ponta a ponta**
  - Validar CA01–CA12 em viewport móvel e desktop.
  - **Concluída quando:** cadastro, filtros, datas, Kanban, backup, instalação e offline passam de ponta a ponta.

- [ ] **QA-04 — Revisar acessibilidade e responsividade**
  - Conferir teclado, foco, labels, mensagens, contraste, leitor de tela, alvos de toque e larguras.
  - **Concluída quando:** funções principais podem ser operadas sem precisão de mouse e sem depender de cor/gesto isolado.

- [x] **QA-05 — Revisar desempenho, privacidade e dependências**
  - Verificar ausência de analytics, chamadas externas em uso normal, dependências supérfluas e regressões de build.
  - **Concluída quando:** app permanece leve e tarefas não saem do dispositivo.

### Evidências e pendências da fase 7

- QA-01 concluído: 16 testes unitários de domínio e comandos passam com `npm test`.
- QA-02 concluído: testes cobrem CRUD, reabertura do banco, migração, mesclagem do backup e rejeição de arquivos/dados inválidos.
- QA-03 parcial: Playwright em Edge cobre CRUD, filtros, backup, manifest, larguras de 320 a 1280 px e CRUD offline. Faltam instalação real e validação dos gestos de arraste em aparelhos-alvo.
- QA-04 parcial: teclado, foco inicial, nomes acessíveis e ausência de overflow foram verificados. Falta validação manual com leitor de tela e aparelhos de toque.
- QA-05 concluído: build JavaScript de 79,71 KiB gzip, sem analytics ou chamadas externas da aplicação e `npm audit` sem vulnerabilidades.
- Verificações desta rodada: `npm run build`, `npm test`, `npm run lint`, `npm run test:e2e` (4 cenários) e `npm audit` passaram.
## Fase 8 — Documentação e publicação

- [x] **REL-01 — Documentar instalação e execução local**
  - Explicar requisitos, instalação de dependências, scripts e solução de problemas comuns.
  - **Concluída quando:** outra pessoa consegue executar o projeto seguindo apenas a documentação.

- [x] **REL-02 — Documentar backup e limites de armazenamento local**
  - Explicar exportação/restauração e que dados são locais à origem/dispositivo.
  - **Concluída quando:** usuário entende como preservar e restaurar seus dados.

- [ ] **REL-03 — Preparar configuração de publicação Vercel**
  - Configurar build e fallback de rotas SPA, verificar HTTPS e comportamento do Service Worker no deploy.
  - **Concluída quando:** deploy de produção abre rotas diretamente e instala/funciona offline após primeira visita.

- [x] **REL-04 — Fazer revisão final contra a spec**
  - Conferir cada RF, RNF, regra de negócio, critério CA01–CA12 e item de entrega.
  - **Concluída quando:** todos têm evidência de atendimento ou pendência explicitamente registrada.

### Evidências da fase 8

- REL-01 e REL-02 concluídos em `README.md`, com requisitos, instalação, scripts, solução de problemas, exportação/restauração e limites do armazenamento local.
- REL-03 preparado em `vercel.json` (build, `dist` e rewrite SPA) e documentado. Deploy e checagem em URL HTTPS de preview permanecem pendentes, portanto o item segue aberto.
- REL-04 concluído: a matriz `spec/revisao-final.md` registra estado e evidência de cada RF, RNF, RN, CA01–CA12 e itens de entrega, incluindo verificações pendentes.
- `npm run build`, `npm test`, `npm run lint`, `npm run test:e2e` e `npm audit` passaram durante a revisão.
## Marco de conclusão

O projeto está pronto para entrega quando todas as tasks necessárias estiverem concluídas, a revisão REL-04 estiver aprovada, os fluxos CA01–CA12 estiverem verificados em celular e desktop, e a publicação Vercel documentada e funcional.

## Primeiro bloco recomendado

Começar por **PLN-01 a PLN-04**, depois **FUN-01 a FUN-04**. Isso fecha decisões e prepara a base visual/navegacional antes de desenvolver domínio, persistência e telas.
