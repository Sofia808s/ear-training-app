// getOutputTimestamp relates the rendered sample to the monotonic performance clock.
// On browsers without it, output latency is estimated; interval scoring is robust to constant lag.
export function outputClock(context,now=performance.now()){
 try{const stamp=context.getOutputTimestamp?.();if(stamp&&Number.isFinite(stamp.contextTime)&&stamp.contextTime>0&&Number.isFinite(stamp.performanceTime)&&Math.abs(now-stamp.performanceTime)<1500&&Math.abs(context.currentTime-stamp.contextTime)<1.5)return {contextTime:stamp.contextTime,performanceTime:stamp.performanceTime,source:'output-timestamp'};}catch{}
 const latency=Math.max(0,Number(context.baseLatency)||0)+Math.max(0,Number(context.outputLatency)||0);
 return {contextTime:context.currentTime,performanceTime:now+latency*1000,source:'latency-estimate'};
}
export function performanceAt(clock,contextTime){return clock.performanceTime+(contextTime-clock.contextTime)*1000;}
