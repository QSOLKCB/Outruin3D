// Demolab Voice Factory. Keep the game script legible and tune pronunciation here.
(() => {
  'use strict';
  const cast={
    Dispatch: {character:'scout',pitch:180,radio:53},
    'Air One':{character:'pilot',pitch:136,radio:68,accent:'rhotic'},
    Patrol:   {character:'warden',pitch:108,radio:43,accent:'broad'},
    'Co-driver':{character:'pilot',pitch:156,radio:12}
  };
  const phones={
    ahead:'uhed',air:'er',all:'ol',and:'and',authorised:'oTurAyzd',back:'bak',
    barrier:'bariur',behind:'bihAynd',boxing:'boksiN',by:'bAy',care:'ker',
    check:'tSek',clear:'klir',close:'klOs',closing:'klOziN',code:'kOd',
    control:'kuntrOl',copied:'kopid',damage:'damidS',down:'daun',ease:'iz',
    easy:'izi',fast:'fast',finish:'finiS',fog:'fog',follow:'folO',gates:'gEts',
    good:'gud',hard:'hArd',have:'hav',heavy:'hevi',hit:'hit',i:'Ay',in:'in',
    keep:'kip',lane:'lEn',left:'left',medium:'midium',missed:'mist',more:'mor',
    moving:'mUviN',now:'nau',off:'of',on:'on',patrol:'putrOl',pursuit:'pursUt',
    right:'rAyt',roadblock:'rOdblok',rolling:'rOliN',scan:'skan',sight:'sAyt',
    signal:'signul',smoke:'smOk',spotlight:'spotlAyt',stand:'stand',stay:'stE',
    stopped:'stopt',straight:'strEt',suspect:'suspekt',take:'tEk',target:'tArgit',
    the:'Du',them:'Dem',through:'TrU',to:'tU',too:'tU',trace:'trEs',
    tracking:'trakiN',traffic:'trafik',trailing:'trEliN',unit:'yUnit',units:'yUnits',
    up:'up',watch:'wotS',wing:'wiN',your:'yor'
  };
  function voice(key){
    const [name,text]=Ruin.radioLines[key],pronunciations={};
    for(const word of text.toLowerCase().match(/[a-z]+/g)){
      if(phones[word])pronunciations[word]=phones[word];
    }
    return {kind:'voice',text,...cast[name],pronunciations,
      speed:name==='Co-driver'?105:text.length>=27?133:117};
  }
  function cry(role){
    return {kind:'voice',character:['pilot','scout','warden'][role],delivery:'fall',
      pitch:[146,201,109][role],speed:130};
  }
  Ruin.radio={voice,cry};
})();
