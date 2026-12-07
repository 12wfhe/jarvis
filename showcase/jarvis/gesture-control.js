import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { handMotion } from './gesture-math.js';
import { createHandProjection } from './hand-projection.js';

(() => {
  const R = window.Jarvis;
  if (!R || typeof document === 'undefined') return;

  const instructions = {
    idle: 'Show an open palm or pinch',
    rotate: 'Rotating',
    pan: 'Moving',
    zoom: 'Zooming',
  };
  let panel = null, status = null, stopButton = null, session = null, target = null;
  const setStatus = (text) => { if (status && status.textContent !== text) status.textContent = text; };
  function mount() {
    if (panel) return;
    panel = document.createElement('section');
    panel.setAttribute('aria-label', 'Gesture control status');
    Object.assign(panel.style, {
      position: 'fixed', right: '16px', bottom: '16px', width: 'min(240px, 42vw)',
      padding: '10px', color: '#dcfff6', background: 'rgba(6,22,24,0.96)',
      border: '1.5px solid #78ffe2', boxShadow: '0 0 16px rgba(120,255,226,0.35)',
      font: '12px ui-monospace, monospace', zIndex: '1000', pointerEvents: 'none',
    });
    const row = document.createElement('div');
    Object.assign(row.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '8px' });
    status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    stopButton = document.createElement('button');
    stopButton.type = 'button';
    stopButton.textContent = 'Stop';
    stopButton.setAttribute('aria-label', 'Stop gesture control and turn off the camera');
    Object.assign(stopButton.style, {
      padding: '5px 9px', color: '#dcfff6', background: '#0e5c60',
      border: '1px solid #78ffe2', borderRadius: '3px', cursor: 'pointer', pointerEvents: 'auto',
    });
    stopButton.addEventListener('click', stop);
    row.append(status, stopButton);
    const hint = document.createElement('div');
    hint.textContent = 'Open palm to rotate. Pinch one hand to pan. Spread two pinches around a detail to enlarge and zoom into it; bring them together to zoom out. Twist to turn.';
    Object.assign(hint.style, { marginTop: '6px', opacity: '0.85', lineHeight: '1.4' });
    panel.append(row, hint);
    const dock = R.workspace?.gestureDock();
    if (dock) {
      Object.assign(panel.style, { position: 'static', width: 'auto', border: '0', boxShadow: 'none', padding: '0', background: 'transparent' });
      stopButton.hidden = true;
      dock.append(panel);
    } else document.body.append(panel);
  }

  function release(current) {
    cancelAnimationFrame(current.frame);
    current.projection.close();
    for (const track of current.stream?.getTracks() ?? []) track.stop();
    if (current.video.srcObject === current.stream) current.video.srcObject = null;
    current.stream = null;
    try { current.tracker?.close(); } catch (error) { console.error('gesture control cleanup', error); }
    current.tracker = null;
  }

  function fail(current, error, message) {
    if (session !== current) return;
    console.error('gesture control', error);
    session = null;
    release(current);
    stopButton.hidden = false;
    stopButton.textContent = 'Close';
    setStatus(message);
    R.ink?.gestureChanged?.();
  }

  async function start(part) {
    const selected = R.workspace?.isOpen ? R.workspace.gestureTarget(part) : R.ink?.gestureTarget?.(part);
    if (session && target?.part === selected?.part) return;
    stop();
    target = selected;
    mount();
    if (!target) {
      setStatus('Open the Workspace or a 3D model first.');
      stopButton.hidden = false;
      stopButton.textContent = 'Close';
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('This app cannot access a camera on this device.');
      stopButton.hidden = false;
      stopButton.textContent = 'Close';
      return;
    }
    // The tracker reads this video element directly. Only the translucent hand silhouette is mounted.
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    const current = { video, projection: createHandProjection(), frame: 0, tracker: null, stream: null, lastVideoTime: -1, lastSample: -Infinity, previous: null };
    session = current;
    R.ink?.gestureChanged?.();
    setStatus('Requesting camera access…');
    let loading = false;
    try {
      const invoke = window.__TAURI__?.core?.invoke;
      await invoke?.('gesture_camera_request', { on: true });
      if (session !== current) return;
      const stream = navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } },
      }).then((capture) => {
        if (session !== current) for (const track of capture.getTracks()) track.stop();
        return capture;
      });
      let timeout;
      try {
        current.stream = await Promise.race([stream, new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new DOMException('Camera did not respond', 'TimeoutError')), 15000);
        })]);
      } finally {
        clearTimeout(timeout);
        if (session === current) invoke?.('gesture_camera_request', { on: false }).catch(() => {});
      }
      if (session !== current) { release(current); return; }
      current.stream.getVideoTracks().forEach((track) => track.addEventListener('ended', () => {
        fail(current, new Error('Camera stream ended'), 'Camera disconnected. Turn gesture control on again to retry.');
      }, { once: true }));
      current.video.srcObject = current.stream;
      await current.video.play();
      if (session !== current) { release(current); return; }
      loading = true;
      setStatus('Loading hand tracking…');
      const vision = await FilesetResolver.forVisionTasks('./jarvis/vision');
      if (session !== current) { release(current); return; }
      current.tracker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: './jarvis/vision/hand_landmarker.task', delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });
      if (session !== current) { release(current); return; }
      setStatus(instructions.idle);
      const frame = (now) => {
        if (session !== current) return;
        if (!selected.available()) { stop(); return; }
        const preview = current.video;
        if (now - current.lastSample >= 50 && preview.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            preview.currentTime !== current.lastVideoTime) {
          const elapsed = now - current.lastSample;
          if (elapsed > 300) current.previous = null;
          current.lastSample = now;
          current.lastVideoTime = preview.currentTime;
          try {
            const result = current.tracker.detectForVideo(preview, now);
            const aspect = preview.videoWidth / preview.videoHeight;
            const motion = handMotion(result.landmarks, current.previous, aspect, Math.min(elapsed, 250));
            current.previous = motion.next;
            if (motion.dx || motion.dy || motion.zoom !== 1 || motion.twist) selected.apply(motion);
            current.projection.draw(result, selected.bounds(), aspect);
            setStatus(instructions[motion.mode]);
          } catch (error) {
            fail(current, error, 'Hand tracking stopped. Turn gesture control on again to retry.');
            return;
          }
        }
        current.frame = requestAnimationFrame(frame);
      };
      current.frame = requestAnimationFrame(frame);
    } catch (error) {
      const message = loading ? 'Hand tracking could not load.' : error?.name === 'NotAllowedError'
        ? 'Camera access denied. In Windows, allow desktop apps in Settings → Privacy & security → Camera.'
        : error?.name === 'NotFoundError'
          ? 'No camera was found.'
          : error?.name === 'TimeoutError' ? 'Camera did not respond. Check its privacy shutter and try again.'
            : 'Camera could not start. Check whether another app is using it.';
      fail(current, error, message);
    }
  }

  function stop() {
    if (session) {
      const current = session;
      session = null;
      window.__TAURI__?.core?.invoke('gesture_camera_request', { on: false }).catch(() => {});
      release(current);
    }
    panel?.remove();
    panel = status = stopButton = target = null;
    R.ink?.gestureChanged?.();
  }

  R.gestureControl = {
    start,
    stop,
    toggle(part) { if (session && (part == null || target?.part === part)) stop(); else start(part); },
    stopFor(part) { if (target?.part === part) stop(); },
    runningFor: (part) => !!session && (part == null || target?.part === part),
    active: () => !!panel,
    rect: () => {
      if (!stopButton?.isConnected) return null;
      const r = stopButton.getBoundingClientRect();
      return [r.left, r.top, r.width, r.height];
    },
    hit: (x, y) => {
      const r = R.gestureControl.rect();
      return !!r && x >= r[0] && y >= r[1] && x <= r[0] + r[2] && y <= r[1] + r[3];
    },
  };
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
