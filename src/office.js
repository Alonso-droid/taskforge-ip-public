import {crc32,deflateRawSync} from 'node:zlib';
import {cleanText,only,requireThat} from './validation.js';
import {presentation} from './slides.js';
import {letterFonts,letterSizes} from './settings.js';
import {docBlocks,inlineRuns,memoDate,column} from '../web/document.js';
import {letterLayout} from '../web/letter.js';

// Closed set of OOXML parts. Never extract or interpret user-supplied ZIPs.
function zip(parts){
 const files=[],index=[];
 let offset=0;
 for(const [name,xml] of Object.entries(parts)){
  const path=Buffer.from(name),data=Buffer.from('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml);
  const bytes=deflateRawSync(data);
  const local=Buffer.alloc(30),entry=Buffer.alloc(46);
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);
  local.writeUInt16LE(8,8);local.writeUInt16LE(33,12);
  local.writeUInt32LE(crc32(data),14);local.writeUInt32LE(bytes.length,18);
  local.writeUInt32LE(data.length,22);local.writeUInt16LE(path.length,26);
  entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);
  local.copy(entry,6,4,30);entry.writeUInt32LE(offset,42);
  files.push(local,path,bytes);index.push(entry,path);
  offset+=local.length+path.length+bytes.length;
 }
 const end=Buffer.alloc(22),directory=Buffer.concat(index);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(index.length/2,8);end.writeUInt16LE(index.length/2,10);
 end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...files,directory,end]);
}
const base='http://schemas.openxmlformats.org/';
const rel=base+'officeDocument/2006/relationships';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// ---------- Word memo ----------
// Memos (everything except letters) use real Word styles: Title, Heading 1,
// Heading 2, lists, Quote and a footer with page numbers. Users can restyle
// the whole document from Word's Styles pane, and headings show in the
// navigation pane. Bracketed prompts stay highlighted until replaced.
const W=base+'wordprocessingml/2006/main';
function memoRuns(line){
 return inlineRuns(line).flatMap(run=>run.text.split(/(\[[^\]\n]+\])/).filter(Boolean).map(text=>({...run,text,prompt:/^\[[^\]\n]+\]$/.test(text)})))
  .map(r=>`<w:r>${r.bold||r.italic||r.prompt?`<w:rPr>${r.bold?'<w:b/>':''}${r.italic?'<w:i/>':''}${r.prompt?'<w:highlight w:val="yellow"/>':''}</w:rPr>`:''}<w:t xml:space="preserve">${esc(r.text)}</w:t></w:r>`).join('');
}
function memo(title,text,font,points){
 const blocks=docBlocks(text),lists=[...new Set(blocks.filter(b=>b.type==='number').map(b=>b.list+':'+b.start))];
 const p=(style,body,extra='')=>`<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${body}</w:p>`;
 const numbered=b=>`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${2+lists.indexOf(b.list+':'+b.start)}"/></w:numPr>`;
 const body=blocks.map(b=>b.type==='blank'?''
  :b.type==='h1'?p('Heading1',memoRuns(b.text))
  :b.type==='h2'?p('Heading2',memoRuns(b.text))
  :b.type==='bullet'?p('ListParagraph',memoRuns(b.text),`<w:numPr><w:ilvl w:val="${b.level}"/><w:numId w:val="1"/></w:numPr>`)
  :b.type==='number'?p('ListParagraph',memoRuns(b.text),numbered(b))
  :b.type==='quote'?p('Quote',memoRuns(b.text))
  :p('Normal',memoRuns(b.text))).join('');
 const half=Math.round(points*2),scale=n=>Math.round(n*half/22);
 const fonts=`<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>`;
 const style=(id,name,ppr,rpr,extra='')=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
 const styles=`<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${fonts}<w:color w:val="1F2937"/><w:sz w:val="${half}"/><w:szCs w:val="${half}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${style('Title','Title','<w:spacing w:after="40"/>',`<w:b/><w:color w:val="1F3864"/><w:sz w:val="${scale(40)}"/><w:szCs w:val="${scale(40)}"/>`,'<w:next w:val="Subtitle"/>')}
${style('Subtitle','Subtitle','<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="8" w:color="1F3864"/></w:pBdr><w:spacing w:after="360"/>',`<w:caps/><w:color w:val="5B6B82"/><w:spacing w:val="10"/><w:sz w:val="${scale(18)}"/><w:szCs w:val="${scale(18)}"/>`,'<w:next w:val="Normal"/>')}
${style('Heading1','heading 1','<w:keepNext/><w:keepLines/><w:spacing w:before="320" w:after="100"/><w:outlineLvl w:val="0"/>',`<w:b/><w:color w:val="1F3864"/><w:sz w:val="${scale(26)}"/><w:szCs w:val="${scale(26)}"/>`,'<w:next w:val="Normal"/>')}
${style('Heading2','heading 2','<w:keepNext/><w:keepLines/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="1"/>',`<w:b/><w:color w:val="2F4A6D"/><w:sz w:val="${scale(23)}"/><w:szCs w:val="${scale(23)}"/>`,'<w:next w:val="Normal"/>')}
${style('ListParagraph','List Paragraph','<w:spacing w:after="80"/><w:contextualSpacing/>','')}
${style('Quote','Quote','<w:pBdr><w:left w:val="single" w:sz="18" w:space="10" w:color="C5D0DE"/></w:pBdr><w:ind w:left="567" w:right="567"/>','<w:i/><w:color w:val="3B4A5E"/>')}
${style('Footer','footer','<w:tabs><w:tab w:val="right" w:pos="9360"/></w:tabs><w:spacing w:after="0"/>',`<w:color w:val="6B7A90"/><w:sz w:val="${scale(17)}"/><w:szCs w:val="${scale(17)}"/>`)}
</w:styles>`;
 const level=(i,fmt,txt,left)=>`<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${left}" w:hanging="360"/></w:pPr>${fmt==='bullet'?`<w:rPr><w:color w:val="1F3864"/></w:rPr>`:''}</w:lvl>`;
 const numbering=`<w:numbering xmlns:w="${W}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>${level(0,'bullet','•',720)}${level(1,'bullet','–',1440)}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${level(0,'decimal','%1.',720)}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${lists.map((key,i)=>`<w:num w:numId="${2+i}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${Number(key.split(':')[1])}"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;
 const field=code=>`<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
 const footer=`<w:ftr xmlns:w="${W}" xmlns:r="${rel}"><w:p><w:pPr><w:pStyle w:val="Footer"/><w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="D0D7E2"/></w:pBdr></w:pPr><w:r><w:t xml:space="preserve">${esc(title)}</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve">Page </w:t></w:r>${field('PAGE')}<w:r><w:t xml:space="preserve"> of </w:t></w:r>${field('NUMPAGES')}</w:p></w:ftr>`;
 const document=`<w:document xmlns:w="${W}" xmlns:r="${rel}"><w:body>${p('Title',memoRuns(title))}${p('Subtitle',`<w:r><w:t xml:space="preserve">Memorandum · ${esc(memoDate())}</w:t></w:r>`)}${body}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="576" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 return {document,styles,numbering,footer};
}

// ---------- Word letter ----------
// The same layout as the on-screen letter (web/letter.js): letterhead with a
// rule, small-caps delivery line and legend, address block, a hanging Re:
// block, small-caps headings in the body face, real bulleted and numbered
// lists, key dates as a ruled table, a signature space and a footer with the
// firm, our reference and page numbers. Everything uses named Word styles,
// so the firm can restyle the letter from Word's Styles pane.
function letterDoc(text,font,points){
 const L=letterLayout(text),half=Math.round(points*2),pt=n=>Math.round(n*20);
 const runs=(line,extra='')=>inlineRuns(line).flatMap(run=>run.text.split(/(\[[^\]\n]+\])/).filter(Boolean).map(t=>({...run,text:t,prompt:/^\[[^\]\n]+\]$/.test(t)})))
  .map(r=>`<w:r>${r.bold||r.italic||r.prompt||extra?`<w:rPr>${extra}${r.bold?'<w:b/>':''}${r.italic?'<w:i/>':''}${r.prompt?'<w:highlight w:val="yellow"/>':''}</w:rPr>`:''}<w:t xml:space="preserve">${esc(r.text)}</w:t></w:r>`).join('');
 const p=(style,body,ppr='')=>`<w:p><w:pPr><w:pStyle w:val="${style}"/>${ppr}</w:pPr>${body}</w:p>`;
 const br='<w:r><w:br/></w:r>';
 const lines=(list,extra)=>list.map(l=>runs(l,extra)).join(br);
 const noBorders='<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
 const cell=(w,body,borders='')=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${borders}</w:tcPr>${body}</w:tc>`;
 const out=[];
 if(L.head){
  const addr=L.head.lines.flatMap(l=>l.split('\n'));
  out.push(`<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/></w:tblBorders><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="5000"/><w:gridCol w:w="4360"/></w:tblGrid><w:tr>${cell(5000,p('LetterFirm',runs(L.head.firm),'<w:spacing w:after="0"/>'),'<w:vAlign w:val="bottom"/>')}${cell(4360,p('LetterAddress',lines(addr)),'<w:vAlign w:val="bottom"/>')}</w:tr></w:tbl>`);
  out.push(p('Normal','','<w:spacing w:after="240"/>'));
 }
 if(L.date)out.push(p('Normal',runs(L.date),'<w:spacing w:after="0"/>'));
 if(L.send)out.push(p('Normal',runs(L.send,'<w:smallCaps/>'),'<w:spacing w:after="240"/>'));
 else if(L.date)out.push(p('Normal','','<w:spacing w:after="0"/>'));
 if(L.legend)out.push(p('LetterLegend',runs(L.legend.toLowerCase().replace(/(^|[\s·-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()))));
 if(L.to.length)out.push(p('Normal',lines(L.to),'<w:spacing w:after="240"/>'));
 if(L.re.length)out.push(`<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblLayout w:type="fixed"/>${noBorders}<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="800"/><w:gridCol w:w="8560"/></w:tblGrid><w:tr>${cell(800,p('LetterRe',runs('Re:')))}${cell(8560,p('LetterRe',lines(L.re)))}</w:tr></w:tbl>`,p('Normal','','<w:spacing w:after="0"/>'));
 if(L.salutation)out.push(p('Normal',runs(L.salutation)));
 const listIds=[];
 const blocks=list=>{for(const b of list){
  if(b.type==='heading')out.push(p('LetterHeading',runs(b.text)));
  else if(b.type==='p')out.push(p('Normal',runs(b.text)));
  else if(b.type==='quote')out.push(p('Quote',runs(b.text)));
  else if(b.type==='list')b.items.forEach((i,k)=>out.push(p('ListParagraph',runs(i.text),`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>${k===b.items.length-1?'<w:spacing w:after="160"/>':''}`)));
  else if(b.type==='numbered'){listIds.push(b.start);const id=1+listIds.length;b.items.forEach((i,k)=>out.push(p('ListParagraph',runs(i.text),`<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr>${k===b.items.length-1?'<w:spacing w:after="160"/>':''}`)));}
  else if(b.type==='terms'){
   const line=(top,bottom)=>`<w:tcBorders>${top?'<w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>':''}${bottom?'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="B5B5B5"/>':''}</w:tcBorders>`;
   const rows=b.items.map((i,k)=>i.term
    ?`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(2200,p('LetterTable',runs(i.term,'<w:b/>')),line(k===0,true))}${cell(7160,p('LetterTable',runs(String(i.rest).replace(/^[a-z]/,c=>c.toUpperCase()))),line(k===0,true))}</w:tr>`
    :`<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="9360" w:type="dxa"/><w:gridSpan w:val="2"/>${line(k===0,false)}</w:tcPr>${p('LetterTableNote',runs(i.text))}</w:tc></w:tr>`).join('');
   out.push(`<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblLayout w:type="fixed"/>${noBorders}<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="2200"/><w:gridCol w:w="7160"/></w:tblGrid>${rows}</w:tbl>`,p('Normal','','<w:spacing w:after="0"/>'));
  }
 }};
 blocks(L.body);
 if(L.closing){
  out.push(p('Normal',runs(L.closing.valediction),'<w:keepNext/><w:spacing w:before="200" w:after="0"/>'));
  out.push(p('Normal','',`<w:keepNext/><w:spacing w:after="0" w:line="${L.closing.rule?pt(40):pt(12)}" w:lineRule="exact"/>`));
  out.push(p('Normal',lines(L.closing.lines),'<w:spacing w:after="240"/>'));
 }
 for(const t of L.tail)out.push(p('LetterTail',runs(t.label+': ')+lines(String(t.text).split('\n'))));
 if(L.after.length){out.push(p('Normal','','<w:spacing w:before="240" w:after="0"/>'));blocks(L.after);}
 const fonts=`<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>`;
 const style=(id,name,ppr,rpr)=>`<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
 const sz=n=>`<w:sz w:val="${Math.round(n*2)}"/><w:szCs w:val="${Math.round(n*2)}"/>`;
 const styles=`<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${fonts}<w:color w:val="000000"/><w:sz w:val="${half}"/><w:szCs w:val="${half}"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="${pt(8)}" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${style('LetterFirm','Letter Firm','<w:spacing w:after="0"/>',`<w:b/><w:smallCaps/><w:spacing w:val="30"/>${sz(points+4)}`)}
${style('LetterAddress','Letter Address','<w:jc w:val="right"/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/>',sz(Math.max(8,points-2.5)))}
${style('LetterLegend','Letter Legend',`<w:spacing w:after="${pt(12)}"/>`,'<w:b/><w:smallCaps/><w:spacing w:val="10"/>')}
${style('LetterRe','Letter Re','<w:spacing w:after="0"/>','<w:b/>')}
${style('LetterHeading','Letter Heading',`<w:keepNext/><w:keepLines/><w:spacing w:before="${pt(13)}" w:after="${pt(5)}"/>`,'<w:b/><w:smallCaps/><w:spacing w:val="8"/>')}
${style('ListParagraph','List Paragraph',`<w:spacing w:after="${pt(3)}"/><w:ind w:left="432" w:hanging="288"/>`,'')}
${style('LetterTable','Letter Table','<w:spacing w:after="0" w:line="252" w:lineRule="auto"/>',sz(points-0.5))}
${style('LetterTableNote','Letter Table Note','<w:spacing w:before="40" w:after="0"/>',`<w:i/>${sz(points-1.5)}`)}
${style('LetterTail','Letter Enclosures','<w:spacing w:after="40"/>',sz(points-1))}
${style('Quote','Quote','<w:ind w:left="576" w:right="576"/>','<w:i/>')}
${style('Footer','footer','<w:tabs><w:tab w:val="right" w:pos="9360"/></w:tabs><w:spacing w:after="0"/>',sz(Math.max(8,points-2.5)))}
</w:styles>`;
 const level=(fmt,txt)=>`<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="432" w:hanging="288"/></w:pPr></w:lvl>`;
 const numbering=`<w:numbering xmlns:w="${W}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>${level('bullet','•')}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>${level('decimal','%1.')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${listIds.map((start,i)=>`<w:num w:numId="${2+i}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${start}"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;
 const field=code=>`<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
 const ref=L.re.find(r=>/^Our Ref\.?:/i.test(r));
 const left=[L.head?.firm,ref].filter(Boolean).map(s=>s.replace(/\*\*/g,'')).join(' · ');
 const footer=`<w:ftr xmlns:w="${W}" xmlns:r="${rel}"><w:p><w:pPr><w:pStyle w:val="Footer"/><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="999999"/></w:pBdr></w:pPr><w:r><w:t xml:space="preserve">${esc(left)}</w:t></w:r><w:r><w:tab/><w:t xml:space="preserve">Page </w:t></w:r>${field('PAGE')}<w:r><w:t xml:space="preserve"> of </w:t></w:r>${field('NUMPAGES')}</w:p></w:ftr>`;
 const document=`<w:document xmlns:w="${W}" xmlns:r="${rel}"><w:body>${out.join('')}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1440" w:bottom="1296" w:left="1440" w:header="720" w:footer="576" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 return {document,styles,numbering,footer};
}

// ---------- Excel ----------
// Row 1 is a header: bold white on navy, frozen, filterable and repeated on
// printed pages. Body cells are text-formatted (identifiers such as 0002 keep
// their zeros and nothing becomes a formula), wrapped, bordered and banded.
// Columns are sized to their content. Prints landscape, one page wide.
function sheetName(title){
 return title.replace(/[\[\]:*?/\\\x00-\x1f]/g,' ').replace(/^'+|'+$/g,'').replace(/\s+/g,' ').trim().slice(0,31).trim()||'Sheet1';
}
function sheet(title,text){
 const rows=text.replace(/\n+$/,'').split('\n');
 requireThat(rows.length<=1000,'Use up to 1,000 rows');
 const grid=rows.map(line=>{
  const cells=line.split('\t');
  requireThat(cells.length<=26,'Use up to 26 columns');
  for(const s of cells)requireThat(s.length<=32767,'Cell exceeds Excel text limit');
  return cells;
 });
 const width=Math.max(...grid.map(r=>r.length)),last=column(width-1)+rows.length;
 const widths=Array.from({length:width},(_,j)=>Math.min(60,Math.max(10,...grid.map((r,i)=>Math.max(...String(r[j]??'').split('\n').map(s=>s.length))*(i?1.05:1.2)+4))));
 const cell=(s,i,j)=>{
  const style=i===0?1:i%2?2:3;
  return s?`<c r="${column(j)}${i+1}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(s.replace(/_x([0-9a-f]{4})_/gi,'_x005F_x$1_'))}</t></is></c>`:`<c r="${column(j)}${i+1}" s="${style}"/>`;
 };
 const footer=esc('&L&8'+title.replaceAll('&','&&')+'&R&8Page &P of &N');
 const xml=`<worksheet xmlns="${base}spreadsheetml/2006/main" xmlns:r="${rel}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}"/><sheetViews><sheetView workbookViewId="0" zoomScale="110" zoomScaleNormal="110">${rows.length>1?'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/>':''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${widths.map((w,j)=>`<col min="${j+1}" max="${j+1}" width="${w.toFixed(1)}" customWidth="1"/>`).join('')}</cols><sheetData>${grid.map((cells,i)=>`<row r="${i+1}"${i===0?' ht="26" customHeight="1"':''}>${Array.from({length:width},(_,j)=>cell(cells[j]??'',i,j)).join('')}</row>`).join('')}</sheetData>${rows.length>1?`<autoFilter ref="A1:${last}"/>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>${footer}</oddFooter></headerFooter></worksheet>`;
 const border='<border><left style="thin"><color rgb="FFD3DAE4"/></left><right style="thin"><color rgb="FFD3DAE4"/></right><top style="thin"><color rgb="FFD3DAE4"/></top><bottom style="thin"><color rgb="FFD3DAE4"/></bottom><diagonal/></border>';
 const styles=`<styleSheet xmlns="${base}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F6FA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${border}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1" indent="1"/></xf><xf numFmtId="49" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1" indent="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 const name=sheetName(title),ref=`'${name.replaceAll("'","''")}'`;
 const names=`<definedNames>${rows.length>1?`<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${esc(ref)}!$A$1:$${column(width-1)}$${rows.length}</definedName>`:''}<definedName name="_xlnm.Print_Titles" localSheetId="0">${esc(ref)}!$1:$1</definedName></definedNames>`;
 return {xml,styles,name,names};
}
export function office(input){
 only(input,['format','title','text','layout','font','size']);
 const {format,title,text,layout,font,size}=input;
 requireThat(layout===undefined||layout==='letter','Invalid layout');
 requireThat(font===undefined||font===''||letterFonts.includes(font),'Invalid font');
 requireThat(size===undefined||size===''||letterSizes.includes(size),'Invalid size');
 requireThat(['docx','xlsx','pptx'].includes(format),'Invalid format');
 for(const value of [cleanText(title,'title',2000),cleanText(text,'draft')]){
  requireThat(value.trim()&&!/[\x01-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(value)&&value.split('\n').length<=3000,'Enter a title and valid content up to 3,000 lines');
 }
 const parts={},types=[];
 function part(path,type,xml){
  parts[path]=xml;
  types.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`);
 }
 function relationships(path,pairs){
  parts[path]=`<Relationships xmlns="${base}package/2006/relationships">${pairs.map(([type,target],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
 }
 const root={docx:'word/document.xml',xlsx:'xl/workbook.xml',pptx:'ppt/presentation.xml'}[format];
 relationships('_rels/.rels',[['officeDocument',root]]);
 if(format==='docx'){
  const m=layout==='letter'?letterDoc(text,font||'Cambria',Number(size||11)):memo(title,text,font||'Calibri',Number(size||11));
  part(root,'wordprocessingml.document.main',m.document);
  part('word/styles.xml','wordprocessingml.styles',m.styles);
  part('word/numbering.xml','wordprocessingml.numbering',m.numbering);
  part('word/footer1.xml','wordprocessingml.footer',m.footer);
  relationships('word/_rels/document.xml.rels',[['styles','styles.xml'],['numbering','numbering.xml'],['footer','footer1.xml']]);
 }
 if(format==='xlsx'){
  const book=sheet(title,text);
  part(root,'spreadsheetml.sheet.main',`<workbook xmlns="${base}spreadsheetml/2006/main" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets><sheet name="${esc(book.name)}" sheetId="1" r:id="rId1"/></sheets>${book.names}</workbook>`);
  relationships('xl/_rels/workbook.xml.rels',[['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]);
  part('xl/worksheets/sheet1.xml','spreadsheetml.worksheet',book.xml);
  part('xl/styles.xml','spreadsheetml.styles',book.styles);
 }
 if(format==='pptx')presentation({title,text,part,relationships,base,rel,esc});
 parts['[Content_Types].xml']=`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types.join('')}</Types>`;
 return zip(parts);
}
