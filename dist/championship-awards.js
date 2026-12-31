(()=>{
  const mvpPortraits={zdr:{src:'assets/players/zdr-mvp.png',alt:'Alyson ZDR segurando a medalha de MVP'},niko:{src:'assets/players/niko-mvp.png',alt:'Ryan NIKO segurando a medalha de MVP'},hardzera:{src:'assets/players/hardzera-mvp.png',alt:'Matheus Hardzera segurando a medalha de MVP'},over:{src:'assets/players/over-mvp.png',alt:'Ryan OveR segurando a medalha de MVP'},insani:{src:'assets/players/insani-mvp.png',alt:'Roberto Insani segurando a medalha de MVP'},strong:{src:'assets/players/strong-mvp.png',alt:'Victor StronG segurando a medalha de MVP'},rn:{src:'assets/players/rn-mvp.png',alt:'Kauan RN segurando a medalha de MVP'},'4i2o':{src:'assets/players/4i20-mvp.png',alt:'Leonardo 4i20 segurando a medalha de MVP'},shelzz:{src:'assets/players/shelzz-mvp-2026.png',alt:'Alysson ShelzZ segurando a medalha de MVP'},sharp:{src:'assets/players/sharp-mvp.png',alt:'Gabriel SharP segurando a medalha de MVP'}};
  window.renderChampionshipAwards=event=>{
    const H=window.HBSTV,esc=escapeHtml;
    function player(id,kind,featured=false){
      const p=H.person(id),name=p?.name||H.name(id),real=p?.realNames?.at(-1)||'';
      const code=p?.nationality||p?.country||p?.rankings?.find(r=>r.country)?.country;
      let country='';
      if(typeof code==='string'&&/^[a-z]{2}$/i.test(code)){
        const flag=String.fromCodePoint(...[...code.toUpperCase()].map(c=>127397+c.charCodeAt(0)));
        country=`<span class="championship-country" title="${esc(new Intl.DisplayNames(['pt-BR'],{type:'region'}).of(code.toUpperCase()))}">${flag}</span>`;
      }
      const medalPhoto=featured&&kind==='MVP'?mvpPortraits[H.key(id)]:null;
      const avatar=medalPhoto?`<span class="player-avatar has-player-photo championship-mvp-photo championship-mvp-medal"><img src="${esc(medalPhoto.src)}" alt="${esc(medalPhoto.alt)}" width="1086" height="1448" loading="lazy" decoding="async"></span>`:window.renderPlayerAvatar(name,featured?'championship-mvp-photo':'championship-award-avatar');
      return `<a class="${featured?'championship-mvp':'championship-award-player'}" href="${H.playerHref(id)}" aria-label="${esc(name)} · ${kind}">${avatar}<span class="championship-award-copy"><strong>${esc(name)}</strong>${real?`<small>${country}${esc(real)}</small>`:country?`<small>${country}</small>`:''}${featured?`<span class="championship-mvp-edition">${event.year} · ${esc(event.organizer)}</span>`:''}</span><span class="championship-award-badge">${kind}</span></a>`;
    }
    const mvps=[...new Set(event.mvps||[])],evps=[...new Set(event.evps||[])],mvs=[...new Set(event.mvs||[])];
    const missing = kind => event.awardsUnreported ? "Sem registros informados pela ORG do torneio." : `Sem ${kind} nesta edição.`;
    return `<div class="championship-awards"><section class="championship-award-section"><h3>MVP</h3><div class="championship-mvp-list">${mvps.length?mvps.map(id=>player(id,'MVP',true)).join(''):`<p class="championship-award-empty">${missing("MVP registrado")}</p>`}</div></section><section class="championship-award-section"><h3>EVPs <small>${evps.length} ${evps.length===1?'jogador':'jogadores'}</small></h3><div class="championship-evp-list">${evps.length?evps.map(id=>player(id,'EVP')).join(''):`<p class="championship-award-empty">${missing("EVPs registrados")}</p>`}</div></section>${mvs.length?`<section class="championship-award-section"><h3>MVS · Melhor sniper</h3><div class="championship-evp-list">${mvs.map(id=>player(id,'MVS')).join('')}</div></section>`:''}</div>`;
  };
})();
