import {requireThat} from './validation.js';

const fill='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
function theme(ns){
 const colors={dk1:'14233E',lt1:'FFFFFF',dk2:'20345B',lt2:'F1F5FC',accent1:'3059BA',accent2:'129079',accent3:'7257BC',accent4:'C15635',accent5:'4B7792',accent6:'6C80CE',hlink:'224C9E',folHlink:'673DA5'};
 const fonts=['major','minor'].map(k=>`<a:${k}Font><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:${k}Font>`).join('');
 return `<a:theme xmlns:a="${ns}" name="TaskForge"><a:themeElements><a:clrScheme name="Harbor">${Object.entries(colors).map(([k,c])=>`<a:${k}><a:srgbClr val="${c}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="Office">${fonts}</a:fontScheme><a:fmtScheme name="Simple"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${('<a:ln w="12700">'+fill+'</a:ln>').repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}
export function presentation({title,text,part,relationships,base,rel,esc}){
 const slides=text.split(/^---[ \t]*$/m).map(s=>s.trim().split('\n'));
 requireThat(slides.length<=50&&slides.every(lines=>lines[0]&&lines.length<=10&&lines.join('').length<=600),'Use up to 50 slides, each with a heading, 10 lines and 600 characters maximum.');
 const a=base+'drawingml/2006/main';
 const ns=`xmlns:p="${base}presentationml/2006/main" xmlns:a="${a}" xmlns:r="${rel}"`;
 const tree=body=>`<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name="Group"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${body}</p:spTree></p:cSld>`;
 const layout=['slideLayout','../slideLayouts/slideLayout1.xml'];
 const master=['slideMaster','../slideMasters/slideMaster1.xml'];
 part('ppt/theme/theme1.xml','theme',theme(a));
 part('ppt/slideMasters/slideMaster1.xml','presentationml.slideMaster',`<p:sldMaster ${ns}>${tree('')}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`);
 relationships('ppt/slideMasters/_rels/slideMaster1.xml.rels',[layout,['theme','../theme/theme1.xml']]);
 part('ppt/slideLayouts/slideLayout1.xml','presentationml.slideLayout',`<p:sldLayout ${ns} type="blank" preserve="1">${tree('')}</p:sldLayout>`);
 relationships('ppt/slideLayouts/_rels/slideLayout1.xml.rels',[master]);
 part('ppt/presentation.xml','presentationml.presentation.main',`<p:presentation ${ns}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_,i)=>`<p:sldId id="${256+i}" r:id="rId${2+i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`);
 relationships('ppt/_rels/presentation.xml.rels',[['slideMaster','slideMasters/slideMaster1.xml'],...slides.map((_,i)=>['slide','slides/slide'+(i+1)+'.xml'])]);
 // Layout in EMU on a 16:9 slide: a navy edge, the heading over a short
 // teal rule, bulleted body text and a footer with the deck title and page.
 const shape=(id,x,y,cx,cy,color)=>`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
 const textBox=(id,x,y,cx,cy,anchor,paragraphs)=>`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" rIns="0" tIns="0" bIns="0" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragraphs}</p:txBody></p:sp>`;
 const run=(value,size,color,bold)=>`<a:r><a:rPr lang="en-US" sz="${size}" b="${bold?1:0}" dirty="0"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${esc(value)}</a:t></a:r>`;
 const bullet=(line,level)=>{
  const m=/^(\s*)[-*•] (.*)$/.exec(line),sub=level||m&&m[1].length>=2;
  const value=m?m[2]:line.trim();
  if(!value)return '<a:p><a:pPr><a:buNone/></a:pPr><a:endParaRPr lang="en-US" sz="1200"/></a:p>';
  return `<a:p><a:pPr marL="${sub?685800:342900}" indent="-285750"><a:lnSpc><a:spcPct val="110000"/></a:lnSpc><a:spcAft><a:spcPts val="${sub?600:1000}"/></a:spcAft><a:buClr><a:srgbClr val="${sub?'7A8BA3':'129079'}"/></a:buClr><a:buFont typeface="Arial"/><a:buChar char="${sub?'–':'•'}"/></a:pPr>${run(value,sub?1700:2000,'334155',false)}</a:p>`;
 };
 slides.forEach(([heading,...body],i)=>{
  const boxes=shape(2,0,0,182880,6858000,'1F3864')
   +textBox(3,731520,420000,10728960,1000000,'b',`<a:p><a:pPr><a:lnSpc><a:spcPct val="95000"/></a:lnSpc></a:pPr>${run(heading,3000,'1F3864',true)}</a:p>`)
   +shape(4,731520,1530000,822960,54864,'129079')
   +textBox(5,731520,1800000,10728960,4200000,'t',body.length?body.map(line=>bullet(line,0)).join(''):'<a:p><a:endParaRPr lang="en-US" sz="2000"/></a:p>')
   +shape(6,731520,6217920,10728960,9525,'D3DAE4')
   +textBox(7,731520,6309360,8500000,280000,'ctr',`<a:p>${run(title,1100,'6B7A90',false)}</a:p>`)
   +textBox(8,9601200,6309360,1859280,280000,'ctr',`<a:p><a:pPr algn="r"/>${run((i+1)+' / '+slides.length,1100,'6B7A90',false)}</a:p>`);
  part('ppt/slides/slide'+(i+1)+'.xml','presentationml.slide',`<p:sld ${ns}>${tree(boxes)}</p:sld>`);
  relationships('ppt/slides/_rels/slide'+(i+1)+'.xml.rels',[layout]);
 });
}
