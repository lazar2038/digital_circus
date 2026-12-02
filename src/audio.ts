export class Sound {
  muted = false
  context?: AudioContext
  private master?: GainNode
  private motor?: OscillatorNode
  private motorVolume?: GainNode
  private voice?: HTMLAudioElement
  private voiceCache = new Map<string, HTMLAudioElement>()
  private melodyAt = 0
  private note = 0
  private previousMotor = -1
  private previewCache=new Map<string,HTMLAudioElement>()
  private previewed?:HTMLAudioElement
  lastPreview=''


  async unlock() {
    if (!this.context) {
      this.context = new AudioContext()
      this.master = this.context.createGain()
      this.master.gain.value = this.muted ? 0 : .68
      this.master.connect(this.context.destination)
      const filter = this.context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 143
      this.motor = this.context.createOscillator()
      this.motor.type = 'sawtooth'
      this.motor.frequency.value = 47
      this.motorVolume = this.context.createGain()
      this.motorVolume.gain.value = 0
      this.motor.connect(filter).connect(this.motorVolume).connect(this.master)
      this.motor.start()
    }
    await this.context.resume()
  }

  mute(muted: boolean) {
    this.muted = muted
    if (this.master) this.master.gain.value = muted ? 0 : .68
    if (this.voice) this.voice.muted = muted
    if(muted)this.stopPreview()
  }

  suspend(paused: boolean) {
    if (!this.context) return
    if (paused) {
      void this.context.suspend()
      this.voice?.pause()
      this.stopPreview()
    } else {
      void this.context.resume()
      if (this.voice && this.voice.currentTime) void this.voice.play().catch(() => {})
    }
  }

  preload(key: string) {
    if (this.voiceCache.has(key)) return
    const audio = new Audio(import.meta.env.BASE_URL + 'assets/voice/' + key + '.ogg')
    audio.preload = 'auto'
    this.voiceCache.set(key, audio)
  }

  line(key: string) {
    this.preload(key)
    this.voice?.pause()
    this.voice = this.voiceCache.get(key)!
    this.voice.currentTime = 0
    this.voice.muted = this.muted
    this.voice.volume = .85
    void this.voice.play().catch(() => {})
  }

  stopVoice() {
    this.voice?.pause()
    this.voice = undefined
  }

  preview(kind:string){
    if(this.muted||!this.context||this.context.state!=='running')return
    this.stopPreview()
    let clip=this.previewCache.get(kind)
    if(!clip){
      clip=new Audio(import.meta.env.BASE_URL+'assets/hover/'+kind+'.ogg')
      this.previewCache.set(kind,clip)
    }
    this.previewed=clip
    clip.currentTime=0
    clip.volume=.61
    this.lastPreview=kind
    void clip.play().catch(()=>{})
  }

  stopPreview(){
    this.previewed?.pause()
    this.previewed=undefined
  }

  private tone(from: number, to: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0) {
    const ctx = this.context
    if (!ctx || !this.master) return
    const at = ctx.currentTime + delay
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, at)
    oscillator.frequency.exponentialRampToValueAtTime(to, at + duration)
    envelope.gain.setValueAtTime(.0001, at)
    envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(.035, duration*.22))
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration)
    oscillator.connect(envelope).connect(this.master)
    oscillator.start(at)
    oscillator.stop(at + duration + .008)
  }

  honk(two = false, delay = 0, amplitude = 1) {
    const note = (from: number,to: number,at: number) => {
      this.tone(from,to,.25,.155*amplitude,'triangle',at)
      this.tone(from*1.5,to*1.5,.19,.049*amplitude,'sawtooth',at)
    }
    if (two) {
      note(438,363,delay)
      note(495,406,delay+.37)
    } else note(311,228,delay)
  }

  effect(kind: string) {
    if (kind === 'recording') {
      this.tone(480,340,.081,.055,'triangle',.08)
      this.tone(417,331,.081,.051,'triangle',.37)
      this.tone(154,291,.48,.068,'triangle',.82)
      for(const [i,freq] of [329.6,392,523.25].entries())this.tone(freq,freq*.998,.48,.088,'sine',1.56+i*.32)
    } else if (kind === 'waltz') {
      for (const [i,freq] of [329.6,392,523.25,493.9,392,349.2].entries()) {
        this.tone(freq,freq*.998,.48,.084,'sine',i*.283)
        if(i%3===0)this.tone(freq/2,freq/2,.65,.04,'triangle',i*.283)
      }
    } else if (kind === 'bell') {
      this.tone(970,958,.42,.08,'triangle')
      this.tone(1580,1520,.26,.038,'sine',.012)
    } else if (kind === 'tick') {
      this.tone(480,340,.081,.055,'triangle')
      this.tone(417,331,.081,.051,'triangle',.37)
      this.tone(480,340,.081,.055,'triangle',.74)
    } else if (kind === 'surf') this.surf()
    else if (kind === 'creak') {
      this.tone(154,281,.42,.047,'triangle')
      this.tone(240,146,.31,.031,'sawtooth',.12)
    } else if (kind === 'drop') this.tone(380,790,.14,.105,'sine')
    else if (kind === 'jump') this.tone(164,540,.34,.12,'triangle')
    else if (kind === 'roll'||kind==='engine') this.tone(83,45,.7,.13,'sawtooth')
    else if (kind === 'warn') this.tone(247,207,.25,.051,'triangle')
    else if (kind === 'wiper') this.tone(290,189,.32,.07,'triangle')
    else {
      this.tone(456,540,.14,.079,'triangle')
      this.tone(674,686,.21,.062,'sine',.08)
    }
  }

  private surf(){
    const ctx=this.context
    if(!ctx||!this.master)return
    const duration=1.12, at=ctx.currentTime
    const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    const noise=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain()
    noise.buffer=buffer
    filter.type='lowpass'
    filter.frequency.setValueAtTime(300,at)
    filter.frequency.exponentialRampToValueAtTime(1540,at+.41)
    filter.frequency.exponentialRampToValueAtTime(330,at+duration)
    gain.gain.setValueAtTime(.001,at)
    gain.gain.linearRampToValueAtTime(.23,at+.43)
    gain.gain.exponentialRampToValueAtTime(.001,at+duration)
    noise.connect(filter).connect(gain).connect(this.master)
    noise.start(at)
  }

  update(time: number, speed: number, silent: boolean, chapter: number) {
    if (!this.context) return
    if (Math.abs(this.previousMotor - speed) > .018) {
      this.previousMotor = speed
      this.motorVolume?.gain.setTargetAtTime(speed*.032, this.context.currentTime,.17)
      this.motor?.frequency.setTargetAtTime(43+speed*35,this.context.currentTime,.25)
    }
    if (!silent && time > this.melodyAt) {
      this.melodyAt = time + (chapter === 1 ? .42 : .73)
      const notes = chapter >= 2 && chapter <= 3 ? [293,0,349,440,0,392,0,329, 261,0,329,392,0,349,0,293]
        : [392,0,493,587,493,440,0,329, 349,0,440,523,440,392,0,293]
      const freq = notes[this.note++ % notes.length]
      if (freq) this.tone(freq,freq*.994,.56,.036,'sine')
      if (this.note % 4 === 1 && freq) this.tone(freq/2,freq/2,.75,.028,'triangle')
    }
  }
}
