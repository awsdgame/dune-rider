// Dune Rider - a simple HTML5 canvas game
// Controls: Arrow Up/Down to change lanes, Space to boost
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    const lanes = [H*0.35, H*0.55, H*0.75];
    let laneIndex = 1;

    const player = { x: 90, y: lanes[laneIndex], r: 14, vy:0, targetY: lanes[laneIndex], lives:3 };

    let speed = 3.5; // world scroll speed
    let distance = 0; // meters
    let fuel = 100; // percent

    let obstacles = []; // rocks / dunes
    let fuelCells = []; // pickups
    let storms = []; // sandstorm gusts

    const keys = new Set();
    addEventListener('keydown', e=>{ if(['ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault(); keys.add(e.key); });
    addEventListener('keyup', e=> keys.delete(e.key));

    function spawnObstacle(){
      const type = Math.random()<0.6 ? 'rock' : 'dune';
      const lane = Math.floor(Math.random()*lanes.length);
      obstacles.push({ x: W+30, y: lanes[lane], r: type==='rock'? 12: 18, type });
    }
    function spawnFuel(){
      const lane = Math.floor(Math.random()*lanes.length);
      fuelCells.push({ x: W+30, y: lanes[lane], r:10 });
    }
    function spawnStorm(){
      // localized gust that pushes player up/down
      const y = lanes[Math.floor(Math.random()*lanes.length)];
      storms.push({ x: W+80, y, w: 120, h: 36, dir: Math.random()<0.5?-1:1, t: 0 });
    }

    setInterval(spawnObstacle, 900);
    setInterval(spawnFuel, 2400);
    setInterval(spawnStorm, 4200);

    function update(){
      // Input lane changes
      if(keys.has('ArrowUp') && laneIndex>0){ laneIndex--; keys.delete('ArrowUp'); }
      if(keys.has('ArrowDown') && laneIndex<lanes.length-1){ laneIndex++; keys.delete('ArrowDown'); }
      player.targetY = lanes[laneIndex];

      const boosting = keys.has(' ') || keys.has('Space');
      const boostMul = boosting && fuel>0 ? 1.6 : 1.0;
      const worldSpeed = speed * boostMul;

      // Fuel drain & gain
      if(boosting && fuel>0){ fuel = Math.max(0, fuel - 0.25); }
      else { fuel = Math.min(100, fuel + 0.02); }

      // Smoothly move to target lane
      player.y += (player.targetY - player.y) * 0.18;

      // World scrolling
      obstacles.forEach(o=> o.x -= worldSpeed);
      fuelCells.forEach(f=> f.x -= worldSpeed);
      storms.forEach(s=> s.x -= worldSpeed*0.9);

      // Collisions
      for(let i=obstacles.length-1;i>=0;i--){
        const o = obstacles[i];
        if(Math.hypot(player.x-o.x, player.y-o.y) < player.r + o.r){
          obstacles.splice(i,1);
          hit();
        } else if(o.x < -40){ obstacles.splice(i,1); }
      }
      for(let i=fuelCells.length-1;i>=0;i--){
        const f = fuelCells[i];
        if(Math.hypot(player.x-f.x, player.y-f.y) < player.r + f.r){
          fuelCells.splice(i,1);
          fuel = Math.min(100, fuel + 18);
        } else if(f.x < -40){ fuelCells.splice(i,1); }
      }
      for(let i=storms.length-1;i>=0;i--){
        const s = storms[i];
        // push if inside gust rectangle
        if(player.x > s.x && player.x < s.x + s.w && Math.abs(player.y - s.y) < s.h/2){
          player.y += s.dir * 1.4; // vertical push
        }
        s.t += 1;
        if(s.x < -s.w) storms.splice(i,1);
      }

      // Distance and difficulty
      distance += worldSpeed * 0.2;
      speed = Math.min(7.5, 3.5 + distance/800); // ramps slowly

      draw(worldSpeed);
      requestAnimationFrame(update);
    }

    function hit(){
      player.lives--;
      // brief knockback effect
      player.y += (Math.random()<0.5?-1:1) * 12;
      if(player.lives<=0) return gameOver();
    }

    function draw(worldSpeed){
      ctx.clearRect(0,0,W,H);
      // sky gradient & twin suns
      const grd = ctx.createLinearGradient(0,0,0,H);
      grd.addColorStop(0,'#2b1a1a');
      grd.addColorStop(1,'#0b0708');
      ctx.fillStyle = grd; ctx.fillRect(0,0,W,H);
      ctx.globalAlpha=.8; ctx.beginPath(); ctx.arc(520,70,22,0,Math.PI*2); ctx.fillStyle='#ffdf9b'; ctx.fill();
      ctx.globalAlpha=.5; ctx.beginPath(); ctx.arc(560,100,14,0,Math.PI*2); ctx.fillStyle='#ffd08a'; ctx.fill();
      ctx.globalAlpha=1;

      // far dunes parallax
      for(let i=0;i<3;i++){
        const y = H*0.82 + i*10;
        ctx.fillStyle = ['#3a2a1f','#2f231b','#241a15'][i];
        ctx.beginPath();
        ctx.moveTo(0,y);
        for(let x=0;x<=W;x+=20){
          const off = Math.sin((x + distance*0.1 + i*200)*0.02) * (6+i*2);
          ctx.lineTo(x, y - off);
        }
        ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
      }

      // road lanes
      ctx.strokeStyle='#5b4030'; ctx.lineWidth=1.5;
      lanes.forEach(y=>{ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); });

      // player bike
      ctx.fillStyle = '#9fd';
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI*2); ctx.fill();
      // glow
      const g = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 22);
      g.addColorStop(0,'#bff'); g.addColorStop(1,'rgba(180,220,255,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(player.x, player.y, 22, 0, Math.PI*2); ctx.fill();

      // obstacles
      obstacles.forEach(o=>{
        ctx.fillStyle = o.type==='rock' ? '#8c674a' : '#a07852';
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI*2); ctx.fill();
      });

      // fuel cells
      fuelCells.forEach(f=>{
        ctx.fillStyle = '#ffd36a';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI*2); ctx.fill();
      });

      // storms
      storms.forEach(s=>{
        ctx.globalAlpha = .15;
        ctx.fillStyle = '#ffefc0';
        ctx.fillRect(s.x, s.y - s.h/2, s.w, s.h);
        ctx.globalAlpha = 1;
      });

      // UI
      const ui = document.getElementById('ui');
      ui.textContent = `Distance: ${Math.floor(distance)} m  |  Fuel: ${Math.floor(fuel)}%  |  Lives: ${player.lives}`;
    }

    function gameOver(){
      alert(`Out of fuel! Final distance: ${Math.floor(distance)} m`);
      location.reload();
    }

    // kick it off
    update();
 
