(()=>{
  const portraits={narciza:{src:"assets/players/narciza.png",alt:"Gustavo Narciza"},scr1mx:{src:"assets/players/scr1mx.png",alt:"Yan Scr1mx"},raulbigode:{src:"assets/players/raul-bigode.png",alt:"Erick Raul Bigode"},michel:{src:"assets/players/stonzada.png",alt:"Michel Stonzada"},conjure:{src:'assets/players/conjure.png',alt:'Kaua c0njure'},emize:{src:'assets/players/emize.png',alt:'Emize'},gah:{src:'assets/players/gah.png',alt:'Gabriel Gah'},brizado:{src:'assets/players/brizado.png',alt:'Juan Brizado'},s1mple:{src:'assets/players/s1mple.png',alt:'Jorge s1mple'},h1o:{src:'assets/players/h10.png',alt:'Henrique H10'},almeida:{src:'assets/players/almeida.png',alt:'Diogo Almeida'},jhou:{src:'assets/players/jhou.png',alt:'João Jh0u'},zenn:{src:'assets/players/zenn.png',alt:'Ryan zenn'},nescau:{src:'assets/players/nescau.png',alt:'Kauan Nescau'},roggers:{src:'assets/players/roggers.png',alt:'Rogerio Roggers'},zmat:{src:'assets/players/zmat.png',alt:'Matheus zMAT'},jigsaw:{src:'assets/players/jigsaw.png',alt:'Lucas Jigsaw'},adren:{src:'assets/players/adren.png',alt:'Caue AdreN'},fway:{src:'assets/players/fway.png',alt:'Emerson Fway'},sharp:{src:'assets/players/sharp.png',alt:'Gabriel SharP'},helix:{src:'assets/players/helix.png',alt:'Gabriel Helix'},zdr:{src:'assets/players/zdr.png',alt:'Alyson ZDR'},ezeq:{src:'assets/players/ezeq.png',alt:'Ezequiel Ezeq'},niko:{src:'assets/players/niko.png',alt:'Ryan NIKO'},jest:{src:'assets/players/jest.png',alt:'Eduardo Jest'},embra:{src:'assets/players/embra.png',alt:'Luis Embra'},balboa:{src:'assets/players/balboa.png',alt:'Gustavo Balboa'},aspen:{src:'assets/players/aspen.png',alt:'Kauê Aspen'},kns:{src:'assets/players/kns.png',alt:'Erick KNS'},pasha:{src:'assets/players/pasha.png',alt:'Alysson Pasha'},t1o:{src:'assets/players/t10.png',alt:'Vitor T10'},strong:{src:'assets/players/strong.png',alt:'Victor Strong'},misuuta:{src:'assets/players/misuuta.png',alt:'Vinicius Misuuta'},shelzz:{src:'assets/players/shelzz-2026.png',alt:'Alysson ShelzZ'},lucky:{src:'assets/players/lucky.png',alt:'Lucas Lucky'},hardzera:{src:'assets/players/hardzera.png',alt:'Matheus Hardzera'},pedrin:{src:'assets/players/pedrin.png',alt:'Pedro Pedrin'},'4kkp':{src:'assets/players/4kkp.png',alt:'João 4kkp'},over:{src:'assets/players/over.png',alt:'Ryan OveR'},fnx:{src:'assets/players/fnx.png',alt:'Savio FNX'},ryota:{src:'assets/players/ryota.png',alt:'Lucas ryota'},scream:{src:'assets/players/scream.png',alt:'Hernani ScreaM'},insani:{src:'assets/players/insani.png',alt:'Roberto Insani'},rn:{src:'assets/players/rn.png',alt:'Kauan RN'},sansey:{src:'assets/players/sansey.png',alt:'Alisson SanSey'},whezz:{src:'assets/players/whezz.png',alt:'Fabricio WhezZ'},'4i2o':{src:'assets/players/4i20.png',alt:'Leonardo 4i20'}};
  const key=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/0/g,'o');
  window.getPlayerPortrait=name=>portraits[window.HBSTV?.key(name)||key(name)]||null;
  window.getPlayerRankingPortrait=(name,year,rank)=>{
    const id=window.HBSTV?.key(name)||key(name);
    if(id==='sharp'&&Number(year)===2020&&Number(rank)===1)return {src:'assets/players/sharp-top1.png',alt:'Gabriel SharP segurando a medalha de Top 1 de 2020'};
    if(id==='sansey'&&Number(year)===2017&&Number(rank)===1)return {src:'assets/players/sansey-top1.png',alt:'Alisson SanSey segurando a medalha de Top 1 de 2017'};
    if(id==='rn'&&Number(year)===2019&&Number(rank)===1)return {src:'assets/players/rn-top1.png',alt:'Kauan RN segurando a medalha de Top 1 de 2019'};
    return id==='4i2o'&&Number(rank)===1&&[2018,2021].includes(Number(year))
      ? {src:'assets/players/4i20-top1.png',alt:'Leonardo 4i20 segurando a medalha de Top 1'}
      : window.getPlayerPortrait(name);
  };
  window.renderPlayerPortrait=name=>{const photo=window.getPlayerPortrait(name);return photo?`<img class="player-portrait-photo" src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" width="1086" height="1448" decoding="async">`:'';};
  window.renderPlayerAvatar=(name,classes='')=>{
    const photo=window.getPlayerPortrait(name);
    return `<span class="player-avatar ${escapeHtml(classes)}${photo?' has-player-photo':''}" aria-hidden="true">${photo?`<img src="${escapeHtml(photo.src)}" alt="" width="1086" height="1448" loading="lazy" decoding="async">`:''}</span>`;
  };
  window.renderPlayerAchievementRibbon=player=>{
    if(!player)return '';
    const rows=window.getPlayerTitleRecords?.(player)||player.titles||[];
    if(!rows.length)return '';
    return `<nav class="player-achievement-ribbon" aria-label="Conquistas de ${escapeHtml(player.name)}">${rows.map(record=>{
      const event=window.HBSTV.event(record.id),label=escapeHtml(record.title+' · '+record.year),major=window.isPlayerMajorTitle?.(record);
      const icon=window.renderEventEmblem?.(event||record)||window.renderOrganizationEmblem?.(record.title)||'';
      const contents=icon+`<small>${record.year}</small>`+(window.renderTournamentTier?.(event||record)||'')+(major?'<b class="achievement-major" aria-label="Major">★</b>':'');
      return event?`<a class="player-achievement${major?' is-major':''}" href="${window.HBSTV.eventHref(event.id)}" data-entity-close title="${label}" aria-label="${label}">${contents}</a>`:`<span class="player-achievement${major?' is-major':''}" title="${label}" aria-label="${label}">${contents}</span>`;
    }).join('')}</nav>`;
  };
})();
