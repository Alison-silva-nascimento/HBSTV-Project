(()=>{
  window.renderPlayerProfileFacts=(player,summary={})=>{
    const esc=escapeHtml,unknown='Não informado';
    const rankings=summary.rankings||player?.rankings||[];
    const titles=window.getPlayerTitleRecords?.(player)||player?.titles||[];
    const annual=[...new Map(rankings.map(r=>[r.year+':'+r.rank,r])).values()].sort((a,b)=>b.year-a.year||a.rank-b.rank);
    const top20=annual.length?annual.map(r=>`<span class="profile-top20-result"><b>#${esc(r.rank)}</b> <small>(${esc(r.year)})</small></span>`).join('') : esc(unknown);
    const code=player?.nationality||player?.country||rankings.find(r=>r.country)?.country||player?.rankings?.find(r=>r.country)?.country;
    let nationality=unknown;
    if(typeof code==='string'&&code.trim()){
      try{nationality=/^[a-z]{2}$/i.test(code)?new Intl.DisplayNames(['pt-BR'],{type:'region'}).of(code.toUpperCase()):code;}catch{nationality=unknown;}
    }
    const retired=player?.active!==true&&(player?.retired===true||summary.retired===true);
    const status=retired?'Aposentado':player?.active===true?'Em atividade':unknown;
    const major=Number(summary.major??titles.filter(r=>window.isPlayerMajorTitle?.(r)).length)||0;
    const majorLabel=major?`<span class="hof-major-badge">${major}× Major Champion</span>`:'<span class="hof-no-major">Nenhum registrado</span>';
    const majorAwards=kind=>{
      const ids=new Set();
      for(const record of player?.[kind]||[]){
        const event=window.HBSTV?.event(record.id);
        if(record.major||event?.major)ids.add(event?.id||record.id);
      }
      for(const event of window.HBSTV?.db?.events||[]){
        if(event.major&&event[kind]?.includes(player?.id))ids.add(event.id);
      }
      return ids.size;
    };
    const majorMvp=majorAwards('mvps'),majorEvp=majorAwards('evps');
    const rows=[
      ['Status Atual',esc(status)],
      ['Nacionalidade',esc(nationality)],
      ['Equipes Registradas',player?new Set((player.teams||[]).map(t=>t.id)).size:unknown],
      ['MVPs Registrados',window.getPlayerAwardRecords?.(player,'mvps').length??player?.mvps?.length??unknown],
      ['Awards Registrados',player?.awards?.length??unknown],
      ['Títulos Principais',summary.titleCount??(player?titles.length:unknown)],
      ['Top 20',top20],
      ['Major Champion',majorLabel]
    ];
    if(majorMvp)rows.push(['Major MVP',`<span class="hof-major-mvp-badge">${majorMvp}× Major MVP</span>`]);
    if(majorEvp)rows.push(['Major EVP',`<span class="hof-major-evp-badge">${majorEvp}× Major EVP</span>`]);
    return `<dl class="hof-facts">${rows.map(([label,value])=>`<div${label==='Top 20'?' class="profile-top20-row"':''}><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  };
})();
