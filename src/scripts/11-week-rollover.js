
(function(){let last=weekKey();const check=()=>{const current=weekKey();if(current!==last){last=current;if(recordWeeklyPlan(state))save();render();}};setInterval(check,10000);window.addEventListener("pageshow",check);document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});})();
