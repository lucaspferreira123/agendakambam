# Agenda Kambam

Aplicação pessoal de tarefas em Kanban. A interface funciona como PWA e mantém as tarefas localmente no navegador, sem conta ou sincronização entre dispositivos.

## Requisitos

- Node.js 22.12.0 ou superior
- npm (incluído com Node.js)
- Microsoft Edge instalado para executar os testes ponta a ponta configurados com Playwright

## Instalação e execução local

Na pasta do projeto, instale as dependências e inicie o servidor de desenvolvimento:

```bash
npm ci
npm run dev
```

O Vite mostra no terminal o endereço local para abrir no navegador. Para validar a versão de produção localmente:

```bash
npm run build
npm run preview
```

O build gera os arquivos estáticos na pasta `dist/`, incluindo manifesto e Service Worker. `preview` serve esse build para validação; não é um servidor de produção.

## Scripts

| Comando                | Uso                                                        |
| ---------------------- | ---------------------------------------------------------- |
| `npm run dev`          | Inicia o desenvolvimento com atualização rápida.           |
| `npm run build`        | Verifica TypeScript e cria o build de produção em `dist/`. |
| `npm run preview`      | Serve localmente o build existente.                        |
| `npm run lint`         | Executa ESLint.                                            |
| `npm run format`       | Formata os arquivos do projeto.                            |
| `npm run format:check` | Verifica a formatação sem alterar arquivos.                |
| `npm test`             | Executa testes unitários e de integração.                  |
| `npm run test:watch`   | Executa testes em modo de observação.                      |
| `npm run test:e2e`     | Executa os fluxos ponta a ponta no Microsoft Edge.         |

### Problemas comuns

- **Node incompatível:** confirme `node --version`; o projeto requer Node 22.12.0 ou superior.
- **Dependências inconsistentes:** remova `node_modules` e rode `npm ci` novamente. O lockfile fixa as versões instaladas.
- **Porta ocupada:** encerre o outro servidor Vite ou informe outra porta, por exemplo `npm run dev -- --port 5174`.
- **Alterações antigas aparecem após publicar:** o app usa Service Worker. Feche a aplicação instalada e reabra-a; quando houver atualização, use a ação apresentada pelo app. Para desenvolvimento, prefira o servidor Vite, que não usa o Service Worker de produção.
- **Testes ponta a ponta não iniciam:** confirme que Microsoft Edge está instalado. O Playwright usa o canal `msedge`; a suíte inicia `vite preview` na porta 4173.

## Backup e armazenamento local

Abra o menu de ações no topo e escolha **Exportar tarefas** para baixar um arquivo JSON com todas as tarefas. Para recuperar dados, escolha **Restaurar backup**, selecione o arquivo, confira quantas tarefas serão adicionadas ou substituídas e confirme a importação.

A restauração mescla tarefas pelo ID: IDs novos são adicionados e IDs existentes são substituídos após a confirmação. O arquivo é validado antes da gravação; IDs repetidos ou registros inválidos são recusados. Cancelar a prévia não altera as tarefas.

As tarefas ficam no IndexedDB deste navegador e desta origem (endereço/site). Elas não são enviadas a um servidor nem sincronizadas com outro dispositivo. Limpar os dados do site, usar navegação privada ou perder o dispositivo pode remover os dados locais. Faça exportações regulares e guarde uma cópia em um local seguro fora do dispositivo. Para mudar de navegador ou dispositivo, exporte o arquivo e importe-o no destino.

## Publicação na Vercel

O arquivo `vercel.json` configura `npm run build`, a pasta `dist/` e o fallback SPA necessário às rotas `/hoje` e `/kanban`. Importe o repositório na Vercel e mantenha o framework Vite e os comandos definidos no arquivo. A plataforma fornece HTTPS, necessário para Service Workers fora de `localhost`.

Depois do primeiro deploy de preview, abra diretamente `/hoje` e `/kanban`, confira o manifesto e o Service Worker e teste a aplicação offline após a carga inicial. A publicação em uma conta Vercel e a validação em navegadores/aparelhos reais ainda precisam ser feitas.

## Estrutura

- `src/domain`: entidade, validações, datas e consultas de tarefas.
- `src/application`: comandos, consultas e regras de backup.
- `src/infrastructure/persistence`: IndexedDB e repositório.
- `src/features` e `src/components`: telas e componentes de interface.
- `spec`: especificação e revisão dos critérios de aceite.
- `e2e`: testes ponta a ponta.
