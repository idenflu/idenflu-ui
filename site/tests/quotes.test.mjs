import assert from 'node:assert/strict';
import {join} from 'node:path';
import {test} from 'node:test';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

// The amounts and the example server of the quotes template.
const {build}=packageRequire('esbuild');
const {outputFiles}=await build({
  stdin:{contents:['rules','data','api'].map(name=>`export * from './${name}';`).join('\n'),resolveDir:join(siteRoot,'templates/quotes'),loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node',target:'es2022',
});
const {lineOf,totalsOf,koreanAmount,money,check,maxItems,createItem,createValues,quotes,createQuotesApi}=
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

const item=(quantity,price,discountRate=null)=>({...createItem(),name:'품목',quantity,price,discountRate});
const totals=(items,tax='excluded',discount=null)=>totalsOf({items,tax,discount});
const values=(change={})=>({...createValues(),title:'견적',customerId:'P-01',contact:'담당자',items:[item('1','1000')],...change});
const fields=change=>check(values(change)).map(issue=>issue.field);
const field=(target,name)=>`${target.key}-${name}`;

test('a line keeps decimals exact and drops what is below one won',()=>{
  assert.deepEqual(lineOf(item('3','3335','10')),{gross:10005n,discount:1000n,amount:9005n});
  // 1.15 * 100 is 114.99999999999999 as a number.
  assert.equal(lineOf(item('1.15','100')).amount,115n);
  assert.equal(lineOf(item('0.5','333')).amount,166n);
  assert.equal(lineOf(item('1','1000','12.34')).amount,877n);
  assert.equal(lineOf(item('2','500','100')).amount,0n);
  assert.equal(lineOf(item(null,null)).amount,0n);
  assert.equal(lineOf(item('99999.99','10000000000')).amount,999999900000000n);
});

test('totals subtract both discounts, then the tax of each mode',()=>{
  const items=[item('3','3335','10'),item('2','1000')];
  assert.deepEqual(totals(items,'excluded','5'),{gross:12005n,lineDiscount:1000n,extraDiscount:5n,net:11005n,supply:11000n,vat:1100n,total:12100n});
  const included=totals([item('1','10000')],'included');
  assert.deepEqual([included.supply,included.vat,included.total],[9091n,909n,10000n]);
  const exempt=totals([item('1','10009')],'exempt');
  assert.deepEqual([exempt.supply,exempt.vat,exempt.total],[10009n,0n,10009n]);
  assert.equal(totals([item('1','19')]).vat,1n);
  for(let price=1;price<500;price+=1) for(const tax of ['excluded','included','exempt']) {
    const {supply,vat,total}=totals([item('1',String(price))],tax);
    assert.equal(supply+vat,total);
    if(tax!=='excluded') assert.equal(total,BigInt(price));
  }
  // Fifty of the largest lines are past the integers a number holds exactly.
  const largest=totals(Array.from({length:maxItems},()=>item('99999','9999999999')),'exempt').total;
  assert.equal(largest,BigInt(maxItems)*99999n*9999999999n);
  assert.ok(largest>BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(money(largest),'49,999,499,995,000,050원');
});

test('amounts are spelled in Korean',()=>{
  for(const [amount,text] of [[0n,'영'],[10n,'일십'],[10005n,'일만오'],[1250000n,'일백이십오만'],[3506600n,'삼백오십만육천육백'],[100000001n,'일억일'],[10n**16n,'일경']])
    assert.equal(koreanAmount(amount),text);
});

test('the check lists problems in the order of the screen',()=>{
  assert.deepEqual(fields(),[]);
  const blank=createValues();
  assert.deepEqual(check({...blank,quotedOn:null,validUntil:null}).map(issue=>issue.field),
    ['title','customerId','contact','quotedOn','validUntil',field(blank.items[0],'name'),field(blank.items[0],'price')]);
  assert.deepEqual(fields({quotedOn:'2026-12-27',validUntil:'2026-12-26'}),['validUntil']);
  assert.deepEqual(fields({quotedOn:'2026-12-27',validUntil:'2026-12-27'}),[]);
  const none=item('0','1000'), over=item('1','1000','100.01');
  assert.deepEqual(fields({items:[none,over]}),[field(none,'quantity'),field(over,'discountRate')]);
  assert.deepEqual(fields({discount:'1001'}),['discount']);
  assert.deepEqual(fields({discount:'1000'}),['discount']);
  assert.deepEqual(fields({discount:'999'}),[]);
  const free=item('1','0');
  assert.deepEqual(fields({items:[free]}),[field(free,'price')]);
  assert.deepEqual(fields({items:[free,item('1','500')]}),[],'a free line is allowed beside a paid one');
});

test('the server checks again, keeps issued quotes and copies the customer into them',async()=>{
  const api=createQuotesApi(false), {signal}=new AbortController();
  const draft=await api.saveDraft(null,{...createValues(),title:'초안'});
  const again=await api.saveDraft(draft.id,values());
  assert.equal(again.id,draft.id);
  assert.equal(again.workspace.quotes.length,quotes.length+1);
  await assert.rejects(api.issue(draft.id,values({title:''})),error=>error.field==='title');
  await assert.rejects(api.issue(draft.id,values({quotedOn:'2020-01-01',validUntil:'2020-01-02'})),error=>error.field==='validUntil');
  await assert.rejects(api.issue(draft.id,values({customerId:'P-99'})),error=>error.field==='customerId');
  const issued=await api.issue(draft.id,values());
  await assert.rejects(api.saveDraft(issued.id,values()),/이미 발행한/);
  await api.removeDraft(issued.id);
  const [customer]=issued.workspace.customers;
  await assert.rejects(api.saveCustomer(null,{...customer,businessNumber:'0000000012'}),error=>error.field==='businessNumber');
  const renamed=await api.saveCustomer(customer.id,{...customer,name:'새 이름'});
  assert.equal(renamed.workspace.customers[0].name,'새 이름');
  const {quotes:latest}=await api.load(signal);
  assert.equal(latest.find(quote=>quote.id===issued.id).recipient.name,customer.name);
});
