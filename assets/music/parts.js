/* Original parts for Seven Minutes of Silence. The durations in the melody
   are quarter notes. A dash gives the wind player a breath. */
(() => {
  'use strict';
  const scores = {
    harbor: {
      bpm:76, meter:4,
      bars:[
        ['D3 A3 D4 F4','-:.5 A4:.75 D5:.75 E5:.5 F5:.5 E5:1'],
        ['Bb2 F3 A3 D4','D5:1.5 A4:.75 G4:.25 F4:1 -:.5'],
        ['G2 D3 Bb3 F4','G4:.5 A4:.5 Bb4:1 D5:1.5 C5:.5'],
        ['A2 E3 G3 C#4','A4:1.5 -:.5 E5:.5 D5:.5 C#5:1'],
        ['D3 A3 C4 F4','D5:1 F5:.75 G5:.25 A5:1.5 G5:.5'],
        ['F3 C4 E4 A4','F5:1.5 E5:.5 C5:1 A4:.5 -:.5'],
        ['C3 G3 Bb3 E4','E5:.75 D5:.25 C5:1 G4:1.5 Bb4:.5'],
        ['A2 E3 G3 C#4','A4:1.5 -:.5 E4:.5 G4:.5 C#5:1'],
        ['D3 F3 A3 E4','-:.5 A4:.5 D5:1 E5:.5 F5:.5 A5:1'],
        ['Bb2 D3 F3 A3','G5:.5 F5:.5 D5:1.5 A4:1 -:.5'],
        ['G2 D3 F3 Bb3','G4:.75 A4:.25 Bb4:.5 D5:1.5 C5:.5 Bb4:.5'],
        ['A2 E3 G3 C#4','A4:1.5 E5:.5 D5:.75 C#5:.5 -:.75']
      ]
    },
    drive:{
      bpm:116,meter:4,
      bars:[
        ['D3 A3 D4 F4','D4:.5 A4:.5 -:.25 C5:.75 A4:.5 F4:.5 E4:.5 D4:.5'],
        ['C3 G3 E4 Bb4','-:.25 G4:.5 C5:.75 E5:.5 D5:.75 C5:.25 G4:1'],
        ['G2 D3 G3 Bb3','Bb4:.5 D5:.75 Bb4:.25 G4:.5 D4:.5 G4:.5 A4:.5 Bb4:.5'],
        ['A2 E3 G3 C#4','A4:.75 E5:.25 C#5:.75 A4:.25 -:.5 E4:.5 G4:.5 C#5:.5'],
        ['D3 F3 A3 C4','D5:1 A4:.5 F5:.75 E5:.25 D5:.5 C5:.5 A4:.5'],
        ['Bb2 F3 A3 D4','Bb4:.75 D5:.25 F5:1 D5:.5 A4:.5 Bb4:.5 -:.5'],
        ['G2 D3 F3 Bb3','G4:.5 Bb4:.5 D5:.75 F5:.25 G5:1 F5:.5 D5:.5'],
        ['A2 E3 G3 C#4','C#5:1 E5:.5 A5:.5 G5:.5 E5:.5 C#5:.75 -:.25'],
        ['D3 A3 D4 F4','D5:.5 A4:.5 -:.25 C5:.75 A4:.5 F4:.5 A4:.5 D5:.5'],
        ['C3 G3 E4 A4','E5:.75 D5:.25 C5:.75 G4:.25 A4:.5 C5:.5 G4:1'],
        ['Bb2 F3 Bb3 D4','Bb4:.5 D5:.5 F5:.75 E5:.25 D5:1 C5:.5 Bb4:.5'],
        ['A2 E3 G3 C#4','A4:1 E5:.5 C#5:.5 G4:.5 E4:.5 A4:.5 -:.5']
      ]
    },
    fly:{
      bpm:86,meter:3,
      bars:[
        ['D3 A3 C4 F4','A4:.5 D5:1.5 F5:1'],
        ['F3 C4 E4 A4','G5:.5 A5:1.5 G5:1'],
        ['C3 G3 D4 E4','E5:1.5 D5:.5 G4:1'],
        ['G2 D3 A3 B3','B4:1 D5:1.5 -:.5'],
        ['D3 F3 A3 E4','E5:.45 F5:.55 A5:1.5 C6:.5'],
        ['Bb2 F3 A3 D4','Bb5:1.5 A5:.5 F5:1'],
        ['C3 G3 Bb3 E4','E5:.5 G5:1 E5:.5 D5:1'],
        ['A2 E3 A3 C#4','C#5:1.75 E5:.75 -:.5'],
        ['D3 A3 D4 F4','A4:.5 D5:1 F5:.5 A5:1'],
        ['F3 C4 F4 A4','G5:.5 A5:1.5 C6:.5 A5:.5'],
        ['G2 D3 F3 Bb3','Bb5:.75 A5:.25 G5:.75 D5:.75 F5:.5'],
        ['A2 E3 G3 C#4','E5:1 D5:.75 C#5:.75 -:.5']
      ]
    },
    pulse:{
      bpm:108,meter:3.5,
      bars:[
        ['D3 A3 D4 F4','D5:.5 -:.25 A4:.75 F5:.5 E5:.5 D5:1'],
        ['C3 G3 Bb3 E4','C5:.5 G4:.5 C5:.5 -:.5 D5:.5 E5:1'],
        ['G2 D3 G3 Bb3','Bb4:.75 D5:.25 G5:.5 D5:.75 Bb4:.25 G4:1'],
        ['A2 E3 G3 C#4','C#5:.75 -:.25 E5:.5 A4:.5 G4:.5 E4:1'],
        ['D3 F3 A3 C4','D4:.5 F4:.5 A4:.5 C5:.5 D5:.5 F5:1'],
        ['F3 C4 E4 A4','A5:.5 G5:.5 F5:.5 -:.25 E5:.75 C5:1'],
        ['Bb2 F3 A3 D4','D5:.75 F5:.25 Bb5:.5 A5:.5 F5:.5 D5:1'],
        ['A2 E3 A3 C#4','E5:.5 C#5:.5 A4:.5 C#5:.75 E5:.25 -:1'],
        ['D3 A3 C4 F4','D5:.5 -:.25 A4:.75 A5:.5 G5:.5 F5:1'],
        ['C3 G3 D4 E4','E5:.5 G4:.5 C5:.5 E5:.5 D5:.5 C5:1'],
        ['G2 D3 G3 Bb3','Bb4:.75 D5:.25 G5:.5 -:.5 F5:.5 D5:1'],
        ['A2 E3 G3 C#4','C#5:.5 E5:.5 G5:.5 E5:.5 C#5:.5 -:1']
      ]
    },
    ending:{
      bpm:78,meter:4,
      bars:[
        ['D3 A3 D4 F#4','A4:.5 D5:1.5 E5:.5 F#5:1.5'],
        ['G2 D3 B3 F#4','G5:1 F#5:.5 D5:1.5 B4:1'],
        ['E3 B3 D4 G4','B4:.5 D5:.5 G5:1.5 F#5:.5 E5:1'],
        ['A2 E3 A3 C#4','C#5:1.5 E5:.5 A4:1.5 -:.5'],
        ['B2 F#3 A3 D4','D5:1 F#5:.5 A5:1.5 F#5:1'],
        ['G2 D3 G3 B3','G5:1.5 D5:.5 B4:1 A4:.5 -:.5'],
        ['E3 G3 B3 D4','E5:.75 D5:.25 B4:1 G4:1 B4:1'],
        ['A2 E3 G3 C#4','C#5:.5 D5:.5 E5:1 A4:1.5 -:.5'],
        ['D3 F#3 A3 E4','A4:.5 D5:1 F#5:.5 A5:1.5 F#5:.5'],
        ['G2 D3 B3 E4','G5:1.5 F#5:.5 D5:1 B4:1'],
        ['A2 E3 A3 C#4','E5:1 C#5:.5 A4:.5 B4:1 C#5:1'],
        ['D3 A3 D4 F#4','D5:2 A4:.5 F#4:.5 -:1']
      ]
    }
  };

  function midi(pitch){
    const [,letter,sign,octave]=pitch.match(/^([A-G])([b#]?)(\d)$/);
    return 12*(Number(octave)+1)+({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter])+
      (sign==='#'?1:sign==='b'?-1:0);
  }

  // «Свет за пустым причалом». The harp asks E–B–A. The glass answers after
  // the sound has nearly disappeared. Times are seconds, with room for speech.
  function prologue(){
    const voices={
      air:[
        [0.14,'B3',5.3,.105,.18],[2.5,'E3',6.9,.18,-.21],
        [7.6,'A2',6.8,.18,-.11],[8.65,'E4',4.1,.059,.33],
        [13.95,'C#3',6.15,.16,-.15],[15.4,'B3',4.8,.084,.20],
        [19.9,'F#3',5.3,.13,.06],[21.5,'A3',4.3,.068,-.32],
        [25.45,'B2',4.4,.15,.13],[28.1,'E3',6.2,.19,-.17]
      ],
      harp:[
        [.055,'E4',2.45,.65,-.13],[1.27,'B4',2.9,.47,.12],[3.82,'A4',2.7,.42,-.07],
        [8.14,'A3',3.3,.46,-.20],[10.78,'E4',3.6,.37,.09],
        [15.48,'E4',2.3,.52,-.09],[16.58,'B4',3.1,.39,.17],[18.9,'A4',3.15,.32,-.06],
        [23.68,'F#4',2.9,.39,.11],[27.16,'B3',3.35,.46,-.13]
      ],
      glass:[
        [2.28,'B5',2.85,.044,.30],[6.06,'E5',2.15,.027,-.27],
        [12.93,'B4',2.5,.034,.25],[18.11,'E5',3.1,.032,-.26],
        [24.68,'C#5',2.65,.030,.23],[29.02,'B4',3.25,.030,.28]
      ]
    };
    const events=[];
    for(const [instrument,part] of Object.entries(voices)){
      for(const [beat,key,length,level,pan] of part)events.push({instrument,beat,pitch:midi(key),length,level,pan});
    }
    // Let the room fall almost still at the darkening of the painted beacon.
    const expression=[[0,1],[4.9,1],[6.02,.64],[7.8,.94],[10.85,1],[12.28,.58],
      [13.18,.19],[14.05,.14],[15.5,1],[20.6,1],[21.5,.70],[22.75,.67],[23.58,1],[32,1]];
    return {beat:1,total:32,events,expression};
  }

  function parts(name){
    if(name==='prologue')return prologue();
    const {bpm,meter,bars}=scores[name], events=[];
    const fast=name==='drive'||name==='pulse';
    const flight=name==='fly';
    const arps=fast?(name==='drive'?[0,2,1,3,0,1,2,3]:[0,2,1,3,2,0,1]):
      flight?[0,1,2,3,2,1]:[0,2,1,3,1,2];
    const arpAt=fast||flight?arps.map((_,n)=>n*.5):[0,.73,1.48,2.1,2.75,3.52];
    function note(beat,instrument,pitch,length,level,pan){
      events.push({beat,instrument,pitch,length,level,pan});
    }
    bars.forEach(([harmony,melody],bar)=>{
      const chord=harmony.split(' ').map(midi),base=bar*meter;
      const middle=bar>=4&&bar<8;
      // The hand-plucked ostinato has a long bass resonance and off-centre treble.
      arps.forEach((v,n)=>{
        const pitch=chord[v]+(fast&&v!==0?12:flight&&n===3?12:0);
        const accent=n===0?1.13:n%3===0?1.03:.78;
        const slight=n%2===0?0:((bar%3)-1)*.008;
        note(base+arpAt[n]+slight,'harp',pitch,fast?.68:1.8,(fast?.30:.40)*accent,-.28+v*.085);
      });
      note(base,'cello',chord[0]-12,fast?.73:1.45,fast?.56:.35,.06);
      if(fast||middle)note(base+meter*.52,'cello',chord[1]-12,.81,fast?.44:.24,.04);
      note(base,'air',chord[0],meter+.15,fast?.095:flight?.17:.14,-.27);
      note(base+.09,'air',chord[1],meter-.07,fast?.074:.12,.26);
      if(!fast)note(base+.13,'air',chord[3],meter-.13,.074,-.04);
      let offset=0;
      melody.split(' ').forEach((value,k)=>{
        const [pitch,span]=value.split(':'),length=Number(span);
        if(pitch!=='-') {
          const lead=fast&&!middle?'harp':'flute';
          const dynamic=(.88+.12*Math.sin(k*1.13+bar))*(middle?1.04:1);
          note(base+offset,lead,midi(pitch),length*(fast?.83:.91),(lead==='flute'?.48:.73)*dynamic,.12);
          if(fast&&middle&&length>=.7)note(base+offset+.025,'harp',midi(pitch)-12,.68,.38,-.16);
          if((bar===3||bar===7)&&k===1&&length>=.5)
            note(base+offset-.11,'harp',midi(pitch)-2,.1,.24,.20);
        }
        offset+=length;
      });
      if(fast) {
        const drum=name==='drive'?[0,1.5,2,3.5]:[0,1.5,2.5];
        drum.forEach((b,n)=>note(base+b,n===0||n===2?'skin':'wood',n===0?0:1,.7,n===0?.84:.40,.02));
        const count=Math.round(meter*2);
        for(let i=0;i<count;i++){
          note(base+i*.5+(i%2?.022:0),'shake',i%3,.29,i%2?.21:.12,.3);
        }
        if(bar%4===3)note(base+meter-.25,'wood',2,.35,.30,-.22);
      } else if((bar%2)===1) {
        note(base+meter-.54,'wood',0,.49,.13,.22);
      }
    });
    return {beat:60/bpm,total:bars.length*meter*60/bpm,events};
  }
  document.currentScript.scoreParts=parts;
})();
