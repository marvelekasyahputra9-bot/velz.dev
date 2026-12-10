(() => {
  "use strict";

  const pages = Array.from(document.querySelectorAll(".page"));
  const toast = document.getElementById("toast");
  const loadingOverlay = document.getElementById("loadingOverlay");
  const loadingProgress = document.getElementById("loadingProgress");
  const audio = document.getElementById("bgMusic");
  const musicToggle = document.getElementById("musicToggle");
  const paperShell = document.querySelector(".paper-shell");
  const pageTurnOverlay = document.getElementById("pageTurnOverlay");
  let currentPage = 0;
  let toastTimer;
  let loadingTimer;
  let pageTurnTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3000);
  }

  function playPageTurn(direction) {
    if (!paperShell || !pageTurnOverlay) return;

    window.clearTimeout(pageTurnTimer);
    paperShell.classList.remove("page-turn-next", "page-turn-prev");
    pageTurnOverlay.replaceChildren();

    // Floating hearts and tiny paper pieces accompany the torn-paper sweep.
    const hearts = [
      { symbol: "♡", left: "12%", bottom: "18%", delay: "0ms", size: "25px" },
      { symbol: "♥", left: "29%", bottom: "9%", delay: "80ms", size: "19px" },
      { symbol: "✿", left: "49%", bottom: "14%", delay: "130ms", size: "18px" },
      { symbol: "♡", left: "68%", bottom: "11%", delay: "40ms", size: "29px" },
      { symbol: "♥", left: "86%", bottom: "20%", delay: "170ms", size: "17px" }
    ];

    hearts.forEach((item) => {
      const heart = document.createElement("span");
      heart.className = "page-turn-heart";
      heart.textContent = item.symbol;
      heart.style.left = item.left;
      heart.style.bottom = item.bottom;
      heart.style.animationDelay = item.delay;
      heart.style.fontSize = item.size;
      pageTurnOverlay.appendChild(heart);
    });

    for (let i = 0; i < 5; i += 1) {
      const scrap = document.createElement("span");
      scrap.className = "page-turn-scrap";
      scrap.style.left = `${9 + i * 19}%`;
      scrap.style.animationDelay = `${i * 45}ms`;
      scrap.style.setProperty("--scrap-rotate", `${(i % 2 ? 1 : -1) * (8 + i * 3)}deg`);
      pageTurnOverlay.appendChild(scrap);
    }

    // Restart CSS animations cleanly, even when pages are clicked quickly.
    void paperShell.offsetWidth;
    paperShell.classList.add(direction === "prev" ? "page-turn-prev" : "page-turn-next");
    pageTurnTimer = window.setTimeout(() => {
      paperShell.classList.remove("page-turn-next", "page-turn-prev");
      pageTurnOverlay.replaceChildren();
    }, 1050);
  }

  function displayPage(index) {
    const safeIndex = Math.max(0, Math.min(pages.length - 1, index));
    if (safeIndex === currentPage) return;

    const direction = safeIndex < currentPage ? "prev" : "next";
    pages.forEach((page, pageIndex) => {
      const active = pageIndex === safeIndex;
      page.classList.toggle("active", active);
      page.setAttribute("aria-hidden", String(!active));
    });
    currentPage = safeIndex;
    playPageTurn(direction);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goTo(index, withLoading = false) {
    if (withLoading) {
      window.clearTimeout(loadingTimer);
      loadingProgress.style.width = "0%";
      loadingOverlay.classList.add("show");
      loadingOverlay.setAttribute("aria-hidden", "false");
      requestAnimationFrame(() => { loadingProgress.style.width = "100%"; });
      loadingTimer = window.setTimeout(() => {
        loadingOverlay.classList.remove("show");
        loadingOverlay.setAttribute("aria-hidden", "true");
        displayPage(index);
      }, 900);
      return;
    }
    displayPage(index);
  }

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = Number(button.dataset.go);
      goTo(target, target === 1);
    });
  });
  document.querySelectorAll("[data-next]").forEach((button) => {
    button.addEventListener("click", () => goTo(currentPage + 1));
  });
  document.querySelectorAll("[data-prev]").forEach((button) => {
    button.addEventListener("click", () => goTo(currentPage - 1));
  });

  // Optional background music: place your own file at assets/audio/music.mp3.
  musicToggle.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        await audio.play();
        musicToggle.classList.add("is-playing");
        musicToggle.setAttribute("aria-label", "Jeda musik");
      } catch (error) {
        musicToggle.classList.remove("is-playing");
        showToast("Musik belum dapat diputar. Coba sentuh tombol musik lagi atau periksa volume perangkat.");
      }
    } else {
      audio.pause();
      musicToggle.classList.remove("is-playing");
      musicToggle.setAttribute("aria-label", "Putar musik");
    }
  });

  // Three-piece photo puzzle: move pieces from the tray into the empty spaces.
  // Desktop supports drag-and-drop; touch screens support tap-a-piece, then tap-a-slot.
  const puzzleSlots = Array.from(document.querySelectorAll(".puzzle-slot"));
  const puzzleTray = document.getElementById("puzzleTray");
  const puzzlePieces = Array.from(document.querySelectorAll(".puzzle-loose-piece"));
  const puzzleStatus = document.getElementById("puzzleStatus");
  const puzzlePieceCount = document.getElementById("puzzlePieceCount");
  const shuffleButton = document.getElementById("shufflePuzzle");
  const puzzleNextButton = document.getElementById("puzzleNextButton");
  const puzzleImageUrl = "assets/images/05-puzzle-lavender.webp";
  let placedPieces = [null, null, null];
  let trayOrder = [2, 0, 1];
  let selectedPieceId = null;

  function shuffleTrayOrder() {
    const order = [0, 1, 2];
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  function renderPuzzle() {
    puzzleSlots.forEach((slot, slotIndex) => {
      const pieceId = placedPieces[slotIndex];
      slot.classList.toggle("filled", pieceId !== null);
      slot.classList.toggle("correct", pieceId === slotIndex);
      slot.classList.remove("drop-ready");
      if (pieceId === null) {
        slot.style.backgroundImage = "none";
        slot.style.backgroundPosition = "center";
        slot.querySelector("span").textContent = String(slotIndex + 1).padStart(2, "0");
      } else {
        slot.style.backgroundImage = `url("${puzzleImageUrl}")`;
        slot.style.backgroundPosition = `50% ${pieceId * 50}%`;
        slot.querySelector("span").textContent = "";
      }
    });

    const placedIds = placedPieces.filter((pieceId) => pieceId !== null);
    const remaining = puzzlePieces.filter((piece) => !placedIds.includes(Number(piece.dataset.piece)));
    trayOrder.forEach((pieceId) => {
      const piece = puzzlePieces.find((item) => Number(item.dataset.piece) === pieceId);
      if (piece && remaining.includes(piece)) puzzleTray.appendChild(piece);
    });

    puzzlePieces.forEach((piece) => {
      const pieceId = Number(piece.dataset.piece);
      const isPlaced = placedIds.includes(pieceId);
      piece.hidden = isPlaced;
      piece.classList.toggle("selected", selectedPieceId === pieceId && !isPlaced);
      piece.setAttribute("aria-pressed", String(selectedPieceId === pieceId && !isPlaced));
      piece.style.backgroundPosition = `50% ${pieceId * 50}%`;
    });

    const placedCount = placedIds.length;
    const correctCount = placedPieces.reduce((count, pieceId, slotIndex) => count + (pieceId === slotIndex ? 1 : 0), 0);
    const solved = correctCount === 3;
    puzzlePieceCount.textContent = `${placedCount} / 3 placed`;
    puzzleStatus.textContent = solved
      ? "The picture is complete. Your little gift is ready. ♡"
      : placedCount === 3
        ? "Hampir! Ketuk potongan yang terpasang untuk mengembalikannya, lalu coba lagi."
        : `Potongan terpasang: ${placedCount} / 3 · Tepat: ${correctCount} / 3`;
    puzzleNextButton.disabled = !solved;
  }

  function placePiece(slotIndex, pieceId) {
    if (pieceId === null || pieceId === undefined) return;
    const alreadyAt = placedPieces.indexOf(pieceId);
    if (alreadyAt !== -1) placedPieces[alreadyAt] = null;
    if (placedPieces[slotIndex] !== null) placedPieces[slotIndex] = null;
    placedPieces[slotIndex] = pieceId;
    selectedPieceId = null;
    renderPuzzle();
  }

  puzzlePieces.forEach((piece) => {
    const pieceId = Number(piece.dataset.piece);
    piece.addEventListener("click", () => {
      selectedPieceId = selectedPieceId === pieceId ? null : pieceId;
      renderPuzzle();
    });
    piece.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", String(pieceId));
      event.dataTransfer.effectAllowed = "move";
      piece.classList.add("dragging");
    });
    piece.addEventListener("dragend", () => piece.classList.remove("dragging"));
  });

  puzzleSlots.forEach((slot, slotIndex) => {
    slot.addEventListener("click", () => {
      if (selectedPieceId !== null) {
        placePiece(slotIndex, selectedPieceId);
      } else if (placedPieces[slotIndex] !== null) {
        // Tapping an occupied space returns that piece to the tray.
        placedPieces[slotIndex] = null;
        renderPuzzle();
      }
    });
    slot.addEventListener("dragover", (event) => {
      event.preventDefault();
      slot.classList.add("drop-ready");
    });
    slot.addEventListener("dragleave", () => slot.classList.remove("drop-ready"));
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      slot.classList.remove("drop-ready");
      const pieceId = Number(event.dataTransfer.getData("text/plain"));
      if (Number.isInteger(pieceId) && pieceId >= 0 && pieceId <= 2) placePiece(slotIndex, pieceId);
    });
  });

  shuffleButton.addEventListener("click", () => {
    placedPieces = [null, null, null];
    selectedPieceId = null;
    trayOrder = shuffleTrayOrder();
    renderPuzzle();
    showToast("Puzzle sudah diacak ulang.");
  });

  // The “Belum” button only enlarges “Iya”; it does not submit an answer.
  const yesButton = document.getElementById("yesButton");
  const notYetButton = document.getElementById("notYetButton");
  const answerHint = document.getElementById("answerHint");
  let notYetClicks = 0;
  notYetButton.addEventListener("click", () => {
    notYetClicks += 1;
    const scale = Math.min(1 + notYetClicks * 0.12, 1.78);
    yesButton.style.setProperty("--yes-scale", String(scale));
    answerHint.textContent = notYetClicks >= 6
      ? "Sepertinya tombol Iya ingin sekali kamu perhatikan ♡"
      : "Tombol Iya jadi sedikit lebih besar... ♡";
  });

  yesButton.addEventListener("click", () => {
    goTo(7);
  });

  document.getElementById("readAgain").addEventListener("click", () => {
    notYetClicks = 0;
    yesButton.style.setProperty("--yes-scale", "1");
    answerHint.textContent = "Choose your answer ♡";
    placedPieces = [null, null, null];
    selectedPieceId = null;
    trayOrder = [2, 0, 1];
    renderPuzzle();
    goTo(0);
  });

  // Build an image card locally for Download Card / Share Card.
  function createAnswerCardBlob() {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1500;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Canvas tidak tersedia di browser ini."));
        return;
      }

      const background = context.createLinearGradient(0, 0, 1200, 1500);
      background.addColorStop(0, "#fff9ee");
      background.addColorStop(1, "#f5dfd8");
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = "#8c6c5d";
      context.lineWidth = 8;
      context.strokeRect(35, 35, 1130, 1430);
      context.setLineDash([8, 12]);
      context.lineWidth = 2;
      context.strokeStyle = "#c9aa98";
      context.strokeRect(58, 58, 1084, 1384);
      context.setLineDash([]);

      const image = new Image();
      image.src = "assets/images/06-answer-starry-night.webp";
      image.onload = () => {
        context.save();
        context.translate(600, 560);
        context.rotate(-0.035);
        context.fillStyle = "#fffdf8";
        context.fillRect(-365, -315, 730, 690);
        const targetW = 680;
        const targetH = 540;
        const imageRatio = image.width / image.height;
        const targetRatio = targetW / targetH;
        let sx = 0, sy = 0, sw = image.width, sh = image.height;
        if (imageRatio > targetRatio) {
          sw = image.height * targetRatio;
          sx = (image.width - sw) / 2;
        } else {
          sh = image.width / targetRatio;
          sy = (image.height - sh) / 2;
        }
        context.drawImage(image, sx, sy, sw, sh, -340, -290, targetW, targetH);
        context.restore();

        context.textAlign = "center";
        context.fillStyle = "#a83a52";
        context.font = "italic 58px Georgia, serif";
        context.fillText("The End... or the Beginning?", 600, 1020);
        context.fillStyle = "#c94d65";
        context.font = "bold 124px Georgia, serif";
        context.fillText("Yeay! ♡", 600, 1170);
        context.fillStyle = "#4b3933";
        context.font = "48px Georgia, serif";
        context.fillText("Terima kasih, Brilian!", 600, 1260);
        context.font = "italic 34px Georgia, serif";
        context.fillStyle = "#80685d";
        context.fillText("one step at a time ♡", 600, 1350);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Kartu tidak dapat dibuat."));
        }, "image/png");
      };
      image.onerror = () => reject(new Error("Foto kartu tidak dapat dimuat."));
    });
  }

  document.getElementById("downloadCard").addEventListener("click", async () => {
    try {
      const blob = await createAnswerCardBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "A-Little-Love-Story-for-Brilian.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Kartu jawaban berhasil disiapkan.");
    } catch (error) {
      showToast(error.message || "Gagal membuat kartu.");
    }
  });

  document.getElementById("shareCard").addEventListener("click", async () => {
    try {
      const blob = await createAnswerCardBlob();
      const file = new File([blob], "Love-Story-for-Brilian.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ title: "A Little Love Story for Brilian", text: "A little story, made with sincerity. ♡", files: [file] });
      } else if (navigator.share) {
        await navigator.share({ title: "A Little Love Story for Brilian", text: "A little story, made with sincerity. ♡", url: window.location.href });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Link website disalin. Kamu bisa membagikannya sekarang.");
      } else {
        showToast("Fitur share tidak tersedia di browser ini. Gunakan Download Card.");
      }
    } catch (error) {
      if (error.name !== "AbortError") showToast(error.message || "Belum bisa membagikan kartu.");
    }
  });

  // Initialize accessible page and puzzle states.
  pages.forEach((page, index) => page.setAttribute("aria-hidden", String(index !== 0)));
  renderPuzzle();
})();

