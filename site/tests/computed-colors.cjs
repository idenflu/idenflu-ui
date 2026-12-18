// Computed color checks shared by docs site Playwright specs.
const {expect}=require('@playwright/test');

const themes=['light','dark'];
const transparent='rgba(0, 0, 0, 0)';

const number='([-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?)';
const alpha=`(?:\\s*[,/]\\s*${number}(%?))?`;
const formats=[
  // Computed rgb() and rgba() use 0-255 channels.
  {pattern:new RegExp(`^rgba?\\(\\s*${number}\\s*[,\\s]\\s*${number}\\s*[,\\s]\\s*${number}${alpha}\\s*\\)$`,'i'),scale:255},
  // color-mix() in srgb computes to color(srgb r g b) with 0-1 channels.
  {pattern:new RegExp(`^color\\(\\s*srgb\\s+${number}\\s+${number}\\s+${number}${alpha}\\s*\\)$`,'i'),scale:1},
];

// Returns sRGB channels in 0-1. Unsupported formats and translucent colors fail instead of passing.
function srgb(color) {
  for(const {pattern,scale} of formats) {
    const match=String(color).trim().match(pattern);
    if(!match)continue;
    const opacity=match[4]===undefined?1:Number(match[4])/(match[5]?100:1);
    if(opacity!==1)throw new Error(`Contrast needs an opaque color: ${color}`);
    return match.slice(1,4).map(value=>Math.min(1,Math.max(0,Number(value)/scale)));
  }
  throw new Error(`Unsupported color format: ${color}`);
}

function contrast(foreground,background) {
  const luminance=color=>{
    const [r,g,b]=srgb(color).map(channel=>channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4);
    return 0.2126*r+0.7152*g+0.0722*b;
  };
  const [light,dark]=[luminance(foreground),luminance(background)].sort((a,b)=>b-a);
  return (light+0.05)/(dark+0.05);
}

// Resolves a color token in the element's scope. An undefined token comes back transparent.
const surface=(locator,token)=>locator.evaluate((element,token)=>{
  const probe=document.createElement('span');
  probe.style.backgroundColor=`var(${token})`;
  element.append(probe);
  const value=getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
},token);

const computed=locator=>locator.evaluate(element=>{
  const css=getComputedStyle(element);
  return {background:css.backgroundColor,color:css.color,shadow:css.boxShadow,outlineStyle:css.outlineStyle,outlineWidth:css.outlineWidth,outlineColor:css.outlineColor};
});
const background=locator=>computed(locator).then(style=>style.background);

// Loads the page fresh in one theme, with the docs site settings dialog closed.
async function openInTheme(page,colorScheme,url) {
  await page.emulateMedia({colorScheme});
  await page.goto('about:blank');
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-theme',colorScheme);
  await expect(page.locator('#site-settings-dialog')).toBeHidden();
}

// Moves the pointer and focus away so only persistent states remain.
async function rest(page) {
  await page.mouse.move(0,0);
  await page.evaluate(()=>document.activeElement?.blur?.());
}

module.exports={themes,transparent,srgb,contrast,surface,computed,background,openInTheme,rest};
