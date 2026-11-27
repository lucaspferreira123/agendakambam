# Análise e proposta — Agenda Kambam

## Resumo executivo

A especificação descreve uma agenda pessoal em formato Kanban, com foco mobile, sem conta, sem backend e com dados privados no dispositivo. A arquitetura deve ser local-first: a interface consulta e altera o IndexedDB como fonte persistente principal; o Service Worker guarda os recursos estáticos necessários para abrir a aplicação offline. Não há sincronização remota nem fila de operações de rede.

Decisões atuais: tema escuro fixo com paleta preta, branca e roxa; dois status (`TODO` e `DONE`); Kanban com as duas colunas sempre visíveis no mobile; filtro inicial Hoje, com opções Esta semana, Todas as tarefas e Data específica; conclusão por gesto lateral no card com alternativa acessível; sem tela de Configurações. O backup continua disponível no menu de ações das telas principais.

Sugestão para a primeira versão: TypeScript + React + Vite, IndexedDB com a biblioteca leve `idb`, e configuração de PWA com `vite-plugin-pwa`/Workbox. Isso oferece composição simples, tipagem para as regras e geração do manifesto/precaching, sem introduzir servidor ou serviço pago. As bibliotecas são recomendações, não requisitos da spec.

## Arquitetura do frontend

Separar a aplicação em quatro camadas com dependências apontando para o domínio:

1. **Apresentação** — páginas, componentes, navegação, formulários, acessibilidade e estados visuais. Não acessa IndexedDB diretamente.
2. **Aplicação** — casos de uso (`criar`, `editar`, `excluir`, `concluir/reabrir`, `listar por dia`, `exportar`, `importar`) e validação dos dados recebidos.
3. **Domínio** — tipos, estados possíveis, invariantes, ordenação e funções puras de negócio.
4. **Infraestrutura local** — repositório IndexedDB, serialização/validação de backup, relógio e integração PWA.

Um fluxo típico é `página → caso de uso → repositório → IndexedDB`; após sucesso, a página atualiza a lista e mostra confirmação. Carregar consultas do repositório e atualizar o estado visual somente após a transação ser concluída. Uma camada de estado simples com hooks/contexto é suficiente.

**Navegação:** Hoje como rota inicial e Kanban como segunda rota. Em telas pequenas, barra fixa inferior com áreas de toque grandes; em telas amplas, navegação lateral/topo. Backup/restauração fica num menu de ações compartilhado, sem rota de Configurações. Formulário de criar/editar é compartilhado por Hoje e Kanban.

## Estrutura de pastas proposta

```text
src/
  app/                 # bootstrap, rotas, providers e layout
  domain/
    task/              # Task, Status, validações e ordenação puras
  application/
    tasks/             # casos de uso e contratos de repositório
    backup/            # exportação, validação e importação
  infrastructure/
    persistence/       # IndexedDB, schema, migrações e repositório
    pwa/               # registro do service worker e estado de instalação
  components/
    ui/                # botões, campos, diálogos, badges e feedback
    task/              # TaskCard, TaskForm, StatusControl
  features/
    today/             # tela diária, seletor de data e lista
    kanban/            # duas colunas e gesto de conclusão
    backup/            # importação/exportação no menu de ações
  hooks/               # hooks de consulta e interação reutilizáveis
  styles/              # tokens preto/branco/roxo, reset e responsividade
  test/                # fixtures e utilitários de teste
public/
  icons/               # ícones PWA
```

## Telas e componentes necessários

### Hoje (tela inicial)

- `AppShell` / `MainNavigation`: navegação responsiva para Hoje e Kanban, além do menu de ações.
- `DateNavigator`: anterior, próximo, calendário e retorno a Hoje.
- `DaySummary`: nome/data selecionada e contagem de tarefas.
- `TaskList` + `TaskListItem`: lista cronológica com hora, título, descrição opcional e status.
- `StatusControl`: ação acessível para concluir/reabrir diretamente pela lista.
- `TaskFormScreen`: tela/painel de criação e edição compartilhado.
- `EmptyState`, `InlineFeedback` e `ConfirmDialog`: estados sem tarefas, salvamento e exclusão.

