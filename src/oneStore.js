export function createOneStore() {
  let sdk = null;
  let game = null;
  let paused = false;
  let inputEnabled = true;

  function setPaused(value) {
    if (paused === value) return;
    paused = value;
    document.querySelector("#librarian").style.animationPlayState = value ? "paused" : "running";
    if (!game) return;
    if (value) {
      inputEnabled = game.input.enabled;
      game.input.enabled = false;
      game.sound.pauseAll();
      game.pause();
    } else {
      game.input.enabled = inputEnabled;
      game.sound.resumeAll();
      game.resume();
    }
  }

  return {
    async initialize(createSDK) {
      const candidate = createSDK();
      candidate.on("pause", () => setPaused(true));
      candidate.on("resume", () => setPaused(false));
      const info = await candidate.initializeAsync();
      if (info.err) return;
      sdk = candidate;
      sdk.setLoadingProgress(0);
    },
    progress(value) {
      if (sdk) sdk.setLoadingProgress(value);
    },
    async start() {
      if (!sdk) return;
      try {
        await sdk.startGameAsync();
      } catch (error) {
        console.warn("원스토어 게임 시작을 알리지 못했습니다.", error);
      }
    },
    attachGame(instance) {
      game = instance;
      if (paused) {
        paused = false;
        setPaused(true);
      }
    },
  };
}
