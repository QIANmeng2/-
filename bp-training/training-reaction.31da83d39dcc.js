'use strict';
(() => {
  const devices=[['touch','触屏组'],['mouse','鼠标组']];
  let wrapper=null, pending=null, loadedAt=0, timer=null;
  function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
  function show(boards){
    for(const [device] of devices)if(!Array.isArray(boards.find(item=>item.device===device)?.rows))throw Error('榜单响应不完整');
    wrapper.replaceChildren();
    for(const [device,name] of devices){
      const board=boards.find(item=>item.device===device);
      const card=el('section',undefined,'reaction-board');
      const heading=el('div',undefined,'board-heading');heading.append(el('h3',name));card.append(heading);
      if(!board.rows.length)card.append(el('p','本周暂无成绩','board-empty'));
      else{
        const table=el('table');table.setAttribute('aria-label',name+'每周挑战榜');
        const head=el('tr');for(const text of ['排名','选手','反应时间','正确率'])head.append(el('th',text));
        const thead=el('thead');thead.append(head);const body=el('tbody');
        for(const row of board.rows){
          const line=el('tr',undefined,Number(row.rank)===1?'board-first':'');
          const time=Number(row.time_ms);const score=row.time_ms!=null&&Number.isFinite(time)?Math.round(time)+' ms':'—';
          line.append(el('td',String(row.rank),'board-rank'),el('td',String(row.name||'—'),'board-name'),el('td',score,'board-score'));
          line.append(el('td',row.accuracy==null?'—':Number(row.accuracy).toFixed(1).replace(/\.0$/,'')+'%','board-accuracy'));
          body.append(line);
        }
        table.append(thead,body);card.append(table);
      }
      wrapper.append(card);
    }
  }
  async function refresh(){
    if(pending)return pending;
    const button=document.getElementById('boards-refresh');button.disabled=true;
    const note=el('p','正在读取榜单…','boards-status');note.setAttribute('role','status');
    wrapper.querySelector('.boards-status')?.remove();wrapper.prepend(note);
    pending=(async()=>{
      try{
        let data;
        if(window.trainingAPI?.readBoards)data=await window.trainingAPI.readBoards();
        else{const response=await fetch('https://download.neondream.cn/api/public/reaction-challenge-boards',{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('榜单暂时无法读取');data={ok:true,...await response.json()};}
        if(!data?.ok||!Array.isArray(data.boards))throw Error('榜单暂时无法读取');
        show(data.boards);loadedAt=Date.now();
      }catch{note.textContent='榜单暂时无法读取，请点击刷新重试';if(!note.isConnected)wrapper.prepend(note);}
      finally{button.disabled=false;pending=null;}
    })();return pending;
  }
  function create(){
    if(!wrapper){wrapper=el('section',undefined,'reaction-boards');document.getElementById('book').after(wrapper);}
    wrapper.hidden=false;
    if(!loadedAt||Date.now()-loadedAt>30000)void refresh();
    clearInterval(timer);timer=setInterval(()=>{if(!document.hidden&&!wrapper.hidden)void refresh();},60000);
  }
  function hide(){if(wrapper)wrapper.hidden=true;clearInterval(timer);}
  function dispose(){hide();wrapper?.remove();wrapper=null;loadedAt=0;}
  window.addEventListener('beforeunload',dispose);
  window.trainingReaction={create,hide,dispose,refresh};
})();
