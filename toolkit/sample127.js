      if(personal){
        // Recreate only the prerequisite operations of a built-in exercise.
        // The channel never carries the learner's input or an editor snapshot.
        const step127=Number.isInteger(event.data.step127)?event.data.step127:0;
        if(area==="writer"){
          const editor=De.editor;
          if(step127>0){
            editor.commands.setTextSelection({from:1,to:1+editor.getText().split("\n")[0].length});
            if(step127===2)editor.commands.setBold();
          }
          // Keep the first line visible after a narrow resize, including when
          // an exercise was opened in a wide window and is later snapped.
          let width=0;
          const fit=()=>{
            if(!De||De.editor!==editor||fC.clientWidth===width)return;
            width=fC.clientWidth;
            if(width>580)return;
            const text=editor.view.dom.firstElementChild;
            const size=text?parseFloat(getComputedStyle(text).fontSize):15;
            const floor=Math.round(1300/Math.max(14,size));
            iA(Math.max(floor,Math.floor((width-20)/(wf(De.settings)[0]*96/25.4+2)*100)));
            requestAnimationFrame(()=>{
              const first=editor.view.dom.firstElementChild;
              if(!first||!first.isConnected)return;
              const row=first.getBoundingClientRect(),host=fC.getBoundingClientRect();
              fC.scrollTo({left:Math.max(0,fC.scrollLeft+row.left-host.left-18),
                top:Math.max(0,fC.scrollTop+row.top-host.top-18),behavior:"instant"});
            });
          };
          new ResizeObserver(fit).observe(fC);
        }else if(area==="data"){
          if(step127>0){
            if(step127===2)zk(ve,[{row:2,column:1,raw:"85"}]);
            toolkitSelectLinkedDataRange(step127===2?"B4":"B3");
          }
          // The exercise needs the cells. Keep the optional chart out of their way
          // when snapping this isolated frame into a narrow column.
          const narrow=matchMedia("(max-width: 580px)");
          const fitCells=()=>{
            const panel=document.getElementById("data-chart-panel");
            if(narrow.matches&&panel&&!panel.hidden)document.getElementById("data-chart-hide")?.click();
          };
          narrow.addEventListener("change",fitCells);
          fitCells();
        }else if(area==="slides"&&step127>0)Cy(1);
        send("ready");return;
      }
