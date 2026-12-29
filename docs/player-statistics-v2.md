# Player Statistics V2

A V2 usa a aba Player stats, a API existente do Pages e o mesmo D1 da V1. O D1 mantém três tabelas novas: solicitações com referência e hash da evidência, vínculos verificados de contas e histórico de decisões. Cada aprovação grava um snapshot em uma transação. A API pública entrega só métricas aprovadas e expurga ID de conta, protocolo e imagem. Os dados da V1 continuam em suas próprias tabelas.

## Piloto e operação

### Wrangler local

Com Node.js 22 ou posterior, execute na raiz do projeto:

```powershell
$env:WRANGLER_SEND_METRICS = 'false'
npm exec --yes --package=wrangler@4.177.0 -- wrangler d1 migrations apply hbstv-records --local --persist-to .wrangler/player-stats-v2
npm exec --yes --package=wrangler@4.177.0 -- wrangler pages dev dist --ip 127.0.0.1 --port 4176 --persist-to .wrangler/player-stats-v2 --r2 PLAYER_STATS_EVIDENCE --binding ADMIN_TOKEN=hbstv-local-review-only-4176
```

Abra `http://127.0.0.1:4176/#jogador/shelzz` para enviar e `http://127.0.0.1:4176/#revisao` para revisar. A chave acima é exclusiva do teste local. Os dados e imagens persistem em `.wrangler/player-stats-v2`. Para usar uma captura pessoal, mantenha o servidor restrito a `127.0.0.1`. As prévias estáticas ou em memória das portas anteriores não têm a vinculação R2.

1. Execute as migrações somente em um ambiente de desenvolvimento.
2. Após autorização de infraestrutura, configure um bucket R2 **privado** com a vinculação `PLAYER_STATS_EVIDENCE` no ambiente de teste e forneça `ADMIN_TOKEN`. A interface mantém o envio desativado enquanto a vinculação estiver ausente. Nenhum bucket foi criado.
3. Abra Player stats, expanda **Enviar minhas estatísticas**, selecione PNG/JPEG de até 480.000 bytes e revise os campos. Guarde o protocolo para consultar o estado. O protocolo não revela o conteúdo ou o ID da conta.
4. No painel **Revisar sugestões**, autentique-se com a chave existente e abra **Revisar estatísticas in-game**. Selecione uma solicitação, compare com a coleta anterior, abra a evidência, corrija os campos e registre a decisão. Confirme a conta antes de aprovar. Rejeição e pedido de correção exigem motivo. O fluxo atual permite correção pelo moderador; o participante não edita um envio já registrado.

O sistema limita a cinco tentativas de envio por IP/dia e deduplica o arquivo pelo seu conteúdo. A deduplicação exata não detecta recortes ou recompressões da mesma captura. A validação compara contadores e divergências, mas a autenticidade da captura depende de revisão humana. Em caso de falha entre gravação no R2 e no D1, pode sobrar um objeto órfão privado. Antes de produção, defina retenção e limpeza administrativa de órfãos.

## OCR e metodologia

O OCR é local e oportunista, via TextDetector quando o navegador o disponibiliza. Em navegadores sem suporte, o formulário funciona manualmente. O parser só sugere campos com rótulos reconhecíveis e deixa os demais para preenchimento. Nick, datas e layouts não reconhecidos exigem confirmação manual. Uma captura in-game original é necessária para medir a taxa real de reconhecimento.

K/D = kills / deaths e HS% = 100 × headshots / kills. Denominador zero produz indicador indisponível. Horas e volume de kills informam a confiabilidade, sem bônus por tempo. Para calibrar, coletar 30 a 50 contas revisadas, avaliar percentis de K/D e HS% com estratos de amostra, sinalizar valores extremos por dispersão robusta e revisar variações de contexto antes de publicar uma fórmula versionada. O Rating All-Time permanece em calibração. O Rating Atual conserva a escala do registro StrikeHub do recorte escolhido; Overall experimental e legado histórico permanecem independentes.

## Dimensionamento

Para 100 capturas de 480 KB, reservar até 48 MB de objetos, aproximadamente 100 gravações de evidência e uma leitura por abertura administrativa. O D1 recebe uma linha por envio, uma por decisão e uma por vínculo novo, além de consultas de estado e perfil. O OCR local não consome chamadas de um provedor. Antes de habilitar a produção, comparar essas quantidades com as cotas e a retenção da conta Cloudflare. Os testes usam SQLite e armazenamento de evidência em memória.
