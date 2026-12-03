export const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export const fontMap = {
  // Bold & Italic
  'sans-bold': {
    name: 'Sans Bold',
    category: 'bold',
    map: '𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵',
  },
  'serif-bold-italic': {
    name: 'Serif Bold Italic',
    category: 'bold',
    map: '𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁0123456789',
  },
  'sans-italic': {
    name: 'Sans Italic',
    category: 'bold',
    map: '𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡0123456789',
  },
  'serif-italic': {
    name: 'Serif Italic',
    category: 'bold',
    map: '𝑎𝑏𝑐𝑑𝑒𝑓𝑔𝒉𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝘑𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍0123456789',
  },

  // Custom Added Fonts & Aesthetics
  neotokyo: {
    name: 'Neo Tokyo',
    category: 'retro',
    map: 'ﾑ乃匚刀乇下巴卄工丁长乚爪𠘨口ｱ口尺丂ｲ凵乂山ﾒ丫乙ﾑ乃匚刀乇下巴卄工丁长乚爪𠘨口ｱ口尺丂ｲ凵乂山ﾒ丫乙口工己彐ㄐ丂ちフ日⺹',
  },

  // Script & Gothic
  script: {
    name: 'Cursive Script',
    category: 'script',
    map: '𝒶𝒷𝒸𝒹𝑒𝒻𝑔𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵0123456789',
  },
  'bold-script': {
    name: 'Bold Cursive',
    category: 'script',
    map: '𝓪𝒷𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩0123456789',
  },
  gothic: {
    name: 'Gothic Fraktur',
    category: 'script',
    map: '𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ0123456789',
  },
  'bold-gothic': {
    name: 'Bold Gothic',
    category: 'script',
    map: '𝖇𝖈𝖉𝖖𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅0123456789',
  },

  // Retro & Monospace
  monospace: {
    name: 'Monospace',
    category: 'retro',
    map: '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿',
  },
  'double-struck': {
    name: 'Double Struck',
    category: 'retro',
    map: '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡',
  },
  fullwidth: {
    name: 'Vaporwave',
    category: 'retro',
    map: 'ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ０１２３４５６７８９',
  },
  superscript: {
    name: 'Superscript',
    category: 'retro',
    map: 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖ𐞪ʳˢᵗᵘᵛʷˣʸᶻᴬᴮᶜᴰᴱ𝘍ᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾ𐞪ᴿˢᵀᵁᵛᵂˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹',
  },
  subscript: {
    name: 'Subscript',
    category: 'retro',
    map: 'ₐ♭꜀ᑯₑբgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓy₂ₐ♭꜀ᑯₑբgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓy₂₀₁₂₃₄₅₆₇₈₉',
  },
  runes: {
    name: 'Faux Runes',
    category: 'retro',
    map: 'ᚨᛒᚲᛞᛖᚠᚷᚻᛁᛃᚴᛚᛗᚾᛟᛈᛩᚱᛊᛏᚢᚡᚹᛪᛦᛉᚨᛒᚲᛞᛖᚠᚷᚻᛁᛃᚴᛚᛗᚾᛟᛈᛩᚱᛊᛏᚢᚡᚹᛪᛦᛉ0123456789',
  },
  'faux-greek': {
    name: 'Faux Greek',
    category: 'retro',
    map: 'αβψδεφγηιξκλμνοπχρστυωχγζαβψδεφγηιξκλμνοπχρστυωχγζ0123456789',
  },

  // Decorated & Fun
  bubble: {
    name: 'Circle Bubbles',
    category: 'dec',
    map: 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ⓪①②③④⑤⑥⑦⑧⑨',
  },
  'inverted-bubble': {
    name: 'Inverted Circles',
    category: 'dec',
    map: '🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩⓿❶❷❸❹❺❻❼❽❾',
  },
  squared: {
    name: 'Square Blocks',
    category: 'dec',
    map: '🄲🄾🄳🄸🄽🄶🄷🅄🄱🄰🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉0123456789',
  },
  'inverted-squared': {
    name: 'Inverted Squares',
    category: 'dec',
    map: '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉0123456789',
  },
  parenthesized: {
    name: 'Parenthesized',
    category: 'dec',
    map: '⒜⒝⒞⒟⒠⒡⒢⒣⒤⒥⒦⒧⒨⒩⒪⒫⒬⒭⒮⒯⒰⒱⒲⒳⒴⒵⒜⒝⒞⒟⒠⒡⒢⒣⒤⒥⒦⒧⒨⒩⒪⒫⒬⒭⒮⒯⒰⒱⒲⒳⒴⒵⑴⑵⑶⑷⑸⑹⑺⑻⑼',
  },
  currency: {
    name: 'Currency Code',
    category: 'dec',
    map: '₳฿¢₫€ƒg╫ꜟﾌ₭£₥₪ᵒ₱🅩₹$₮凵🅅₩🅧¥🅩₳฿¢₫€ƒg╫ꜟﾌ₭£₥₪ᵒ₱🅩₹$₮凵🅅₩🅧¥🅩0123456789',
  },
};

function mapChars(str, source, target, reverse = false) {
  const targetArr = Array.from(target);
  const chars = Array.from(str);
  if (reverse) chars.reverse();
  return chars
    .map((char) => {
      const idx = source.indexOf(char);
      return idx !== -1 && targetArr[idx] ? targetArr[idx] : char;
    })
    .join('');
}

export const specialTransforms = {
  smallcaps: {
    name: 'Small Caps',
    category: 'retro',
    fn: (str) =>
      mapChars(
        str,
        'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
        'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ',
      ),
  },
  glitch: {
    name: 'Cyber Glitch',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + (Math.random() > 0.5 ? '\u0336' : '\u033F')).join(''),
  },
  'heavy-void': {
    name: 'Heavy Void',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + '\u030d\u0311\u0312\u0313\u033d\u0355\u035b').join(''),
  },
  strike: {
    name: 'Strikethrough',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + '\u0336').join(''),
  },
  underline: {
    name: 'Underline',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + '\u0332').join(''),
  },
  'double-underline': {
    name: 'Double Underline',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + '\u0333').join(''),
  },
  overline: {
    name: 'Overline',
    category: 'dec',
    fn: (str) => Array.from(str).map((char) => char + '\u0305').join(''),
  },
  'sparkle-frame': {
    name: 'Sparkle Frame',
    category: 'dec',
    fn: (str) => `✧ ${str || 'Sparkle Frame'} ✧`,
  },
  'diamond-frame': {
    name: 'Diamond Frame',
    category: 'dec',
    fn: (str) => `◈ ${str || 'Diamond Frame'} ◈`,
  },
  reversed: {
    name: 'Reversed Mirror',
    category: 'retro',
    fn: (str) =>
      mapChars(
        str,
        ALPHABET,
        'ɒdɔbɘᎸgʜiႱʞlmnoqpɿꙅƚυvwxγƹɒdɔbɘᎸgʜiႱʞlmnoqpɿꙅƚυvwxγƹ0123456789',
      ),
  },
  upsidedown: {
    name: 'Upside Down',
    category: 'dec',
    fn: (str) =>
      mapChars(
        str,
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.?!',",
        'ɐqɔpǝɟƃɥıɾʞlɯuodbɹsʇnʌʍxʎzⱯᗺƆᗡƎℲ⅁HIſʞ˥WNOԀΌᴚS┴∩ΛMẌ⅄Z0ƖᄅƐㄣϛ9ㄥ86˙¿¡,Ɀ',
        true,
      ),
  },
};
