import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {render, readme, coreIcons, streakOf} from './vendor/render.mjs';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const c = JSON.parse(readFileSync('profile.json', 'utf8'));
const query = `query($login:String!){user(login:$login){followers{totalCount}
repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100,orderBy:{field:STARGAZERS,direction:DESC}){totalCount nodes{name url description isFork stargazerCount primaryLanguage{name} repositoryTopics(first:10){nodes{topic{name}}} languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}
pinnedItems(first:6,types:REPOSITORY){nodes{... on Repository{name url description isFork stargazerCount primaryLanguage{name} repositoryTopics(first:10){nodes{topic{name}}}}}}
contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount date weekday}}}}}}`;
const result = JSON.parse(execFileSync('gh', ['api','graphql','-f',`query=${query}`,'-f',`login=${c.login}`], {encoding:'utf8'}));
if (result.errors) throw new Error(JSON.stringify(result.errors));
const u = result.data.user;
const nodes = u.repositories.nodes;
const noise = new Set(['Inno Setup','Batchfile','PowerShell','VBScript','Shell','Makefile','Dockerfile']);
const languageBytes = {};
for (const r of nodes.filter(r => !r.isFork)) for (const e of r.languages.edges) {
  if (!noise.has(e.node.name)) languageBytes[e.node.name] = (languageBytes[e.node.name] || 0) + e.size;
}
const today = new Date().toISOString().slice(0,10);
const weeks = u.contributionsCollection.contributionCalendar.weeks;
const repo = r => ({name:r.name,url:r.url,text:(r.description||'').trim(),fork:r.isFork,stars:r.stargazerCount,language:r.primaryLanguage?.name??null,topics:r.repositoryTopics.nodes.map(n=>n.topic.name)});
const data = {
  stars:nodes.filter(r=>!r.isFork).reduce((n,r)=>n+r.stargazerCount,0),
  contributions:u.contributionsCollection.contributionCalendar.totalContributions,
  repos:u.repositories.totalCount, followers:u.followers.totalCount,
  languages:Object.entries(languageBytes).sort((a,b)=>b[1]-a[1]).slice(0,7),
  days:weeks.slice(-3).map(w=>{const row=Array(7).fill(null);for(const d of w.contributionDays) row[d.weekday]={c:d.contributionCount,day:+d.date.slice(8),today:d.date===today};return row;}),
  streak:streakOf(weeks.flatMap(w=>w.contributionDays).filter(d=>d.date<=today).map(d=>d.contributionCount)),
  all:nodes.map(repo),pins:u.pinnedItems.nodes.filter(Boolean).map(repo)
};
const icons = structuredClone(coreIcons);
const own = JSON.parse(readFileSync('.profile/icons.json','utf8'));
Object.assign(icons.symbol, own.symbol); Object.assign(icons.brand, own.brand);

// Exact Phantom Wisp roles. Both palettes are deliberately specified rather than
// generated from a seed, so lavender stays primary and ice blue stays secondary.
function palette(seed, scheme, dark) {
  const surface = dark ? ['#11131B','#0C0E15','#171A25','#1B1E2B','#242838','#30364A'] : ['#F7F7FC','#FFFFFF','#F0F0F9','#EAEAF5','#E1E2EF','#D6D8E8'];
  return {
    primary:dark?'#B8A1FF':'#6543AF',onPrimary:dark?'#211637':'#FFFFFF',
    primaryContainer:dark?'#302547':'#E9DFFF',onPrimaryContainer:dark?'#EDE4FF':'#352052',
    secondary:dark?'#8BDDF2':'#196577',onSecondary:dark?'#102A32':'#FFFFFF',
    secondaryContainer:dark?'#183440':'#D3F1F8',onSecondaryContainer:dark?'#BDEFFA':'#123E49',
    tertiary:dark?'#C4B7E9':'#706080',onTertiary:dark?'#2F2540':'#FFFFFF',
    tertiaryContainer:dark?'#302B42':'#ECE4F5',onTertiaryContainer:dark?'#E8DFF9':'#3A304B',
    error:dark?'#FFB4AB':'#BA1A1A',onError:dark?'#690005':'#FFFFFF',errorContainer:dark?'#93000A':'#FFDAD6',onErrorContainer:dark?'#FFDAD6':'#410002',
    surface:surface[0],surfaceDim:surface[1],surfaceBright:surface[5],
    surfaceContainerLowest:surface[1],surfaceContainerLow:surface[2],surfaceContainer:surface[3],surfaceContainerHigh:surface[4],surfaceContainerHighest:surface[5],
    onSurface:dark?'#EFF0FA':'#222333',onSurfaceVariant:dark?'#B9BED3':'#565B72',
    outline:dark?'#858BA3':'#737991',outlineVariant:dark?'#3B4157':'#C4C8DC',
    inverseSurface:dark?'#E7E7F1':'#242735',inverseOnSurface:dark?'#222333':'#EFF0FA',inversePrimary:dark?'#6543AF':'#B8A1FF',scrim:'#000000',shadow:'#000000'
  };
}
let avatar = null;
const response = await fetch(`https://github.com/${c.login}.png?size=320`);
if (response.ok) avatar = `data:${response.headers.get('content-type')};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
const files = render(c, data, icons, avatar, ['light','dark'], palette);
mkdirSync('assets',{recursive:true});
for (const [path, content] of Object.entries(files)) {
  // Cards must be readable immediately, including when GitHub lazy-loads an SVG.
  // Keep decorative motion but remove entrance effects that initially hide text.
  writeFileSync(path,content.replace('</style>', '.up,.pop,.fade,.grow,.wght{animation:none!important}</style>'));
}
const generated = readme(c,data,files);
const pictures = [...generated.matchAll(/<picture>.*?<\/picture>/g)].map(m=>m[0]);
const buttons = generated.split('\n\n').find(s=>s.includes('button-1-'));
const socials = generated.split('\n\n').find(s=>s.includes('social-1-'));
const picture = name => pictures.find(s=>s.includes(`assets/${name}-dark.svg`));
let template = readFileSync('.profile/templates/README.md','utf8');
const slots = {BUTTONS:buttons,SOCIALS:socials,ABOUT:picture('about'),STACK:picture('stack'),STATS:picture('stats'),STREAK:picture('streak'),PUBLIC_PROJECTS:generated.split('\n\n').find(s=>s.includes('project-vxfalcon-')),CREDIT:generated.split('\n\n').find(s=>s.includes('credit-dark.svg'))};
for (const [key,value] of Object.entries(slots)) {
  if (!value) throw new Error(`Missing generated block ${key}`);
  template = template.replaceAll(`{{${key}}}`,value);
}
if (/\{\{[A-Z_]+\}\}/.test(template)) throw new Error('Unfilled README block');
writeFileSync('README.md',template);
console.log(`Phantom Wisp refreshed: ${Object.keys(files).length} SVG assets; public repository data only.`);
