import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packageRequire,siteRoot} from '../scripts/runtime.mjs';

// The branching, validation and counting rules of the surveys template, shared by its screens and example server.
const {build}=packageRequire('esbuild');
const bundled=await build({
  stdin:{contents:['rules','data','api'].map(name=>`export * from './${name}';`).join('\n'),resolveDir:join(siteRoot,'templates/surveys'),loader:'ts'},
  bundle:true,write:false,format:'esm',platform:'node',
});
const {applyConditions,checkAnswers,checkSurvey,conditionText,summarize,surveys,responses,createSurvey,createSurveysApi}=
  await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const education=surveys.find(item=>item.id==='SV-104'), {questions}=education;
const ids=items=>items.map(item=>item.id);
const {signal}=new AbortController();

test('a hidden answer is dropped and no longer opens the questions behind it',()=>{
  const answers={attended:['o1'],score:['1'],regret:[' 짧았습니다 '],reason:['o1']};
  const shown=applyConditions(questions,answers);
  assert.deepEqual(ids(shown.visible),['attended','score','regret','topics']);
  assert.deepEqual(shown.recorded,{attended:['o1'],score:['1'],regret:['짧았습니다']});
  const switched=applyConditions(questions,{...answers,attended:['o2']});
  assert.deepEqual(ids(switched.visible),['attended','reason','topics']);
  assert.deepEqual(switched.recorded,{attended:['o2'],reason:['o1']});
});

test('only visible required questions are checked and unknown choices do not count',()=>{
  const fields=answers=>checkAnswers(questions,answers).map(issue=>issue.field);
  assert.deepEqual(fields({}),['attended']);
  assert.deepEqual(fields({attended:['o9']}),['attended']);
  assert.deepEqual(fields({attended:['o1'],score:['2'],regret:['   ']}),['regret']);
  assert.deepEqual(fields({attended:['o1'],score:['5']}),[]);
  // One choice is kept for a single question even when a request sends more.
  assert.deepEqual(applyConditions(questions,{attended:['o2','o1']}).recorded,{attended:['o1']});
});

test('a condition needs an earlier question with choices',()=>{
  const [attended,score,...rest]=questions;
  assert.deepEqual(checkSurvey(education),[]);
  assert.deepEqual(checkSurvey({...education,questions:[score,attended,...rest]}).map(issue=>issue.field),['score-condition']);
  assert.deepEqual(checkSurvey({...education,questions:[{...attended,type:'text'},score]}).map(issue=>issue.field),['score-condition']);
  assert.deepEqual(checkSurvey({...education,questions:[attended,{...score,condition:{question:'attended',values:['gone']}}]}).map(issue=>issue.field),['score-values']);
  assert.equal(conditionText(questions,1),'1번에서 ‘참석함’ 선택 시 표시');
  assert.equal(applyConditions([score,attended],{attended:['o1'],score:['4']}).visible.length,1);
  const blank=createSurvey(), [question]=blank.questions;
  assert.deepEqual(checkSurvey(blank).map(issue=>issue.field),['title',`${question.id}-title`,...question.options.map(option=>`${question.id}-${option.id}`)]);
  assert.deepEqual(checkSurvey({...blank,title:'조사',questions:[]}).map(issue=>issue.field),['add']);
});

test('the example responses follow the conditions of their surveys',()=>{
  for(const {survey,answers} of responses) {
    const source=surveys.find(item=>item.id===survey);
    assert.deepEqual(applyConditions(source.questions,answers).recorded,answers);
    assert.deepEqual(checkAnswers(source.questions,answers),[]);
  }
});

test('people who never saw a question are not counted as skipping it',()=>{
  const list=[{attended:['o1'],score:['2'],regret:['a']},{attended:['o1'],score:['5'],topics:['o1','o2']},{attended:['o2'],reason:['o1'],score:['1']}].map(answers=>({answers}));
  const [,score,regret,,topics]=summarize(questions,list);
  assert.deepEqual([score.shown,score.answered,score.average],[2,2,3.5]);
  assert.deepEqual([regret.shown,regret.texts],[1,['a']]);
  assert.deepEqual([topics.shown,topics.answered,topics.counts.map(item=>item.count)],[3,1,[1,1,0,0]]);
  assert.equal(summarize(questions,[])[1].average,null);
});

test('the server repeats the rules: hidden answers, repeated requests and published surveys',async()=>{
  const api=createSurveysApi(false), total=async()=>(await api.results('SV-104',null,signal)).total;
  const answers={attended:['o2'],reason:['o1'],score:['1'],regret:['x']};
  const first=await api.submit('SV-104','one',answers);
  assert.deepEqual(first.answers,{attended:['o2'],reason:['o1']});
  await api.submit('SV-104','one',answers);
  assert.equal(await total(),49);
  await assert.rejects(api.submit('SV-104','two',{attended:['o1']}),error=>error.field==='score');
  await api.setStatus('SV-104','closed');
  await assert.rejects(api.submit('SV-104','three',answers),/마감/);
  // A request repeated after the survey closed was already stored, so it still succeeds.
  await api.submit('SV-104','one',answers);
  await assert.rejects(api.save('SV-104',education),/게시한 설문/);
  const filtered=await api.results('SV-104',{question:'attended',value:'o2'},signal);
  assert.deepEqual([filtered.matched,filtered.questions[1].shown],[9,0]);
  const copy=await api.duplicate('SV-104'), draft=copy.surveys.find(item=>item.id===copy.id);
  assert.deepEqual([draft.status,draft.responses,draft.questions],['draft',0,questions]);
  await assert.rejects(api.publish(copy.id,{...education,title:' '}),error=>error.field==='title');
  assert.equal((await api.removeDraft('SV-104')).length,5);
  assert.deepEqual(await createSurveysApi(true).list(signal),[]);
});
