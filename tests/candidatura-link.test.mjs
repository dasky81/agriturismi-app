import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizzaLink,validaCandidatura} from "../lib/candidatura-link.ts";
const base={email:" HOST@Example.it ",links:["https://example.it"],accetto:true};
test("email and source links are normalized",()=>assert.deepEqual(validaCandidatura(base),{email:"host@example.it",links:["https://example.it/"],accetto:true}));
test("one required link, optional blanks and duplicate links",()=>assert.deepEqual(validaCandidatura({...base,links:["","https://example.it/","https://example.it","https://www.facebook.com/example"]}).links,["https://example.it/","https://www.facebook.com/example"]));
test("invalid inputs rejected",()=>{for(const p of [{links:[]},{links:[""]},{links:Array(5).fill("https://example.it")},{accetto:false},{email:"bad"},{links:["javascript:alert(1)"]},{links:["https://user:secret@example.it"]},{links:["https://127.0.0.1/test"]},{links:["https://192.168.1.1/test"]},{links:["https://example.it/"+ "a".repeat(501)]}])assert.throws(()=>validaCandidatura({...base,...p}));});
test("approved paths are not fetched or rewritten beyond URL normalization",()=>assert.equal(normalizzaLink("https://www.booking.com/hotel/it/test.html?x=1"),"https://www.booking.com/hotel/it/test.html?x=1"));
