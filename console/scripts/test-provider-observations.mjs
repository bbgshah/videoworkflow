import assert from 'node:assert/strict';
import {test} from 'node:test';
import {projectProviderObservations,PROVIDER_OBSERVATIONS_ROW,PROVIDER_OBSERVATIONS_MAX_AGE} from '../worker/provider-observations.js';
const at='2026-01-01T12:00:00Z',now=Date.parse(at),soon='2026-01-01T12:01:00Z',later='2026-01-01T12:25:00Z';
const fixture=()=>({
 schema:1,observedAt:at,
 github:{source:'github_oauth_rate_limit',period:'current_rate_limit_window',observedAt:at,buckets:{
  core:{limit:100,used:3,remaining:97,resetAt:later},graphql:{limit:50,used:0,remaining:50,resetAt:soon},search:null,code_search:{limit:5,used:5,remaining:0,resetAt:later}}},
 drive:{source:'drive_storage_quota',period:'point_in_time',observedAt:at,accounts:[
  {id:'drive-1',observedAt:at,limitBytes:100,usageBytes:120,usageInDriveBytes:40,usageInDriveTrashBytes:5},
  {id:'drive-2',observedAt:'2026-01-01T11:00:00Z',limitBytes:null,usageBytes:0,usageInDriveBytes:0,usageInDriveTrashBytes:0}]},
 vidiq:{source:'vidiq_credit_balance',period:'current_credit_balance',observedAt:at,type:'limited',totalCredits:12,renewableCredits:7,maxRenewableCredits:10,renewableResetsAt:'2026-01-01T13:00:00.123456Z',addOnCredits:5,maxAddOnCredits:10}
});
const get=(v=fixture(),t=now,updated=v.observedAt)=>projectProviderObservations({payload:JSON.stringify(v),updated},t);
test('one explicit owner-only source row, exact labels and non-inferred values',()=>{
 assert.equal(PROVIDER_OBSERVATIONS_ROW,'provider_observations');
 const v=get();assert.equal(v.observedAt,'2026-01-01T12:00:00.000Z');
 assert.equal(v.github.buckets.core.remaining,97);assert.equal(v.github.buckets.graphql.used,0);assert.equal(v.github.buckets.search,null);
 assert.equal(v.github.buckets.code_search.remaining,0);assert.equal(v.github.buckets.core.status,'observed');
 assert.equal(v.drive.accounts[0].usageBytes,120);assert.equal(v.drive.accounts[0].limitBytes,100);assert.equal(v.drive.accounts[1].limitBytes,null);assert.equal(v.drive.accounts[1].usageBytes,0);
 assert.equal(v.vidiq.totalCredits,12);assert.equal(v.vidiq.renewableResetsAt,'2026-01-01T13:00:00.123456Z');
 assert.equal(v.vidiq.plan,undefined);assert.equal(v.github.total,undefined);assert.equal(v.drive.total,undefined);assert.equal(v.drive.accounts[0].email,undefined);
});
test('per-bucket reset and independent source snapshots age without fake freshness',()=>{
 const expired=get(fixture(),Date.parse(soon));
 assert.equal(expired.github.buckets.graphql.stale,true);assert.equal(expired.github.buckets.graphql.status,'stale');
 assert.equal(expired.github.buckets.core.stale,false);assert.equal(expired.github.stale,true);
 assert.equal(expired.github.buckets.graphql.remaining,50); // historical observation, not recomputed
 assert.equal(expired.drive.stale,false);
 const renewal=get(fixture(),Date.parse('2026-01-01T13:00:00.124Z'));
 assert.equal(renewal.vidiq.stale,true);assert.equal(renewal.vidiq.totalCredits,12);
 const age=get(fixture(),now+PROVIDER_OBSERVATIONS_MAX_AGE);
 assert.equal(age.github.stale,true);assert.equal(age.drive.stale,true);assert.equal(age.vidiq.stale,true);
 const partial=fixture();partial.github.observedAt='2026-01-01T11:00:00Z';
 assert.equal(get(partial).github.observedAt,'2026-01-01T11:00:00.000Z');
});
test('unknown values remain null; unlimited credit identity not inferred',()=>{
 const v=fixture();v.github.buckets.core={limit:null,used:null,remaining:null,resetAt:null};
 v.drive.accounts[0].limitBytes=null;v.drive.accounts[0].usageBytes=null;
 v.vidiq={...v.vidiq,type:'unlimited',totalCredits:null,renewableCredits:null,maxRenewableCredits:null,renewableResetsAt:null};
 const p=get(v);assert.equal(p.github.buckets.core.status,'unavailable');assert.equal(p.github.buckets.core.limit,null);
 assert.equal(p.drive.accounts[0].usageBytes,null);assert.equal(p.vidiq.type,'unlimited');assert.equal(p.vidiq.totalCredits,null);
 const only=fixture();only.github=null;only.vidiq=null;assert.equal(get(only).github,null);assert.equal(get(only).vidiq,null);
});
test('strict format and timestamp fences reject malformed snapshots, never leak unexpected values',()=>{
 const changes=[
  v=>{v.schema=2},v=>{v.apiKey='credential-not-accepted'},v=>{delete v.github;delete v.vidiq;v['github,vidiq']=null},
  v=>{v.github.buckets.enterprise_token_inventory={}},v=>{v.github.buckets.core.token='not-accepted'},
  v=>{v.github.buckets.core.used=-1},v=>{v.github.buckets.core.remaining=98},v=>{v.github.buckets.core.limit='100'},
  v=>{v.github.buckets.core.limit=1e12+1},v=>{v.github.buckets.core.resetAt='2030-01-01T00:00:00Z'},
  v=>{v.github.period='lifetime'},v=>{v.drive.accounts[0].email='not-accepted@example.invalid'},
  v=>{v.drive.accounts[0].id='googledrive_not-accepted'},v=>{v.drive.accounts[1].id='drive-1'},
  v=>{v.drive.accounts[0].usageBytes=1e15+1},v=>{v.drive.accounts[0].usageInDriveTrashBytes=41},
  v=>{v.drive.observedAt='2026-01-01T11:00:00Z'},v=>{v.vidiq.plan='Guess'},
  v=>{v.vidiq.totalCredits=13},v=>{v.vidiq.maxAddOnCredits=4},
  v=>{v.vidiq.type='unlimited'},v=>{v.vidiq.renewableResetsAt='2026-02-31T12:00:00Z'},
  v=>{v.observedAt='2026-01-01T12:00:06Z'},v=>{v.github.observedAt='2026-01-01T12:00:06Z'},
  v=>{v.github=null;v.drive=null;v.vidiq=null}
 ];
 for(const change of changes){const v=fixture();change(v);assert.equal(get(v),null,change.toString());}
 assert.equal(get(fixture(),now,'2026-01-01T12:00:01Z'),null);
 assert.equal(projectProviderObservations({payload:'{"x":'+JSON.stringify('x'.repeat(17000))+'}',updated:at},now),null);
 assert.equal(projectProviderObservations({payload:'not json',updated:at},now),null);
});
