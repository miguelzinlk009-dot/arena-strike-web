// v7: corrida automática
(()=>{
/* ---- Qualquer direção corre; soltar para ---- */
let tired=false;const player0=player;
player=dt=>{
  const s=getStam();if(s<=0)tired=true;else if(s>=20)tired=false;
  const old=joy,m=Math.hypot(joy.x,joy.y);joy=m>.15?{x:joy.x/m,y:joy.y/m}:{x:0,y:0};
  keys.run=!tired&&(m>.15||!!(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD));
  player0(dt);joy=old;keys.run=false;
};

})();
