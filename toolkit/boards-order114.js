    function reorder114(direction){
      const chosen=current();
      if(!chosen)return;
      const siblings=board.cards.filter(c=>board.mode==="map"?c.parent===chosen.parent:
        board.mode==="plan"?c.lane===chosen.lane:true);
      const index=siblings.indexOf(chosen),next=siblings[index+direction];
      if(!next){
        tell(direction<0?"Schon an erster Stelle.":"Schon an letzter Stelle.");
        return;
      }
      remember();
      // Persist ordering in the same card array that supplies Flow. On a free
      // canvas exchange the visible slots too. Never detach children or sources.
      const a=board.cards.indexOf(chosen),b=board.cards.indexOf(next);
      [board.cards[a],board.cards[b]]=[next,chosen];
      if(board.mode==="free"){
        [chosen.x,next.x]=[next.x,chosen.x];
        [chosen.y,next.y]=[next.y,chosen.y];
      }
      render();save();focusCard();
      const position=index+direction+1;
      ui.tip.textContent="Position "+position+" von "+siblings.length+" · Alt + ↑/↓ zum Sortieren";
      tell((chosen.title||"Karte")+" · Position "+position+" von "+siblings.length);
    }
