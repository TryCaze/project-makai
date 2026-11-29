// Tiny procedural SFX engine. No asset files needed yet.
// Replace playTone(...) internals with <audio> or Howler later if you want.
let ctx = null;

function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

function playTone({ freq = 440, type = 'square', duration = 0.08, volume = 0.06, slideTo = null }) {
    const ac = ensureCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
    }
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
}

export const Sfx = {
    blip()       { playTone({ freq: 660, type: 'square',   duration: 0.04, volume: 0.04 }); },
    confirm()    { playTone({ freq: 520, type: 'square',   duration: 0.06, volume: 0.07, slideTo: 880 }); },
    back()       { playTone({ freq: 300, type: 'square',   duration: 0.08, volume: 0.06, slideTo: 180 }); },
    pauseOpen()  { playTone({ freq: 220, type: 'triangle', duration: 0.18, volume: 0.08, slideTo: 660 }); },
    pauseClose() { playTone({ freq: 660, type: 'triangle', duration: 0.18, volume: 0.08, slideTo: 220 }); },
    menuMove()   { playTone({ freq: 440, type: 'square',   duration: 0.04, volume: 0.05, slideTo: 520 }); },
    textBlip()   { playTone({ freq: 880, type: 'square',   duration: 0.02, volume: 0.02 }); },
    choiceHover(){ playTone({ freq: 700, type: 'triangle', duration: 0.05, volume: 0.05, slideTo: 900 }); },
};