### Kanban

- `KanbanBoard`, duas `KanbanColumn` (A fazer e Concluído) e `TaskCard`.
- `KanbanFilter`: opções Hoje (padrão), Esta semana (segunda a domingo), Todas as tarefas e Data específica com seletor de data próprio. Mudar o filtro só consulta outro conjunto de cards, sem alterar tarefas.
- Desktop: drag and drop entre as colunas, com alternativa por controles acessíveis.
- Mobile: duas colunas compactas simultaneamente visíveis, sem abas e sem rolagem horizontal do quadro. O filtro fica acima das colunas.
- Gesto lateral no card de A fazer para concluir, com feedback visual e ação de botão como alternativa. Cards concluídos podem ser reabertos pelo controle acessível.
- `TaskCardMenu`: editar, excluir e concluir/reabrir.

### Criar e editar tarefa

- Formulário em tela própria ou painel de tela cheia no mobile: título, descrição opcional, data e hora; ações Salvar e Cancelar.
- Status inicial sempre A fazer. Edição reutiliza o formulário e permite excluir mediante confirmação.

### Backup

- `BackupPanel` e `RestorePanel` dentro do menu de ações global, disponível em Hoje e Kanban.
- Importação valida o arquivo inteiro, apresenta resumo e aplica em transação atômica. Política proposta para IDs existentes: mesclar por ID e substituir coincidências somente após confirmação.

## Modelo de dados

O modelo preserva os campos da especificação:

```ts
type TaskStatus = 'TODO' | 'DONE';

interface Task {
  id: string;            // UUID
  title: string;         // obrigatório, após trim não pode ser vazio
  description: string | null;
  date: string;          // data civil YYYY-MM-DD, não converter por fuso
  time: string;          // HH:mm, formato 24h
  status: TaskStatus;
  createdAt: string;     // timestamp ISO
  updatedAt: string;     // timestamp ISO
}
```

Validação do domínio normaliza título com trim (1–120 caracteres) e descrição com trim (máximo 2.000; vazia vira `null`). Valida datas civis reais sem parse automático do navegador e horários estritos de `00:00` a `23:59`.

**Índices IndexedDB:** chave primária `id`; índice `date`; opcionalmente índice composto `[date, time]`. Horários `HH:mm` ordenam corretamente como texto. Em empate, desempatar por `createdAt` e depois `id`. Tratar a data civil como string, evitando conversões de fuso.

O caso de uso de consulta do Kanban recebe filtro e data de referência. Hoje consulta uma data; Esta semana consulta segunda a domingo; Data específica consulta uma data escolhida; Todas as tarefas não restringe datas. Ordenar por data e hora nos intervalos, apenas por hora no dia.

## Persistência IndexedDB

- A base `agenda-kambam` está iniciada na versão 2, com object store `tasks`, índice por data e índice composto por data/hora.
- `TaskRepository` concentra `getById`, `listByDate`, `listAll`, `put` e `delete`; componentes não acessam transações diretamente.
- Criar/editar/concluir/reabrir/excluir são gravações imediatas em transações readwrite. `updatedAt` muda em qualquer mutação; criar define `createdAt` e `updatedAt` juntos.
- Concluir/reabrir altera apenas `status` e `updatedAt`, nunca data/hora.
- Importação valida o arquivo todo antes da transação e grava de forma atômica; falha não deixa gravação parcial.
- Exportação gera JSON versionado (`schemaVersion`, `exportedAt`, `tasks`). Importação valida versão, tipos, enum, UUID, datas e horários.
- Migrações incrementam `db.version`, preservando registros. A migração para versão 2 garante o índice composto e converte dados legados `IN_PROGRESS` para `TODO` sem remover tarefas; a execução automatizada desse upgrade está prevista no plano de QA.
- IndexedDB é por origem/navegador. Apagar os dados do navegador ou perder o dispositivo pode removê-los; backup JSON é a via de portabilidade.

