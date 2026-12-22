(()=>{
  window.renderPlayerProfileFacts=(player,summary={})=>{
    const esc=escapeHtml,unknown='Não informado';
    const rankings=summary.rankings||player?.rankings||[];
    const titles=window.getPlayerTitleRecords?.(player)||player?.titles||[];
    const best=rankings.length?Math.min(...rankings.map(r=>r.rank)):null;
    const bestYears=[...new Set(rankings.filter(r=>r.rank===best).map(r=>r.year))].sort((a,b)=>a-b);
    const position=best?'#'+best+' — '+bestYears.join(', '):unknown;
    const code=player?.nationality||player?.country||rankings.find(r=>r.country)?.country;
    let nationality=unknown;
    if(typeof code==='string'&&code.trim()){
      try{nationality=/^[a-z]{2}$/i.test(code)?new Intl.DisplayNames(['pt-BR'],{type:'region'}).of(code.toUpperCase()):code;}catch{nationality=unknown;}
    }
    const retired=player?.active!==true&&(player?.retired===true||summary.retired===true);
    const status=retired?'Aposentado':player?.active===true?'Em atividade':unknown;
    const major=Number(summary.major??titles.filter(r=>window.isPlayerMajorTitle?.(r)).length)||0;
    const majorLabel=major?`<span class="hof-major-badge">${major} ${major===1?'Major conquistado':'Majors conquistados'}</span>`:'<span class="hof-no-major">Nenhum registrado</span>';
    const majorMvpIds=new Set((player?.mvps||[])
      .filter(record=>record.major||window.HBSTV?.event(record.id)?.major)
      .map(record=>record.id));
    for(const event of window.HBSTV?.db?.events||[]){
      if(event.major&&event.mvps?.includes(player?.id))majorMvpIds.add(event.id);
    }
    const rows=[
      ['Status Atual',esc(status)],
      ['Nacionalidade',esc(nationality)],
      ['Equipes Registradas',player?new Set((player.teams||[]).map(t=>t.id)).size:unknown],
      ['MVPs Registrados',summary.mvps??player?.mvps?.length??unknown],
      ['Awards Registrados',player?.awards?.length??unknown],
      ['Títulos Principais',summary.titleCount??(player?titles.length:unknown)],
      ['Melhor posição anual',esc(position)],
      ['Conquistas de Majors',majorLabel]
    ];
    if(majorMvpIds.size)rows.push(['Major MVP',`<span class="hof-major-mvp-badge">${majorMvpIds.size}× Major MVP</span>`]);
    return `<dl class="hof-facts">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  };
})();
