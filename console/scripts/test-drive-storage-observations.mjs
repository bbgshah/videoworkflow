import assert from 'node:assert/strict';
import {test} from 'node:test';
import {projectDriveStorageObservation,DRIVE_STORAGE_ROW} from '../worker/drive-storage-observations.js';
const at='2026-01-01T12:00:00Z',now=Date.parse(at);
const a={id:'drive-1',profile:'googledrive_fixture_a',email:'first@example.test',observedAt:at,rosterVerifiedAt:'2026-01-01T11:30:00Z',limitBytes:100,usageBytes:120,usageInDriveBytes:50,usageInDriveTrashBytes:0};
const b={...a,id:'drive-2',profile:'googledrive_fixture_b',email:'second@example.test',observedAt:'2026-01-01T11:50:00Z',limitBytes:null,usageBytes:0,usageInDriveBytes:0,usageInDriveTrashBytes:0};
const roster=[a,b].map(({profile,email})=>({profile,email}));
const payload=()=>({schema:1,source:'drive_storage_quota_verified',period:'point_in_time',observedAt:at,accounts:[{...a},{...b}]});
const project=(v=payload(),r=roster,rosterUpdated=at,t=now,updated=v.observedAt)=>projectDriveStorageObservation({payload:JSON.stringify(v),updated,rosterUpdated,rosterProfiles:JSON.stringify(r)},t);
test('verified email and exact storage values paired, no raw roster selectors returned',()=>{
 assert.equal(DRIVE_STORAGE_ROW,'drive_storage_observation');
 const p=project();assert.deepEqual(p.accounts.map(x=>x.email),[a.email,b.email]);
 assert.equal(p.accounts[0].usageBytes,120);assert.equal(p.accounts[0].limitBytes,100);
 assert.equal(p.accounts[1].limitBytes,null);assert.equal(p.accounts[1].usageBytes,0);
 assert.equal(p.accounts[0].profile,undefined);assert.equal(p.accounts[0].rosterVerifiedAt,undefined);
 assert.equal(p.accounts[0].stale,false);assert.equal(p.observedAt,'2026-01-01T12:00:00.000Z');
 assert.equal(p.total,undefined);assert.equal(p.github,undefined);
});
test('fresh active roster, same profile and email required; expired or revoked pairs filtered',()=>{
 assert.equal(project(payload(),roster,'2026-01-01T10:49:00Z'),null);
 const only=project(payload(),[roster[1]]);assert.deepEqual(only.accounts.map(x=>x.email),[b.email]);assert.equal(only.observedAt,'2026-01-01T11:50:00.000Z');
 assert.deepEqual(project(payload(),[{profile:a.profile,email:'changed@example.test'},roster[1]]).accounts.map(x=>x.email),[b.email]);
 assert.deepEqual(project(payload(),[...roster,{profile:'googledrive_other',email:a.email}]).accounts.map(x=>x.email),[b.email]);
 const then=Date.parse('2026-01-01T17:55:00Z'),fresh='2026-01-01T17:55:00Z';
 assert.deepEqual(project(payload(),roster,fresh,then).accounts.map(x=>x.email),[a.email]);
 assert.equal(project(payload(),roster,'2026-01-01T18:00:00Z',Date.parse('2026-01-01T18:00:00Z')),null);
});
test('reject malformed identity, duplicates, unexpected fields and invalid timestamps',()=>{
 const bad=[
  v=>{v.source='unverified'},v=>{v.secret='fixture'},v=>{v.accounts[0].token='fixture'},
  v=>{v.accounts[0].email='a..b@example.test'},v=>{v.accounts[0].email='<img>@example.test'},
  v=>{v.accounts[0].profile='secret'},v=>{v.accounts[0].id='drive-21'},
  v=>{v.accounts[1].id=a.id},v=>{v.accounts[1].profile=a.profile},v=>{v.accounts[1].email=a.email},
  v=>{v.accounts[0].usageBytes='120'},v=>{v.accounts[0].usageBytes=-1},
  v=>{v.accounts[0].usageInDriveTrashBytes=51},v=>{v.accounts[0].usageBytes=1e15+1},
  v=>{v.accounts[0].observedAt='2026-01-01T12:00:06Z'},v=>{v.accounts[0].rosterVerifiedAt='2026-01-01T10:00:00Z'},
  v=>{v.observedAt='2026-01-01T11:50:00Z'},v=>{v.accounts=[]}
 ];
 for(const change of bad){const v=payload();change(v);assert.equal(project(v),null,change.toString())}
 assert.equal(project(payload(),roster,at,now,'2026-01-01T12:00:01Z'),null);
 assert.equal(project(payload(),Array.from({length:21},()=>roster[0])),null);
 assert.equal(project(payload(),[{...roster[0],key:'fixture'},roster[1]]),null);
});