## Estratégia offline e PWA

1. Servir a aplicação em HTTPS em produção (necessário para Service Worker fora de localhost).
2. Manifesto com nome, cores escuras, `start_url`, `display: standalone` e ícones adequados.
3. Service Worker pré-armazena shell, JS, CSS, fontes locais e ícones versionados. Evitar dependências externas em runtime.
4. Navegação offline usa fallback `index.html`; recursos estáticos usam cache versionado. Dados das tarefas ficam no IndexedDB, não no Cache API.
5. Consultas e mutações locais não dependem de `navigator.onLine`.
6. Aplicar novo shell em momento seguro e limpar caches antigos na ativação.
7. Validar primeira carga online seguida de modo avião, reinício do app instalado e atualização de versão. A instalação inicial requer a primeira abertura online.

## Plano de testes

### Unidade (domínio e casos de uso)

- Campos obrigatórios, trim do título, formatos de data/hora e status permitido.
- Ordenação por hora, empate estável, tarefas concluídas incluídas e filtro estrito pela data civil.
- Concluir/reabrir preserva data/hora e altera `updatedAt`.
- Importação rejeita estrutura inválida sem gravar; IDs duplicados seguem a política definida.

### Integração (IndexedDB e UI)

- Repositório: CRUD, índices, transações, persistência após reabrir conexão e migração de versão.
- Formulário: criar sem descrição, validação, editar, excluir com confirmação e feedback.
- Hoje: navegar datas, escolher calendário, retornar a Hoje, lista ordenada e estado vazio.
- Kanban: drag and drop desktop; gesto lateral e ação acessível mobile; estado salvo imediatamente.
- Filtros do Kanban: Hoje por padrão; semana de segunda a domingo; todas as datas; data escolhida independente da tela Hoje; trocar filtro não altera registros.
- Backup: exportação parseável, arquivo inválido sem alteração do banco e importação válida atômica.

### Ponta a ponta e qualidade

- Fluxos CA01–CA12 em viewport móvel e desktop.
- Primeira carga online, desconexão, recarga, CRUD e reabertura offline.
- Acessibilidade por teclado, foco de diálogo, labels, contraste, leitor de tela e alvos de toque.
- Testar fuso e mudança de data local para confirmar que `YYYY-MM-DD` não desloca tarefas.

**Critério de saída:** todos os fluxos centrais de CA01–CA12 aprovados; nenhuma operação inválida causa perda parcial; Kanban completo utilizável em largura de smartphone.

## Decisões da fase 0

- Stack: React + TypeScript + Vite, `idb` para IndexedDB, `vite-plugin-pwa` com Workbox, CSS próprio com custom properties e npm.
- Navegadores: versões estáveis recentes de Chrome, Edge, Firefox e Safari com ES modules, IndexedDB e Service Worker; validar instalação em Android Chrome e iOS Safari.
- Restauração: mesclar por ID; novos IDs são adicionados e IDs coincidentes são substituídos pelos dados do arquivo somente após resumo e confirmação. IDs repetidos dentro do arquivo são inválidos. Gravação atômica.
- Campos: título após trim de 1 a 120 caracteres; descrição de até 2.000 caracteres, vazia normalizada para `null`; data civil válida `YYYY-MM-DD`; horário válido `HH:mm` em 24 horas.
- Tokens visuais iniciais estão registrados na spec, seção 10. Confirmar contraste durante a implementação visual.

## Protótipos

SVGs conceituais em moldura mobile, seguindo a paleta preto/branco/roxo, para Hoje, Kanban (com filtro Hoje) e criação de tarefa:

- [Hoje](prototipos/hoje.svg)
- [Kanban](prototipos/kanban.svg)
- [Criar tarefa](prototipos/criar-tarefa.svg)
