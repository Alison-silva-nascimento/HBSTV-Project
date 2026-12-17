# Sugestões de campeonatos e revisão

O painel `#manutencao` envia sugestões à API do Cloudflare Pages, no banco D1 `hbstv-records`. Cada envio começa como `pending`. Nada desse envio aparece no feed público até a aprovação.

O responsável abre `#revisao`, informa sua chave, confere e pode editar todos os campos antes de aprovar, ou recusar com um motivo. O histórico permite reabrir uma revisão ou retirar uma publicação. A fila prioriza pendências e exibe até 200 registros por carregamento. Ao resolver as pendências, as seguintes entram no lote.

## Configuração

- `wrangler.toml` declara o binding `DB` e o ID do D1 de produção.
- Execute `npx wrangler d1 migrations apply hbstv-records --remote` ao preparar outro ambiente. As tabelas da primeira implantação foram criadas pelo console D1 com o mesmo SQL de `migrations/0001_registry.sql`.
- Configure **ADMIN_TOKEN** como um secret de produção no projeto Pages, com pelo menos 24 caracteres aleatórios. O responsável deve criar e guardar a chave em seu gerenciador de senhas. Nunca envie a chave ao Git ou ao chat. Reimplante após configurar ou trocar o secret.
- Sem o secret, o envio público funciona e a revisão retorna 401. Não existe senha padrão.
- A chave fica só na memória da aba de revisão, nunca em localStorage, exports ou código público. Encerrar acesso limpa a memória da interface. O backend exige a chave em todas as ações administrativas.

## Dados publicados

`/api/records.js` retorna somente registros aprovados, sem cache persistente. Os scripts deferidos carregam esse feed e projetam os registros antes de inicializar os índices de jogadores, equipes e estatísticas. Atualize a página após aprovar ou retirar uma publicação. Não é preciso commit ou nova implantação por torneio.

Uma edição existente atualiza o mesmo ID; um novo torneio recebe `community:<protocolo>`. Jogadores usam as regras de aliases já existentes. Jogadores novos recebem um perfil, e equipes novas recebem nome e tag. Campeões e jogadores ganham o título somente quando constam na escalação campeã; MVPs e EVPs são vínculos independentes. Uma revisão substitui os vínculos do torneio e preserva registros de outras edições. Logos do campeonato aparecem na ficha e nos troféus; logos de equipe aparecem no histórico.

Os registros revisados ficam no D1 e são aplicados sobre o acervo versionado. Inclua o D1 no plano de backup. Exportar o repositório sozinho não exporta as sugestões. A retirada de uma correção restaura o registro original do repositório, se existir.

Envios aceitam PNG/JPEG/WebP, com cabeçalho e base64 conferidos, até 250 KB por logo e 750 KB por requisição. SVG e HTML são recusados. A interface confere também as dimensões da imagem. Há um limite diário de 10 envios por IP, armazenado com hash diário; o IP não é salvo na fila. Alterações exigem a mesma origem do site e JSON. O responsável continua responsável por verificar as fontes e duplicidades.

## Desenvolvimento e verificação

```
npx wrangler d1 migrations apply hbstv-records --local
npx wrangler pages dev dist --port 4182 --binding ADMIN_TOKEN=<chave-local-de-teste>
npm test
```

Não use a chave de produção no ambiente local. O preview usa `local-hbstv-records`; não recebe o secret de produção automaticamente. O servidor estático `npm start` permite ver o formulário, mas as APIs exigem `wrangler pages dev`.

Os testes executam as mesmas operações SQL em SQLite local e cobrem pendência privada, autenticação, aprovação editada, retirada, conflito de revisão, validação, limite diário, aliases e projeção de títulos/premiações. A interface foi verificada no desktop e em 390 px. O torneio fictício do teste existe somente no D1 local.

Os rascunhos novos continuam exportáveis/importáveis; a chave anterior `hbstv-maintenance-v1` é preservada e pode ser exportada pelo painel. Arquivos antigos de correções podem ser incorporados pelo procedimento de `MAINTENANCE.md`.
