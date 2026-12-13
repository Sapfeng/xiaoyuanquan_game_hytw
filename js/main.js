// 入口：主循环 + 界面绑定
(function () {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  Input.init(canvas);

  game._renderBestLines();

  let last = 0;
  function frame(ts) {
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    if (dt > 0.05) dt = 0.05;

    game.update(dt);
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.getElementById('start-btn').addEventListener('click', () => {
    Sfx.init();
    document.getElementById('start-screen').classList.add('hidden');
    game.start();
  });

  document.getElementById('restart-btn').addEventListener('click', () => {
    Sfx.init();
    document.getElementById('gameover-screen').classList.add('hidden');
    game.start();
  });

  // M 静音
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      const on = Sfx.toggle();
      document.getElementById('mute-tag').classList.toggle('hidden', on);
    }
  });

  // 失焦时释放输入，避免按键卡住
  window.addEventListener('blur', () => Input.reset());
})();