/* ===== Peningkatan v2 ===== */
(() => {
  const pages = [...document.querySelectorAll(".page")];
  const board = document.getElementById("puzzleBoard");
  const nextPuzzle = document.getElementById("puzzleNextButton");
  const bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = "<i></i>";
  document.querySelector(".site-topline").after(bar);

  const current = () => pages.findIndex((p) => p.classList.contains("active"));

  function burst(count) {
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement("span");
      el.className = "fx";
      el.textContent = ["♥", "♡", "✿"][i % 3];
      el.setAttribute("aria-hidden", "true");
      el.style.left = `${Math.random() * 100}vw`;
      el.style.fontSize = `${14 + Math.random() * 18}px`;
      el.style.setProperty("--x", `${Math.random() * 120 - 60}px`);
      el.style.animationDuration = `${2.5 + Math.random() * 2.5}s`;
      el.style.animationDelay = `${Math.random() * 1.2}s`;
      el.addEventListener("animationend", () => el.remove());
      document.body.appendChild(el);
    }
  }

  function sync() {
    const i = current();
    bar.firstChild.style.width = `${(i / (pages.length - 1)) * 100}%`;
    document.body.classList.toggle("night", i >= 6);
  }
  const watch = new MutationObserver(sync);
  pages.forEach((p) => watch.observe(p, { attributes: true, attributeFilter: ["class"] }));

  new MutationObserver(() => {
    const solved = !nextPuzzle.disabled;
    if (solved && !board.classList.contains("solved")) burst(18);
    board.classList.toggle("solved", solved);
  }).observe(nextPuzzle, { attributes: true, attributeFilter: ["disabled"] });

  document.getElementById("yesButton").addEventListener("click", () => burst(70));

  // Panah keyboard dan geser layar mengikuti tombol navigasi (puzzle tetap terkunci).
  function step(selector) {
    const button = pages[current()].querySelector(selector);
    if (button && !button.disabled) button.click();
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step("[data-next]");
    if (e.key === "ArrowLeft") step("[data-prev]");
  });
  let start = null;
  document.addEventListener("touchstart", (e) => {
    start = e.touches.length === 1 && !e.target.closest("button") ? e.touches[0] : null;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? "[data-next]" : "[data-prev]");
    start = null;
  }, { passive: true });
  sync();
})();
