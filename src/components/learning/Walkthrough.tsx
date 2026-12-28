"use client";

import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import {ArrowRight, Pause, Play, RotateCcw, Volume2, VolumeX} from "lucide-react";
import s from "./walkthrough.module.css";

export function Walkthrough() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const player = video.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => player.pause();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause();
    });
    observer.observe(player);
    motion.addEventListener("change", pause);
    if (!motion.matches && !location.hash) void player.play().catch(() => {});
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", pause);
      pause();
    };
  }, []);

  function toggle() {
    const player = video.current!;
    if (player.paused) void player.play().catch(() => {});
    else player.pause();
  }

  const ended = time >= 30;
  return <section className={s.hero} aria-labelledby="intro">
    <div>
      <div className={s.label}>30-second walkthrough</div>
      <h1 id="intro">Learn system design by breaking systems.</h1>
      <p>Traffic spikes. Requests pile up. Watch what happens when you upgrade the wrong component, then try fixing it yourself.</p>
      <div className={s.actions}>
        <Link className={s.try} href="/experiments/bottlenecks">Try it yourself <ArrowRight size={17}/></Link>
        <a href="#roadmap">Explore roadmap</a>
      </div>
    </div>
    <div className={s.player}>
      <video ref={video} width="1152" height="750" muted={muted} playsInline
        aria-label="Bottlenecks and capacity, narrated with on-screen captions"
        poster="/walkthrough.webp" preload="none" src="/walkthrough.mp4"
        onClick={toggle} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => setTime(30)} onError={() => setFailed(true)}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}/>
      {failed ? <p>Video unavailable. You can still try the experiment.</p> :
      <div className={s.controls}>
        <button onClick={toggle} aria-label={ended ? "Replay walkthrough" : playing ? "Pause walkthrough" : "Play walkthrough"}>
          {ended ? <RotateCcw size={17}/> : playing ? <Pause size={17}/> : <Play size={17}/>}
        </button>
        <input type="range" aria-label="Walkthrough position" min="0" max="30" step="0.1" value={time}
          onChange={e => {video.current!.currentTime = e.target.valueAsNumber;}}/>
        <span>0:{String(Math.floor(time)).padStart(2,"0")} / 0:30</span>
        <button onClick={() => {
          const player = video.current!;
          player.muted = !muted;
          setMuted(player.muted);
          if (muted && player.paused) void player.play().catch(() => {});
        }} aria-label={muted ? "Unmute narration" : "Mute narration"}>
          {muted ? <VolumeX size={18}/> : <Volume2 size={18}/>}
        </button>
      </div>}
    </div>
  </section>;
}
