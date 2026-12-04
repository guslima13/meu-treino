
(function(){
 const query=window.matchMedia('(max-width: 600px)');
 const refresh=()=>{const page=document.getElementById('weeklyEvolutionPage');if(page&&!page.hidden&&weeklyView==='chart'){renderWeeklyEvolution('content');layoutWeeklyPopup();}};
 if(query.addEventListener)query.addEventListener('change',refresh);else if(query.addListener)query.addListener(refresh);
})();
