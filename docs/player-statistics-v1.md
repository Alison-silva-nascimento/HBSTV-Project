# Player Statistics V1

O piloto usa a API existente do Cloudflare Pages, a vinculação D1 `DB` e a aba Player stats. Execute a migração 0002 somente em ambiente local de desenvolvimento nesta etapa. Os endpoints administrativos reutilizam `ADMIN_TOKEN` e exigem `Origin` igual à origem da API. Use um token exclusivo de desenvolvimento.

## Importação manual

Copie [o modelo JSON](strikehub-import-modelo.json) e substitua os marcadores pelos dados autorizados. Preencha pelo menos uma estatística por linha. K/D e taxa de vitória são derivados de kills/mortes e vitórias/partidas quando o valor original está ausente e o denominador é positivo. A derivação ocorre por recorte e preserva os valores originais de Rating e as métricas fornecidas.

Envie um arquivo JSON como corpo de `POST /api/player-stats/preview` com `Content-Type: application/json` e `Authorization: Bearer <token>`. Exemplo fictício para desenvolvimento:

```json
{
  "source": "StrikeHub/Aetherium",
  "records": [{
    "nick": "s1mple",
    "playerId": "s1mple",
    "externalId": "fixture-1",
    "mode": "queue",
    "scope": "monthly",
    "period": "2026-11",
    "collectedAt": "2026-12-01",
    "matches": 12,
    "rating": 1.24,
    "kills": 210,
    "deaths": 160
  }]
}
```

Revise as linhas retornadas. `candidates` lista correspondências pelo cadastro e `needsReview` exige informar o `playerId` confirmado no arquivo e gerar nova prévia. Um vínculo externo já aprovado continua válido após mudança de nick. IDs externos conflitantes são recusados.

Envie o JSON revisado para `POST /api/player-stats/approve` acrescentando `previewId` com o ID da prévia, `reviewer` com a identificação operacional do revisor e `authorizedUse: true` somente após confirmar permissão da fonte (ou ao executar o piloto isolado com dados de teste). O mesmo lote retorna `already-published` ao ser reenviado. A autenticação atual é por token compartilhado. O nome do revisor é uma declaração registrada, não uma identidade autenticada separadamente.

Modalidades: `queue`, `cvc` e `tournament`. Para `monthly`, informe `YYYY-MM`. Para `cumulative`, use a data de referência `YYYY-MM-DD`. Percentuais vão de 0 a 100 e campos ausentes podem ser omitidos. O importador aceita até 500 linhas e a API limita o corpo a 750.000 bytes.

Além dos campos do exemplo, são aceitos `wins`, `losses`, `kd`, `winRate`, `mmr`, `level`, `maps`, `ratingVersion`, `tRating`, `ctRating`, `roundSwing`, `dpr`, `kast`, `multiKill`, `adr`, `kpr` e `skills`. `mapStats`, `matchHistory` e `tournamentStats` aceitam itens com `id`, `label` e métricas numéricas. Esses detalhes ficam armazenados no piloto. A aba exibe agregados e evolução mensal dos registros publicados.

## Armazenamento e cálculo

- `player_stat_batches` guarda fonte, importação e aprovação.
- `player_stat_snapshots` guarda jogadores, coleta, modalidade, período e métricas. O lote separa revisões do mesmo recorte.
- `player_stat_links` liga IDs externos confirmados a IDs canônicos. O catálogo do backend é gerado do cadastro do HBSTV pelo build.

A aprovação usa um batch atômico. A leitura consulta somente lotes aprovados e retorna até 12 períodos por modalidade e escopo. Um lote inválido não altera a versão visível.

O Overall experimental recebe percentis já normalizados na mesma modalidade e período. Combina rating (40%), K/D (25%), taxa de vitória (20%) e consistência (15%). Exige pelo menos 10 partidas, escala da fonte verificada e os quatro componentes. A função é testável, mas a V1 não calcula percentis a partir de dados incompletos nem publica a nota.

Para a futura sincronização mensal, confirmar autorização, IDs persistentes, cobertura por período e convenções das métricas antes de conectar um canal oficial ao mesmo fluxo.
