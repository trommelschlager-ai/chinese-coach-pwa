'use strict';
// Separate the live document redirect contract from the legacy in-page engine tests.
// JSDOM cannot navigate to another HTML document, so exercise the exact source
// with an injected location, then test the legacy engine without that bootstrap.
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=function legacyEngineDocument(html){
 const pattern=/<script>\s*(if \(\[null,'welcome'\]\.includes\(new URLSearchParams\(location\.search\)\.get\('view'\)\)\) location\.replace\('\.\/hsk-course-cover\.html\?level=2'\);)\s*<\/script>/;
 const match=html.match(pattern);
 assert(match,'Public HSK2 entry must retain the approved cover redirect');
 for(const [search,expected] of [['','./hsk-course-cover.html?level=2'],['?view=welcome','./hsk-course-cover.html?level=2'],['?view=map',null],['?view=lesson',null]]){
  let called=null;
  vm.runInNewContext(match[1],{URLSearchParams,location:{search,replace(url){assert.equal(called,null);called=url}}});
  assert.equal(called,expected,'HSK2 entry route for '+search);
 }
 return html.replace(pattern,'');
};
