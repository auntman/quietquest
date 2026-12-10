'use strict';
const AUDIO_CHANNELS=['music','ambient','arrival','rare','finish'];
let playbackContext=null,melodyIndex=0,musicAt=0,ambientAt=0;
function preparePlayback(){
 if(!run||run.off||!AUDIO_CHANNELS.some(key=>Number($('audio-'+key).value)))return;
 try{
  playbackContext??=new AudioContext();
  if(playbackContext.state==='suspended')playbackContext.resume().catch(()=>{});
 }catch{}
}
function playCue(channel,frequency,length,type='sine'){
 const volume=Number($('audio-'+channel).value)/100,ac=playbackContext;
 if(!volume||!ac||ac.state!=='running')return;
 const tone=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime;
 tone.type=type;tone.frequency.value=frequency;
 gain.gain.setValueAtTime(0.0001,at);
 gain.gain.exponentialRampToValueAtTime(volume*.08,at+.04);
 gain.gain.exponentialRampToValueAtTime(.0001,at+length);
 tone.connect(gain).connect(ac.destination);
 tone.onended=()=>{tone.disconnect();gain.disconnect()};
 tone.start(at);tone.stop(at+length);
}
function soundscape(now){
 if(!run||run.paused||run.off||message?.pause||!playbackContext)return;
 if(now>=musicAt){playCue('music',[261.63,329.63,392,329.63,293.66,349.23,392,293.66][melodyIndex++%8],1.5);musicAt=now+2100}
 if(now>=ambientAt){playCue('ambient',run.theme==='aquarium'?92:860,.55);ambientAt=now+3900}
}
