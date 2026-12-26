import React,{useEffect,useRef,useState} from 'react';
import {tracker,exerciseAnalyzer} from './motion.mjs';
import {AlertCircle,CheckCircle2,User,UserX} from 'lucide-react';
export default function Camera({activate,pause}:any){
  const video=useRef<HTMLVideoElement>(null),overlay=useRef<HTMLCanvasElement>(null);
  const callbacks=useRef({activate,pause});callbacks.current={activate,pause};
  const [status,set]=useState('Opening local tracker…');
  const [confidence,setConfidence]=useState(0);
  const [reps,setReps]=useState(0);
  const [phase,setPhase]=useState('setup');
  const [denied,setDenied]=useState(false);
  useEffect(()=>{let closed=false,stream:MediaStream,pose:any,frame=0;
  const detect=tracker();const analyze=exerciseAnalyzer();
  async function start(){
    setDenied(false);
    try{
      const {FilesetResolver,PoseLandmarker}=await import('@mediapipe/tasks-vision');
      const wasm=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
      if(closed)return;
      pose=await PoseLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1});
      if(closed){pose.close();return}
      stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
      if(closed){stream.getTracks().forEach(t=>t.stop());return}
      const v=video.current!;v.srcObject=stream;await v.play();let previous=-1,lastTime=0;
      function loop(time:number){
        if(closed)return;
        if(v.readyState>=2 && previous!==v.currentTime && time-lastTime>65){
          lastTime=time;previous=v.currentTime;
          const points=pose.detectForVideo(v,time).landmarks[0];
          const ev=detect(points,time);
          const feed=analyze(points,time);
          setConfidence(Math.round(feed.confidence*100));
          setReps(feed.reps);setPhase(feed.phase);
          const ctx=overlay.current?.getContext('2d');
          if(ctx){
            ctx.clearRect(0,0,320,240);
            ctx.strokeStyle='#efcf7f';ctx.lineWidth=3;
            for(const [a,b] of [[11,12],[12,14],[14,16],[11,13],[13,15],[11,23],[12,24],[23,24]]){
              if(points?.[a]?.visibility>.75 && points[b].visibility>.75){
                ctx.beginPath();ctx.moveTo(points[a].x*320,points[a].y*240);
                ctx.lineTo(points[b].x*320,points[b].y*240);ctx.stroke()
              }
            }
          }
          set(feed.message);
          if(feed.event==='activate')callbacks.current.activate();
          if(feed.event==='out_of_frame' || feed.event==='unreliable')callbacks.current.pause();
        }
        frame=requestAnimationFrame(loop)
      }
      frame=requestAnimationFrame(loop);
    }catch{
      if(!closed){
        setDenied(true);set('Camera unavailable or permission denied. Select keyboard controls instead.');
        callbacks.current.pause();
      }
      stream?.getTracks().forEach(t=>t.stop())
    }
  }
  start();return()=>{closed=true;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());pose?.close()};},[]);
  const phaseLabel = phase==='calibrating'?'Calibrating…':phase==='active'?'Active':'Ready';
  return (
    <article className="local-camera">
      <div className="camera-header">
        <strong>Local camera · {status}</strong>
        <span className={`camera-pill ${denied?'is-off':'is-on'}`}>
          {denied ? <UserX size={12} /> : <User size={12} />}
          {denied ? 'Permission denied' : `Tracking ${confidence}% · ${phaseLabel} · ${reps} reps`}
        </span>
      </div>
      {denied && (
        <div className="camera-denied">
          <AlertCircle size={18} />
          <p>Camera access was denied. You can still complete every mission using keyboard or seated alternatives.</p>
        </div>
      )}
      <p className="camera-hint">Seated or standing, keep your right hand still to calibrate. Move it sideways to select, then return to centre. Pause or switch at any time.</p>
      <div style={{position:'relative',maxWidth:320,aspectRatio:'4 / 3'}}>
        <video ref={video} muted playsInline style={{width:'100%',height:'100%',objectFit:'fill'}}/><canvas ref={overlay} width="320" height="240" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}/>
      </div>
    </article>
  );
}
