import test from 'node:test';
import assert from 'node:assert/strict';
import {folded,quote,knownSum,selectRows} from '../web/model.mjs';
test('Filtering combines accent-insensitive search with structured values',()=>{
 const r={kind:'Office',status:'Owned',owner:'Agency',search:folded('Étage Halifax')};
 assert.deepEqual(selectRows([r],'etage HAL','Office','','Agency',()=>true),[r]);
 assert.deepEqual(selectRows([r],'etage','','Leased','',()=>true),[]);
});
test('Blank figures and zeroes remain distinct',()=>{assert.equal(knownSum([null]),null);assert.equal(knownSum([null,0]),0);assert.equal(quote('a"b'),'"a""b"')});

import {stepStreak} from '../web/model.mjs';
test('a gap, ambiguous year or changed step ends the series',()=>{
 assert.equal(stepStreak([['2025-2026','07'],['2024-2025','07'],['2024-2025','07'],['2022-2023','07']]),2);
 assert.equal(stepStreak([['2025-2026','07'],['2025-2026','08']]),0);
 assert.equal(stepStreak([['2025-2026',''],['2024-2025','07']]),0);
});

import {annualTotals} from '../web/model.mjs';
test('year bars combine organizations, keep missing values and show conflicting steps',()=>{
 const result=annualTotals([
  ['2021-2022','08',100,null,0,0,'A'],
  ['2021-2022','07',0,250,0,0,'B'],
  ['2019-2020','',null,null,null,null,'A'],
  ['2018-2019','03',0,0,0,0,'A']
 ]);
 assert.deepEqual(result,[
  {year:'2021-2022',steps:'08, 07',total:350,partial:true},
  {year:'2019-2020',steps:'',total:null,partial:false},
  {year:'2018-2019',steps:'03',total:0,partial:false}
 ]);
});

import {propertyLink} from '../web/project.mjs';
test('use a full regional property key instead of free text',()=>{
 assert.equal(propertyLink({group:'NS',property:'02366'}),'https://coolcode.ca/federal-property-atlas/compare/?region=NS&property=02366#results');
 for(const property of ['','0','7411','00000','A0161','001234'])assert.equal(propertyLink({group:'NS',property}),null);
});
