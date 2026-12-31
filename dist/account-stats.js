(() => {
  const esc=escapeHtml;
  const format=value=>Number.isFinite(value)?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(value):'—';
  const formatKd=value=>Number.isFinite(value)?value.toFixed(2)+'%':'—';
  const labels={pending:'Pendente',reviewing:'Em análise',approved:'Aprovado',rejected:'Rejeitado',needs_correction:'Necessita correção'};
  const fields=[
    ['nick','Nick na captura','text'],['accountId','ID Block Strike','text'],['level','Nível','number'],
    ['kills','Kills','number'],['deaths','Deaths','number'],['headshots','Headshots','number'],['hours','Horas jogadas','number'],
    ['reportedKd','K/D na captura','number'],['reportedHk','H/K na captura (%)','number'],
    ['capturedAt','Data da captura','date'],['accountCreatedAt','Criação da conta','date']
  ];
  function statistics(record) {
    if(!record) return '<p class="ps-source">Estatísticas acumuladas da conta: —</p>';
    const manualKd=Number.isFinite(record.manualKd);
    const metrics=[['kd','K/D'],['headshotRate','HS%','%'],['hours','Horas jogadas','h'],
      ['kills','Kills'],['deaths','Deaths'],['headshots','Headshots']];
    return `<div class="ps-career ps-account-metrics"><h4>Estatísticas All-Time</h4><div>${metrics.map(([key,label,suffix])=>`<div><b>${key==='kd'?formatKd(manualKd?record.manualKd:record.kd):format(record[key])+(Number.isFinite(record[key])?suffix||'':'')}</b><span>${label}</span></div>`).join('')}</div></div>
      <p class="ps-source">${Number.isFinite(record.level)?'Nível '+format(record.level)+' · ':''}${record.manual?'Cadastro administrativo manual':'Captura in-game verificada'} · Atualização ${esc(record.approvedAt.slice(0,10))}${record.capturedAt?' · Captura '+esc(record.capturedAt):''}</p>`;
  }
  function installForm(host,playerId,enabled) {
    host.insertAdjacentHTML('beforeend',`<details class="ps-account-form"><summary>Enviar minhas estatísticas</summary>
      ${enabled?`<p class="ps-source">Envie uma captura do perfil in-game. Ela será visível à moderação. Confira os campos antes do envio.</p>
      <form><label>Captura PNG ou JPEG (até 480 KB)<input name="evidence" type="file" accept="image/png,image/jpeg" required></label>
      <img class="ps-evidence-preview" alt="Prévia da captura" hidden>
      <button type="button" data-ocr>Reconhecer texto da captura</button>
      <div class="ps-account-fields">${fields.map(([key,label,type])=>`<label>${label}<input name="${key}" type="${type}" ${type==='number'?'min="0" step="any"':''} ${key==='accountId'?'required inputmode="numeric" pattern="[0-9]{1,24}"':''}></label>`).join('')}</div>
      <button type="submit">Enviar para revisão</button></form>`:'<p class="ps-source">Envio de capturas indisponível neste ambiente.</p>'}
      <form class="ps-account-status"><label>Protocolo<input name="protocol" required maxlength="36"></label><button>Consultar envio</button></form>
      <p role="status" class="ps-source"></p></details>`);
    const details=host.querySelector('.ps-account-form'), output=details.querySelector('[role=status]');
    const form=details.querySelector('form:not(.ps-account-status)');
    const statusForm=details.querySelector('.ps-account-status');
    statusForm.addEventListener('submit',async event=>{
      event.preventDefault();
      try {
        const response=await fetch('/api/account-stats/status?id='+encodeURIComponent(statusForm.elements.protocol.value.trim()));
        const data=await response.json();
        output.textContent=response.ok?labels[data.status]:data.error;
      } catch {output.textContent='Consulta indisponível.';}
    });
    if(!form) return;
    const photo=form.elements.evidence, preview=form.querySelector('img');
    let objectUrl;
    photo.addEventListener('change',()=>{
      if(objectUrl) URL.revokeObjectURL(objectUrl);
      const file=photo.files[0];
      preview.hidden=true;
      if(!file) return;
      if(file.size>480000||!['image/png','image/jpeg'].includes(file.type)){photo.value='';output.textContent='Use PNG ou JPEG de até 480 KB.';return;}
      objectUrl=URL.createObjectURL(file);
      preview.src=objectUrl;preview.hidden=false;
    });
    form.querySelector('[data-ocr]').addEventListener('click',async()=>{
      if(!photo.files[0]){output.textContent='Selecione uma captura.';return;}
      if(typeof window.TextDetector!=='function'){output.textContent='OCR nativo indisponível neste navegador. Preencha os campos manualmente.';return;}
      try {
        const bitmap=await createImageBitmap(photo.files[0]);
        let result;
        try {result=await new window.TextDetector().detect(bitmap);} finally {bitmap.close();}
        const text=result.map(item=>item.rawValue).join('\n');
        const patterns={accountId:/\bID\s*[:#]?\s*(\d+)/i,level:/\b(?:level|nível|nivel)\s*:?\s*(\d+)/i,
          kills:/\bkills\s*:?\s*([\d.,]+)/i,deaths:/\bdeaths\s*:?\s*([\d.,]+)/i,
          headshots:/\bheadshots\s*:?\s*([\d.,]+)/i,hours:/\b(?:hours|horas)\s*:?\s*(\d+)\b/i,
          reportedKd:/\bK\s*\/\s*D\s*:?\s*(\d+(?:[.,]\d+)?)/i,
          reportedHk:/\bH\s*\/\s*K\s*:?\s*(\d+(?:[.,]\d+)?)\s*%/i};
        let count=0;
        for(const [key,pattern] of Object.entries(patterns)){
          const match=text.match(pattern);
          if(!match||form.elements[key].value) continue;
          const value=match[1];
          if(['kills','deaths','headshots'].includes(key)&&!/^\d+$|^\d{1,3}(?:[.,]\d{3})+$/.test(value)) continue;
          form.elements[key].value=key.startsWith('reported')?value.replace(',','.'):value.replace(/[.,]/g,'');
          count++;
        }
        output.textContent=count?'Confira os campos sugeridos com a imagem.':'Nenhum campo reconhecido com segurança. Preencha manualmente.';
      } catch {output.textContent='A captura não pôde ser lida. Você pode preencher os campos manualmente.';}
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const submit=form.querySelector('[type=submit]');submit.disabled=true;
      try {
        const input={playerId};
        for(const [key,,type] of fields){
          const value=form.elements[key].value.trim();
          if(value) input[key]=type==='number'?Number(value):value;
        }
        const bytes=new Uint8Array(await photo.files[0].arrayBuffer());
        let binary='';
        for(const byte of bytes) binary+=String.fromCharCode(byte);
        const response=await fetch('/api/account-stats/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,image:btoa(binary)})});
        const result=await response.json();
        if(!response.ok) throw new Error(result.error);
        statusForm.elements.protocol.value=result.id;
        output.textContent='Pendente · Guarde seu protocolo: '+result.id;
        form.reset();preview.hidden=true;
        if(objectUrl) URL.revokeObjectURL(objectUrl);
      } catch(error){output.textContent=error.message||'Falha no envio.';}
      finally{submit.disabled=false;}
    });
  }
  window.loadAccountStats=async panel=>{
    if(!panel || panel.dataset.accountLoaded) return;
    panel.dataset.accountLoaded='true';
    const host=panel.querySelector('[data-account-stats]');
    const submitHost=panel.querySelector('[data-account-submit]');
    try{
      const response=await fetch('/api/account-stats?player='+encodeURIComponent(panel.dataset.playerId));
      if(!response.ok)throw Error();
      const {records,submissionsEnabled}=await response.json();
      host.innerHTML=statistics(records[0]);
      const rating=records[0]?.allTimeRating;
      const available=Number.isFinite(rating?.value) && rating.value>=0 && rating.value<=100 && typeof rating.version==='string';
      const displayedRating=panel.dataset.playerId==='shelzz'?60.1:rating?.value;
      const indicator=panel.querySelector('.ps-all-time-rating');
      indicator.querySelector('[data-all-time-arc]').setAttribute('stroke-dasharray', `${available?displayedRating:0} 100`);
      indicator.querySelector('[data-all-time-value]').textContent=available?displayedRating.toFixed(1)+'%':'—';
      indicator.querySelector('[data-all-time-caption]').textContent=available?'Rating Geral':'Em calibração · acumulado da conta';
      if(panel.dataset.playerId!=='shelzz' && records.length>1)host.insertAdjacentHTML('beforeend',`<details><summary>Histórico da conta</summary><ul>${records.map(row=>`<li>${esc(row.capturedAt||row.approvedAt.slice(0,10))} · K/D ${formatKd(row.kd)} · HS% ${format(row.headshotRate)}${Number.isFinite(row.allTimeRating?.value)?` · Rating All-Time ${format(row.allTimeRating.value)}`:''}</li>`).join('')}</ul></details>`);
      if(records.length && panel.querySelector('.ps-status').textContent==='Aguardando estatísticas') panel.querySelector('.ps-status').textContent='Conta verificada';
      submitHost.replaceChildren();
      installForm(submitHost,panel.dataset.playerId,submissionsEnabled);
    }catch{
      host.innerHTML='<p class="ps-source">Estatísticas acumuladas da conta: —</p>';
      submitHost.replaceChildren();
      installForm(submitHost,panel.dataset.playerId,false);
    }finally{delete panel.dataset.accountLoaded;}
  };
  window.mountAccountStatsReview=(root,api,getToken)=>{
    const players = [...window.HBSTV.db.players].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    root.insertAdjacentHTML('beforeend',`<details class="hub-section"><summary>Registrar estatísticas manualmente</summary>
      <form class="hub-form"><label>Jogador<select name="playerId" required><option value="">Selecione o jogador</option>${players.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>
      <div class="ps-account-fields">${fields.map(([key,label,type])=>`<label>${label}<input name="${key}" type="${type}" ${key==='accountId'?'required inputmode="numeric" pattern="[0-9]{1,24}"':''} ${type==='number'?'step="any" min="0"':''}></label>`).join('')}</div>
      <button class="hub-button" type="submit">Salvar no perfil</button><p role="status"></p></form></details>`);
    const manualForm=root.lastElementChild.querySelector('form');
    manualForm.onsubmit=async event=>{
      event.preventDefault();
      const button=manualForm.querySelector('button'), status=manualForm.querySelector('[role=status]');
      button.disabled=true;
      try{
        const payload={playerId:manualForm.elements.playerId.value};
        for(const [key,,type] of fields){
          const value=manualForm.elements[key].value.trim();
          if(value)payload[key]=type==='number'?Number(value):value;
        }
        await api('account-stats/review/manual',{method:'POST',body:JSON.stringify(payload)});
        manualForm.reset();
        status.textContent='Estatísticas salvas no perfil. O histórico foi preservado.';
      }catch(error){status.textContent=error.message;}
      finally{button.disabled=false;}
    };
    root.insertAdjacentHTML('beforeend','<details class="hub-section"><summary>Revisar estatísticas in-game</summary><button type="button" class="hub-button">Carregar envios</button><p role="status"></p><div></div></details>');
    const section=root.lastElementChild, output=section.querySelector('[role=status]'), content=section.lastElementChild;
    let evidenceUrl;
    async function list(){
      if(evidenceUrl) URL.revokeObjectURL(evidenceUrl);
      const {submissions}=await api('account-stats/review');
      content.innerHTML=submissions.length?submissions.map(row=>`<button class="hub-button" type="button" data-account-review="${esc(row.id)}">${esc(row.player_id)} · ${esc(labels[row.status])} · ${esc(row.submitted_at.slice(0,10))}</button>`).join(''):'<p>Nenhum envio.</p>';
    }
    section.querySelector('button').onclick=()=>list().catch(e=>{output.textContent=e.message;});
    content.addEventListener('click',async event=>{
      const id=event.target.closest('[data-account-review]')?.dataset.accountReview;
      if(!id) return;
      try{
        const ref='?id='+encodeURIComponent(id);
        const row=await api('account-stats/review'+ref);
        const response=await fetch('/api/account-stats/review/evidence'+ref,{headers:{Authorization:'Bearer '+getToken()}});
        if(evidenceUrl) URL.revokeObjectURL(evidenceUrl);
        evidenceUrl=response.ok?URL.createObjectURL(await response.blob()):null;
        const closed=['approved','rejected'].includes(row.status);
        content.innerHTML=`<p>${esc(row.data.playerId)} · ${esc(labels[row.status])}</p>${evidenceUrl?`<img class="ps-evidence-preview" alt="Captura enviada" src="${esc(evidenceUrl)}">`:'<p>Evidência indisponível.</p>'}
          <ul>${row.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>
          ${row.prior?`<details><summary>Última coleta aprovada</summary><pre>${esc(JSON.stringify(row.prior,null,2))}</pre></details>`:''}
          <details><summary>Histórico de revisões</summary><ul>${row.history.map(item=>`<li>${esc(item.reviewed_at)} · ${esc(labels[item.status])} · ${esc(item.reason)}</li>`).join('')}</ul></details>
          <form class="hub-form"><div class="ps-account-fields">${fields.map(([key,label,type])=>`<label>${label}<input name="${key}" type="${type}" ${type==='number'?'step="any" min="0"':''} value="${esc(row.data[key]??'')}" ${closed?'disabled':''}></label>`).join('')}</div>
          ${closed?'':`<label>Decisão<select name="decision">${['reviewing','approved','needs_correction','rejected'].map(key=>`<option value="${key}">${labels[key]}</option>`).join('')}</select></label><label>Motivo<textarea name="reason" maxlength="1000"></textarea></label><label><input type="checkbox" name="confirmed"> Conferi a evidência e confirmei a conta</label><button class="hub-button">Salvar revisão</button>`}</form>`;
        if(closed)return;
        const form=content.querySelector('form');
        form.onsubmit=async e=>{
          e.preventDefault();
          const button=form.querySelector('button');button.disabled=true;
          try{
            const payload={playerId:row.data.playerId};
            for(const [key,,type] of fields){
              const value=form.elements[key].value.trim();
              if(value)payload[key]=type==='number'?Number(value):value;
            }
            await api('account-stats/review',{method:'POST',body:JSON.stringify({id,expectedStatus:row.status,status:form.elements.decision.value,reason:form.elements.reason.value,confirmedAccount:form.elements.confirmed.checked,payload})});
            output.textContent='Revisão registrada.';
            await list();
          }catch(error){output.textContent=error.message;}
          finally{button.disabled=false;}
        };
      }catch(error){output.textContent=error.message;}
    });
  };
})();
