import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SOUND_NAMES,NIGHT_LEVEL,isEnabled,ambienceOn,setAmbience} from '../src/sound.js';

test('city sounds: door and night ambience exist, synthesized, and stay off by default',()=>{
 assert.ok(SOUND_NAMES.includes('door')&&SOUND_NAMES.includes('night'));
 assert.equal(isEnabled(),false);setAmbience(true);assert.equal(ambienceOn(),false,'asking for ambience does nothing while sound is off');setAmbience(false);
 for(const v of Object.values(NIGHT_LEVEL))assert.ok(v>0&&v<=.02,'soft');
 const src=fs.readFileSync('src/sound.js','utf8');
 assert.doesNotMatch(src,/\.(mp3|wav|ogg|m4a)\b|fetch\(|decodeAudioData/);
 assert.match(src,/document\.hidden/);
 const city=fs.readFileSync('src/PunchCity.jsx','utf8');
 assert.match(city,/<SoundToggle\/>/);assert.match(city,/sound\('step'\)/);assert.match(city,/sound\('door'\)/);assert.match(city,/setAmbience\(true\)/);
});
