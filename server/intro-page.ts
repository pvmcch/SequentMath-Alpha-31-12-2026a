export function renderIntroSharePage(): string {
  return String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SequentMath Intro Video</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #020617;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    }
    .stage {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #020617;
    }
    video {
      width: 100%;
      height: 100%;
      max-width: 100vw;
      max-height: 100vh;
      object-fit: contain;
      background: #020617;
    }
    .narration-toggle {
      position: fixed;
      top: 14px;
      right: 14px;
      z-index: 10;
      appearance: none;
      border: 1px solid rgba(148, 163, 184, 0.35);
      background: rgba(15, 23, 42, 0.82);
      color: #f8fafc;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 14px;
      border-radius: 999px;
      cursor: pointer;
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .narration-toggle:hover { background: rgba(30, 41, 59, 0.94); }
    .narration-toggle.on {
      border-color: rgba(96, 165, 250, 0.7);
      background: rgba(29, 78, 216, 0.85);
    }
  </style>
</head>
<body>
  <div class="stage">
    <button id="toggle-narration" type="button" class="narration-toggle on" aria-pressed="true">Narration: On</button>
    <video id="intro-video" src="/v/intro.mp4?v=7" controls preload="metadata" playsinline webkit-playsinline></video>
  </div>

  <script>
    (function () {
      var narrationOn = true;
      var pending = null;
      var video = document.getElementById('intro-video');
      var toggleBtn = document.getElementById('toggle-narration');

      toggleBtn.addEventListener('click', function () {
        pending = { time: video.currentTime, play: !video.paused && !video.ended };
        narrationOn = !narrationOn;
        toggleBtn.setAttribute('aria-pressed', narrationOn ? 'true' : 'false');
        toggleBtn.className = 'narration-toggle' + (narrationOn ? ' on' : '');
        toggleBtn.textContent = narrationOn ? 'Narration: On' : 'Narration: Off';
        video.src = narrationOn ? '/v/intro.mp4?v=7' : '/v/intro-music.mp4?v=7';
      });

      video.addEventListener('loadedmetadata', function () {
        if (!pending) return;
        var p = pending;
        pending = null;
        video.currentTime = p.time;
        if (p.play) {
          var res = video.play();
          if (res && res.catch) res.catch(function () {});
        }
      });

      var start = video.play();
      if (start && start.catch) start.catch(function () {});
    })();
  </script>
</body>
</html>`;
}
