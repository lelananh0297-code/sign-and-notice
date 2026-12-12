/**
 * SIGN AND NOTICE ACADEMY - Guided Vocabulary Study & Comprehensive Check Engine
 * Workflow:
 * 1. Select Vocabulary Set (by Topic or All) + Batch (5 words per batch)
 * 2. Study each word: View word, IPA, meaning for 5s -> Hide meaning -> Type meaning (accepts synonyms)
 * 3. After every 5 words (Check Memory):
 *    - Round A: Multiple choice (A/B/C/D) for all 5 words
 *    - Round B: Matching (English <-> Vietnamese)
 *    - Round C: Tap meaning (Show word -> tap matching Vietnamese meaning button)
 * 4. Repeat for next 5 words until the entire set is completed
 * 5. Comprehensive Check across the whole set with 5 modes:
 *    - Mode 1: Nhìn từ - Chọn nghĩa
 *    - Mode 2: Nhìn từ - Nối nghĩa
 *    - Mode 3: Nghe từ - Chọn nghĩa
 *    - Mode 4: Xem nghĩa - Chọn từ
 *    - Mode 5: Xem nghĩa - Bấm từ
 */
(function () {
  let activeTimer = null;

  function clearActiveTimer() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[.,!?;:"'()\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripVietnameseAccents(str) {
    return normalizeText(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  const SYNONYM_GROUPS = [
    ['nguoi di bo', 'khach bo hanh', 'bo hanh'],
    ['mu bao hiem', 'non bao hiem'],
    ['vong xuyen', 'bung binh'],
    ['cam', 'ngan cam', 'khong duoc phep'],
    ['tron truot', 'tron'],
    ['nga tu', 'giao lo'],
    ['bai do xe', 'bai dau xe', 'noi do xe', 'khu vuc do xe'],
    ['dung lai', 'dung xe', 'dung'],
    ['vach qua duong', 'vach ke duong', 'vach qua duong cho nguoi di bo', 'vach ke duong cho nguoi di bo'],
    ['gioi han toc do', 'toc do toi da'],
    ['bat buoc', 'hieu lenh'],
    ['day an toan', 'day dai an toan'],
    ['den giao thong', 'den tin hieu'],
    ['khu vuc truong hoc', 'vung truong hoc', 'gan truong hoc'],
    ['cam di vao', 'cam vao', 'cam di nguoc chieu']
  ];

  function getAcceptedMeanings(vocabItem) {
    const rawList = [];
    if (vocabItem.meaning_vi) {
      rawList.push(vocabItem.meaning_vi);
      String(vocabItem.meaning_vi)
        .split(/[,;/]+/)
        .forEach((p) => rawList.push(p));
    }
    if (vocabItem.synonyms_vi) {
      String(vocabItem.synonyms_vi)
        .split(/[,;/]+/)
        .forEach((p) => rawList.push(p));
    }
    const normalizedSet = new Set();
    const unaccentedSet = new Set();

    rawList.forEach((item) => {
      const n = normalizeText(item);
      if (n) {
        normalizedSet.add(n);
        const u = stripVietnameseAccents(n);
        unaccentedSet.add(u);
        SYNONYM_GROUPS.forEach((group) => {
          if (group.includes(u)) {
            group.forEach((syn) => unaccentedSet.add(syn));
          }
        });
      }
    });

    return { normalizedSet, unaccentedSet };
  }

  function isMeaningAccepted(userInput, vocabItem) {
    const normInput = normalizeText(userInput);
    if (!normInput) return false;
    const unaccInput = stripVietnameseAccents(normInput);
    const { normalizedSet, unaccentedSet } = getAcceptedMeanings(vocabItem);
    return normalizedSet.has(normInput) || unaccentedSet.has(unaccInput);
  }

  function buildDistractors(targetItem, allPool, field, count = 3) {
    const others = shuffleArray(
      allPool.filter((x) => x.id !== targetItem.id && x[field] && x[field] !== targetItem[field])
    );
    const picked = [];
    const seen = new Set([targetItem[field]]);
    for (const o of others) {
      if (!seen.has(o[field])) {
        seen.add(o[field]);
        picked.push(o[field]);
        if (picked.length >= count) break;
      }
    }
    return shuffleArray([targetItem[field], ...picked]);
  }

  window.TSAVocabStudy = {
    clearActiveTimer,

    render(container, data, selectedTopicId, onTopicChange) {
      clearActiveTimer();
      const topics = data.topics || [];
      const allVocab = data.vocabulary || [];
      const activeSet =
        selectedTopicId === 'all'
          ? allVocab
          : allVocab.filter((v) => v.topic_id === selectedTopicId);

      if (activeSet.length === 0) {
        container.innerHTML = `
          <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p class="text-slate-600 mb-4">Bộ từ vựng này chưa có từ nào. Hãy chọn chủ đề khác.</p>
          </div>`;
        return;
      }

      const BATCH_SIZE = 5;
      const totalBatches = Math.ceil(activeSet.length / BATCH_SIZE);

      let state = {
        batchIdx: 0,
        // 'learn_5s' | 'learn_input' | 'learn_feedback' | 'check_abcd' | 'check_match' | 'check_tap' | 'batch_done' | 'final_menu' | 'final_play' | 'final_done'
        phase: 'learn_5s',
        wordInBatchIdx: 0,
        countdown: 5,
        inputVal: '',
        inputCorrect: false,
        // Check A/B/C/D & Tap state
        checkIdx: 0,
        checkOptions: [],
        checkAnswered: false,
        checkChosen: null,
        checkScore: 0,
        // Matching state
        matchLeft: [],
        matchRight: [],
        matchSelLeft: null,
        matchPairs: {},
        matchChecked: false,
        matchAllOk: false,
        // Final Comprehensive Check (5 modes)
        finalSequenceMode: true, // run all 5 modes or single mode
        finalModesOrder: ['look_choose_meaning', 'look_match_meaning', 'listen_choose_meaning', 'see_meaning_choose_word', 'see_meaning_tap_word'],
        finalModeIdx: 0,
        finalPool: [],
        finalItemIdx: 0,
        points: 0,
        streak: 0,
        finalScore: 0,
        finalTotalAnswered: 0
      };

      function getCurrentBatch() {
        const start = state.batchIdx * BATCH_SIZE;
        return activeSet.slice(start, start + BATCH_SIZE);
      }

      function startCountdown() {
        clearActiveTimer();
        state.countdown = 5;
        activeTimer = setInterval(() => {
          state.countdown -= 1;
          const badge = container.querySelector('#study-countdown-num');
          const bar = container.querySelector('#study-countdown-bar');
          if (badge) badge.textContent = `${Math.max(0, state.countdown)}s`;
          if (bar) bar.style.width = `${(Math.max(0, state.countdown) / 5) * 100}%`;
          if (state.countdown <= 0) {
            clearActiveTimer();
            state.phase = 'learn_input';
            state.inputVal = '';
            render();
          }
        }, 1000);
      }

      function initCheckABCD() {
        const batch = getCurrentBatch();
        state.phase = 'check_abcd';
        state.checkIdx = 0;
        state.checkScore = 0;
        state.checkAnswered = false;
        state.checkChosen = null;
        state.checkOptions = buildDistractors(batch[0], allVocab, 'meaning_vi', 3);
      }

      function initCheckMatch(wordsList) {
        state.matchLeft = wordsList.map((w, i) => ({ ...w, origIdx: i }));
        state.matchRight = shuffleArray(wordsList.map((w, i) => ({ ...w, origIdx: i })));
        state.matchSelLeft = null;
        state.matchPairs = {};
        state.matchChecked = false;
        state.matchAllOk = false;
      }

      function initCheckTap() {
        state.phase = 'check_tap';
        state.checkIdx = 0;
        state.checkScore = 0;
        state.checkAnswered = false;
        state.checkChosen = '';
        state.inputCorrect = false;
      }

      const FINAL_MODE_INFO = {
        look_choose_meaning: { title: '1. Nhìn từ – Chọn nghĩa', desc: 'Xem từ tiếng Anh và chọn nghĩa tiếng Việt đúng.' },
        look_match_meaning: { title: '2. Nhìn từ – Nối nghĩa', desc: 'Nối các từ tiếng Anh với nghĩa tiếng Việt tương ứng.' },
        listen_choose_meaning: { title: '3. Nghe từ – Chọn nghĩa', desc: 'Nghe phát âm tiếng Anh (ẩn mặt chữ) và chọn nghĩa đúng.' },
        see_meaning_choose_word: { title: '4. Xem nghĩa – Chọn từ', desc: 'Đọc nghĩa tiếng Việt và chọn từ tiếng Anh đúng (A/B/C/D).' },
        see_meaning_tap_word: { title: '5. Xem nghĩa – Bấm từ', desc: 'Đọc nghĩa tiếng Việt và gõ chính xác từ tiếng Anh tương ứng.' }
      };

      function startFinalMode(modeKey, sequence = true) {
        clearActiveTimer();
        state.finalSequenceMode = sequence;
        if (sequence) {
          state.finalModeIdx = state.finalModesOrder.indexOf(modeKey);
          if (state.finalModeIdx < 0) state.finalModeIdx = 0;
        }
        if (state.finalModeIdx === 0 || !sequence) { state.finalScore = 0; state.finalTotalAnswered = 0; }
        state.phase = 'final_play';
        state.finalPool = shuffleArray(activeSet);
        state.finalItemIdx = 0;
        state.checkAnswered = false;
        state.checkChosen = null;

        const currentMode = state.finalModesOrder[state.finalModeIdx];
        if (currentMode === 'look_match_meaning') {
          initCheckMatch(state.finalPool.slice(0, Math.min(6, state.finalPool.length)));
        } else if (currentMode === 'look_choose_meaning' || currentMode === 'listen_choose_meaning') {
          state.checkOptions = buildDistractors(state.finalPool[0], allVocab, 'meaning_vi', 3);
        } else if (currentMode === 'see_meaning_choose_word') {
          state.checkOptions = buildDistractors(state.finalPool[0], allVocab, 'word', 3);
        } else if (currentMode === 'see_meaning_tap_word') {
          state.checkOptions = shuffleArray(
            buildDistractors(state.finalPool[0], allVocab, 'word', Math.min(5, Math.max(3, allVocab.length - 1)))
          );
        }
        render();
        if (currentMode === 'listen_choose_meaning') {
          window.TSAStudentUI.speakText(state.finalPool[0].word, state.finalPool[0].audio_url);
        }
      }

      function render() {
        const batch = getCurrentBatch();
        const currentWord = batch[state.wordInBatchIdx];
        const topicTitle =
          selectedTopicId === 'all'
            ? 'Tất cả chủ đề'
            : (topics.find((t) => t.id === selectedTopicId)?.title || 'Bộ từ vựng');

        // Top Bar: Set selector & Batch progress
        const topControlsHtml = `
          <div class="bg-white rounded-2xl border border-slate-200 p-4 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-3">
              <div>
                <label class="block text-[11px] font-bold uppercase text-slate-400 mb-1">Chọn bộ từ để học</label>
                <select id="study-topic-select" class="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800">
                  <option value="all" ${selectedTopicId === 'all' ? 'selected' : ''}>Tất cả từ vựng (${allVocab.length} từ)</option>
                  ${topics
                    .map((t) => {
                      const cnt = allVocab.filter((v) => v.topic_id === t.id).length;
                      return `<option value="${escapeHtml(t.id)}" ${selectedTopicId === t.id ? 'selected' : ''}>${escapeHtml(t.title)} (${cnt} từ)</option>`;
                    })
                    .join('')}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase text-slate-400 mb-1">Nhóm 5 từ</label>
                <select id="study-batch-select" class="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800">
                  ${Array.from({ length: totalBatches }, (_, i) => {
                    const s = i * BATCH_SIZE + 1;
                    const e = Math.min((i + 1) * BATCH_SIZE, activeSet.length);
                    return `<option value="${i}" ${state.batchIdx === i ? 'selected' : ''}>Nhóm ${i + 1} (Từ ${s}–${e})</option>`;
                  }).join('')}
                </select>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-extrabold">Điểm: ${state.points}</span>
              <button type="button" id="jump-final-check-btn" class="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-sm font-bold hover:bg-indigo-100 transition">
                Check tổng hợp (${activeSet.length} từ)
              </button>
            </div>
          </div>`;

        let stageHtml = '';

        // ---------------- PHASE 1: LEARN 5 SECONDS ----------------
        if (state.phase === 'learn_5s') {
          stageHtml = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border-2 border-blue-200 shadow-sm p-6 sm:p-8 text-center">
              <div class="flex items-center justify-between text-xs font-bold text-slate-500 mb-4">
                <span>Nhóm ${state.batchIdx + 1}/${totalBatches} · Từ ${state.wordInBatchIdx + 1}/${batch.length}</span>
                <span class="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800">Ghi nhớ trong <span id="study-countdown-num">${state.countdown}s</span></span>
              </div>
              <div class="w-full bg-slate-100 rounded-full h-2 mb-6 overflow-hidden">
                <div id="study-countdown-bar" class="bg-blue-600 h-2 transition-all duration-1000" style="width:${(state.countdown / 5) * 100}%"></div>
              </div>
              ${currentWord.image_url ? `<img src="${escapeHtml(currentWord.image_url)}" alt="" class="h-28 w-28 object-contain mx-auto mb-4" />` : ''}
              <h3 class="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-2">${escapeHtml(currentWord.word)}</h3>
              ${currentWord.ipa ? `<div class="text-base font-mono text-slate-500 mb-3">${escapeHtml(currentWord.ipa)}</div>` : ''}
              <div class="inline-block px-5 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xl font-bold text-emerald-700 mb-4">
                ${escapeHtml(currentWord.meaning_vi)}
              </div>
              ${currentWord.example_sentence ? `<p class="text-sm text-slate-500 italic mb-5">"${escapeHtml(currentWord.example_sentence)}"</p>` : ''}
              <div class="flex justify-center gap-3">
                <button type="button" id="study-speak-btn" class="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 font-bold text-sm hover:bg-blue-100">Nghe phát âm</button>
                <button type="button" id="study-skip-5s" class="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800">Đã nhớ, ẩn nghĩa ngay →</button>
              </div>
            </div>`;
        }

        // ---------------- PHASE 1B: HIDE MEANING -> TYPE MEANING ----------------
        else if (state.phase === 'learn_input' || state.phase === 'learn_feedback') {
          const isFb = state.phase === 'learn_feedback';
          stageHtml = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center">
              <div class="flex items-center justify-between text-xs font-bold text-slate-500 mb-5">
                <span>Nhóm ${state.batchIdx + 1}/${totalBatches} · Từ ${state.wordInBatchIdx + 1}/${batch.length}</span>
                <span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">Kiểm tra trí nhớ</span>
              </div>
              <h3 class="text-3xl font-extrabold text-slate-900 mb-1">${escapeHtml(currentWord.word)}</h3>
              ${currentWord.ipa ? `<div class="text-base font-mono text-slate-500 mb-4">${escapeHtml(currentWord.ipa)}</div>` : ''}
              <button type="button" id="study-speak-btn" class="mb-5 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100">Nghe phát âm</button>
              <form id="study-meaning-form" class="space-y-4 text-left">
                <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Nhập nghĩa tiếng Việt (chấp nhận từ đồng nghĩa):</label>
                  <input id="study-meaning-input" type="text" ${isFb ? 'disabled' : ''} value="${escapeHtml(state.inputVal)}" placeholder="Gõ nghĩa tiếng Việt..." class="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-blue-500 focus:outline-none text-base font-medium" autocomplete="off" />
                </div>
                ${
                  !isFb
                    ? `<button type="submit" class="w-full py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition">Kiểm tra</button>`
                    : `<div class="p-4 rounded-xl border ${state.inputCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}">
                        <div class="font-bold mb-1">${state.inputCorrect ? 'Chính xác!' : 'Chưa đúng!'}</div>
                        <div class="text-sm">Nghĩa chuẩn: <strong>${escapeHtml(currentWord.meaning_vi)}</strong></div>
                      </div>
                      <button type="button" id="study-next-word-btn" class="w-full py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition">
                        ${state.wordInBatchIdx < batch.length - 1 ? 'Học từ tiếp theo →' : `Kiểm tra trí nhớ ${batch.length} từ vừa học →`}
                      </button>`
                }
              </form>
            </div>`;
        }

        // ---------------- PHASE 2A: CHECK MEMORY - A B C D ----------------
        else if (state.phase === 'check_abcd') {
          const qWord = batch[state.checkIdx];
          stageHtml = `
            <div class="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div class="flex items-center justify-between mb-4">
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">Check Memory · Vòng 1/3: Chọn nghĩa A B C D</span>
                <span class="text-xs font-bold text-slate-500">Từ ${state.checkIdx + 1}/${batch.length}</span>
              </div>
              <div class="text-center py-4 mb-5 bg-slate-50 rounded-2xl border border-slate-100">
                <div class="text-3xl font-extrabold text-slate-900">${escapeHtml(qWord.word)}</div>
                ${qWord.ipa ? `<div class="text-sm font-mono text-slate-500 mt-1">${escapeHtml(qWord.ipa)}</div>` : ''}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${state.checkOptions
                  .map((opt, idx) => {
                    const letter = ['A', 'B', 'C', 'D'][idx] || '';
                    let cls = 'border-slate-200 bg-white hover:border-blue-400 text-slate-800';
                    if (state.checkAnswered) {
                      if (opt === qWord.meaning_vi) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
                      else if (opt === state.checkChosen) cls = 'border-red-500 bg-red-50 text-red-900';
                      else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                    return `<button type="button" data-opt="${escapeHtml(opt)}" ${state.checkAnswered ? 'disabled' : ''} class="chk-abcd-btn text-left px-4 py-3.5 rounded-xl border-2 font-semibold transition ${cls}">
                      <span class="inline-block w-6 font-bold text-blue-600">${letter}.</span> ${escapeHtml(opt)}
                    </button>`;
                  })
                  .join('')}
              </div>
              ${
                state.checkAnswered
                  ? `<div class="mt-5 text-right">
                      <button type="button" id="chk-abcd-next" class="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800">
                        ${state.checkIdx < batch.length - 1 ? 'Từ tiếp theo →' : 'Sang Vòng 2: Nối nghĩa →'}
                      </button>
                    </div>`
                  : ''
              }
            </div>`;
        }

        // ---------------- PHASE 2B: CHECK MEMORY - MATCHING ----------------
        else if (state.phase === 'check_match') {
          stageHtml = renderMatchingBox(
            'Check Memory · Vòng 2/3: Nối từ với nghĩa',
            'Nhấn từ tiếng Anh ở cột trái rồi nhấn nghĩa tương ứng ở cột phải.',
            state,
            'Sang Vòng 3: Bấm nghĩa →'
          );
        }

        // ---------------- PHASE 2C: CHECK MEMORY - TYPE MEANING ----------------
        else if (state.phase === 'check_tap') {
          const qWord = batch[state.checkIdx];
          stageHtml = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div class="flex items-center justify-between mb-4">
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Check Memory · Vòng 3/3: Cho từ, gõ nghĩa</span>
                <span class="text-xs font-bold text-slate-500">Từ ${state.checkIdx + 1}/${batch.length}</span>
              </div>
              <div class="text-center py-5 mb-5 bg-slate-50 rounded-2xl border border-slate-100">
                <div class="text-3xl font-extrabold text-slate-900">${escapeHtml(qWord.word)}</div>
                ${qWord.ipa ? `<div class="text-sm font-mono text-slate-500 mt-1">${escapeHtml(qWord.ipa)}</div>` : ''}
              </div>
              <form id="chk-type-meaning-form" class="space-y-4">
                <div>
                  <label class="block text-sm font-bold text-slate-700 mb-1.5">Gõ nghĩa tiếng Việt của từ trên (chấp nhận từ đồng nghĩa):</label>
                  <input id="chk-type-meaning-input" type="text" ${state.checkAnswered ? 'disabled' : ''} value="${escapeHtml(state.checkChosen || '')}" placeholder="Nhập nghĩa tiếng Việt..." class="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none text-base font-medium" autocomplete="off" />
                </div>
                ${
                  !state.checkAnswered
                    ? `<button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition">Kiểm tra</button>`
                    : `<div class="p-4 rounded-xl border ${state.inputCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}">
                        <div class="font-bold mb-1">${state.inputCorrect ? 'Chính xác!' : 'Chưa đúng!'}</div>
                        <div class="text-sm">Nghĩa chuẩn: <strong>${escapeHtml(qWord.meaning_vi)}</strong></div>
                      </div>
                      <button type="button" id="chk-tap-next" class="w-full py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition">
                        ${state.checkIdx < batch.length - 1 ? 'Từ tiếp theo →' : 'Hoàn thành nhóm từ →'}
                      </button>`
                }
              </form>
            </div>`;
        }

        // ---------------- PHASE: BATCH DONE ----------------
        else if (state.phase === 'batch_done') {
          const hasMore = state.batchIdx < totalBatches - 1;
          stageHtml = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center">
              <div class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-3">Hoàn thành Nhóm ${state.batchIdx + 1}/${totalBatches}</div>
              <h3 class="text-2xl font-extrabold text-slate-900 mb-2">Tuyệt vời! Bạn đã nhớ xong ${batch.length} từ!</h3>
              <p class="text-slate-600 mb-6">${
                hasMore
                  ? `Tiếp tục học nhóm 5 từ tiếp theo trong bộ "${escapeHtml(topicTitle)}".`
                  : `Bạn đã học hết toàn bộ ${activeSet.length} từ trong bộ "${escapeHtml(topicTitle)}"! Sẵn sàng làm bài Check Tổng Hợp 5 chế độ.`
              }</p>
              ${
                hasMore
                  ? `<button type="button" id="next-batch-btn" class="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition">Học 5 từ tiếp theo →</button>`
                  : `<button type="button" id="go-final-menu-btn" class="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition">Vào Check Tổng Hợp 5 Chế Độ →</button>`
              }
            </div>`;
        }

        // ---------------- PHASE: FINAL COMPREHENSIVE MENU ----------------
        else if (state.phase === 'final_menu') {
          stageHtml = `
            <div class="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div class="text-center mb-6">
                <span class="inline-block px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold mb-2">Check Tổng Hợp (${activeSet.length} từ)</span>
                <h3 class="text-2xl font-extrabold text-slate-900">Kiểm tra toàn bộ bộ từ: ${escapeHtml(topicTitle)}</h3>
                <p class="text-sm text-slate-600 mt-1">Chọn luyện tập lần lượt cả 5 chế độ hoặc chọn riêng từng chế độ bên dưới.</p>
              </div>
              <div class="text-center mb-6">
                <button type="button" id="start-all-5-modes" class="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-sm transition">
                  Bắt đầu đủ 5 chế độ liên tiếp →
                </button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${state.finalModesOrder
                  .map((mKey) => {
                    const info = FINAL_MODE_INFO[mKey];
                    return `
                      <button type="button" data-mode="${mKey}" class="pick-final-mode text-left p-4 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                        <div class="font-bold text-slate-900 mb-1">${info.title}</div>
                        <div class="text-xs text-slate-500">${info.desc}</div>
                      </button>`;
                  })
                  .join('')}
              </div>
            </div>`;
        }

        // ---------------- PHASE: FINAL COMPREHENSIVE PLAY ----------------
        else if (state.phase === 'final_play') {
          const modeKey = state.finalModesOrder[state.finalModeIdx];
          const info = FINAL_MODE_INFO[modeKey];
          const item = state.finalPool[state.finalItemIdx];

          if (modeKey === 'look_match_meaning') {
            stageHtml = renderMatchingBox(
              `Check Tổng Hợp · ${info.title}`,
              info.desc,
              state,
              state.finalSequenceMode && state.finalModeIdx < 4 ? 'Sang chế độ tiếp theo →' : 'Hoàn thành Check Tổng Hợp'
            );
          } else {
            const isListen = modeKey === 'listen_choose_meaning';
            const isSeeMeaning = modeKey === 'see_meaning_choose_word' || modeKey === 'see_meaning_tap_word';
            const targetAnswer = isSeeMeaning ? item.word : item.meaning_vi;

            stageHtml = `
              <div class="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
                <div class="flex items-center justify-between mb-4">
                  <span class="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">${info.title}</span>
                  <span class="text-xs font-bold text-slate-500">Câu ${state.finalItemIdx + 1}/${state.finalPool.length}</span>
                </div>

                <div class="text-center py-6 mb-5 bg-slate-50 rounded-2xl border border-slate-100">
                  ${
                    isListen
                      ? `<button type="button" id="final-listen-btn" class="px-6 py-3 rounded-2xl bg-blue-600 text-white font-bold shadow hover:bg-blue-700 transition">
                          Nghe phát âm từ tiếng Anh
                        </button>
                        ${state.checkAnswered ? `<div class="mt-3 text-xl font-extrabold text-slate-900">${escapeHtml(item.word)} <span class="text-sm font-mono text-slate-500">${escapeHtml(item.ipa || '')}</span></div>` : ''}`
                      : isSeeMeaning
                      ? `<div class="text-xs uppercase font-bold text-slate-400 mb-1">Nghĩa tiếng Việt</div>
                         <div class="text-2xl sm:text-3xl font-extrabold text-emerald-700">${escapeHtml(item.meaning_vi)}</div>`
                      : `<div class="text-3xl font-extrabold text-slate-900">${escapeHtml(item.word)}</div>
                         ${item.ipa ? `<div class="text-sm font-mono text-slate-500 mt-1">${escapeHtml(item.ipa)}</div>` : ''}`
                  }
                </div>

                ${
                  modeKey === 'see_meaning_tap_word'
                    ? `<form id="final-type-word-form" class="space-y-4">
                        <div>
                          <label class="block text-sm font-bold text-slate-700 mb-1.5">Gõ từ tiếng Anh tương ứng:</label>
                          <input id="final-type-word-input" type="text" ${state.checkAnswered ? 'disabled' : ''} value="${escapeHtml(state.checkChosen || '')}" placeholder="Nhập từ tiếng Anh..." class="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-indigo-500 focus:outline-none text-base font-medium" autocomplete="off" />
                        </div>
                        ${
                          !state.checkAnswered
                            ? `<button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition">Kiểm tra</button>`
                            : `<div class="p-4 rounded-xl border ${state.inputCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}">
                                <div class="font-bold mb-1">${state.inputCorrect ? 'Chính xác!' : 'Chưa đúng!'}</div>
                                <div class="text-sm">Từ đúng: <strong>${escapeHtml(item.word)}</strong> ${item.ipa ? `<span class="font-mono text-xs">(${escapeHtml(item.ipa)})</span>` : ''}</div>
                              </div>`
                        }
                      </form>`
                    : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        ${state.checkOptions
                          .map((opt, idx) => {
                            let cls = 'border-slate-200 bg-white hover:border-indigo-400 text-slate-800';
                            if (state.checkAnswered) {
                              if (opt === targetAnswer) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
                              else if (opt === state.checkChosen) cls = 'border-red-500 bg-red-50 text-red-900';
                              else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                            }
                            const prefix = `<span class="inline-block w-6 font-bold text-indigo-600">${['A', 'B', 'C', 'D'][idx]}.</span>`;
                            return `<button type="button" data-opt="${escapeHtml(opt)}" ${state.checkAnswered ? 'disabled' : ''} class="final-opt-btn text-left px-4 py-3.5 rounded-xl border-2 font-semibold transition ${cls}">${prefix}${escapeHtml(opt)}</button>`;
                          })
                          .join('')}
                      </div>`
                }

                ${
                  state.checkAnswered
                    ? `<div class="mt-6 text-right">
                        <button type="button" id="final-next-btn" class="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800">
                          ${
                            state.finalItemIdx < state.finalPool.length - 1
                              ? 'Câu tiếp theo →'
                              : state.finalSequenceMode && state.finalModeIdx < 4
                              ? 'Sang chế độ tiếp theo →'
                              : 'Xem tổng kết →'
                          }
                        </button>
                      </div>`
                    : ''
                }
              </div>`;
          }
        }

        // ---------------- PHASE: FINAL DONE ----------------
        else if (state.phase === 'final_done') {
          const pct = state.finalTotalAnswered > 0 ? Math.round((state.finalScore / state.finalTotalAnswered) * 100) : 100;
          const evalInfo = window.TSAFX
            ? window.TSAFX.getResultEvaluation(pct)
            : { title: 'Hoàn thành!', message: '', badgeClass: 'bg-emerald-600 text-white', illustration: '' };
          stageHtml = `
            <div class="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-10 text-center">
              <div class="mb-4">${evalInfo.illustration}</div>
              <div class="inline-block px-4 py-1.5 rounded-full text-sm font-bold ${evalInfo.badgeClass} mb-3">${evalInfo.title}</div>
              <h3 class="text-2xl font-extrabold text-slate-900 mb-2">Hoàn thành Check Tổng Hợp!</h3>
              <p class="text-slate-600 mb-5">${evalInfo.message}</p>
              <div class="grid grid-cols-3 gap-3 mb-6">
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Trả lời đúng</div>
                  <div class="text-xl font-extrabold text-blue-600">${state.finalScore}/${state.finalTotalAnswered}</div>
                </div>
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Tỷ lệ đúng</div>
                  <div class="text-xl font-extrabold text-emerald-600">${pct}%</div>
                </div>
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Tổng điểm</div>
                  <div class="text-xl font-extrabold text-amber-600">+${state.points}</div>
                </div>
              </div>
              <div class="flex flex-wrap justify-center gap-3">
                <button type="button" id="final-again-btn" class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-sm">Chọn chế độ Check lại</button>
                <button type="button" id="study-restart-btn" class="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200">Học lại từ đầu</button>
              </div>
            </div>`;
          setTimeout(() => {
            if (window.TSAFX) {
              window.TSAFX.playCelebrationSound();
              window.TSAFX.launchFireworks(pct);
            }
          }, 50);
        }

        container.innerHTML = `${topControlsHtml}${stageHtml}`;
        bindEvents(batch, currentWord);
      }

      function renderMatchingBox(badgeText, descText, st, nextLabel) {
        const pairColors = ['bg-blue-100 border-blue-400 text-blue-900', 'bg-emerald-100 border-emerald-400 text-emerald-900', 'bg-purple-100 border-purple-400 text-purple-900', 'bg-amber-100 border-amber-400 text-amber-900', 'bg-rose-100 border-rose-400 text-rose-900', 'bg-teal-100 border-teal-400 text-teal-900'];
        const rightToLeft = {};
        Object.entries(st.matchPairs).forEach(([l, r]) => {
          rightToLeft[r] = Number(l);
        });

        return `
          <div class="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 mb-3">${badgeText}</span>
            <p class="text-sm text-slate-600 mb-5">${descText}</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              <div class="space-y-2">
                ${st.matchLeft
                  .map((item, lIdx) => {
                    const isSel = st.matchSelLeft === lIdx;
                    const rIdx = st.matchPairs[lIdx];
                    let cls = 'border-slate-200 bg-white hover:border-blue-400';
                    if (isSel) cls = 'border-blue-600 bg-blue-50 ring-2 ring-blue-200';
                    else if (rIdx !== undefined) {
                      if (st.matchChecked) {
                        cls = item.origIdx === st.matchRight[rIdx].origIdx ? 'border-emerald-500 bg-emerald-50' : 'border-red-500 bg-red-50';
                      } else {
                        cls = pairColors[lIdx % pairColors.length];
                      }
                    }
                    return `<button type="button" data-l="${lIdx}" ${st.matchChecked ? 'disabled' : ''} class="vs-match-l w-full text-left px-4 py-3 rounded-xl border-2 font-bold text-sm flex justify-between items-center ${cls}">
                      <span>${escapeHtml(item.word)}</span>
                      ${rIdx !== undefined ? `<span class="text-xs px-2 py-0.5 rounded-full bg-white border border-current">#${lIdx + 1}</span>` : ''}
                    </button>`;
                  })
                  .join('')}
              </div>
              <div class="space-y-2">
                ${st.matchRight
                  .map((item, rIdx) => {
                    const lIdx = rightToLeft[rIdx];
                    let cls = 'border-slate-200 bg-white hover:border-emerald-400';
                    if (lIdx !== undefined) {
                      if (st.matchChecked) {
                        cls = st.matchLeft[lIdx].origIdx === item.origIdx ? 'border-emerald-500 bg-emerald-50' : 'border-red-500 bg-red-50';
                      } else {
                        cls = pairColors[lIdx % pairColors.length];
                      }
                    }
                    return `<button type="button" data-r="${rIdx}" ${st.matchChecked ? 'disabled' : ''} class="vs-match-r w-full text-left px-4 py-3 rounded-xl border-2 font-medium text-sm flex justify-between items-center ${cls}">
                      <span>${escapeHtml(item.meaning_vi)}</span>
                      ${lIdx !== undefined ? `<span class="text-xs px-2 py-0.5 rounded-full bg-white border border-current">#${lIdx + 1}</span>` : ''}
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
            ${
              !st.matchChecked
                ? `<button type="button" id="vs-match-check" ${Object.keys(st.matchPairs).length < st.matchLeft.length ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 disabled:opacity-40">Kiểm tra nối cặp</button>`
                : `<div class="flex items-center justify-between p-4 rounded-xl ${st.matchAllOk ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}">
                    <span class="font-bold text-sm">${st.matchAllOk ? 'Chính xác tất cả!' : 'Một số cặp chưa khớp, hãy xem lại màu đỏ nhé!'}</span>
                    <button type="button" id="vs-match-next" class="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-sm">${nextLabel}</button>
                  </div>`
            }
          </div>`;
      }

      function bindEvents(batch, currentWord) {
        container.querySelector('#study-topic-select').addEventListener('change', (e) => {
          clearActiveTimer();
          onTopicChange(e.target.value);
        });
        container.querySelector('#study-batch-select').addEventListener('change', (e) => {
          clearActiveTimer();
          state.batchIdx = Number(e.target.value);
          state.wordInBatchIdx = 0;
          state.phase = 'learn_5s';
          render();
          startCountdown();
        });
        container.querySelector('#jump-final-check-btn').addEventListener('click', () => {
          clearActiveTimer();
          state.phase = 'final_menu';
          render();
        });

        const speakBtn = container.querySelector('#study-speak-btn');
        if (speakBtn) {
          speakBtn.addEventListener('click', () =>
            window.TSAStudentUI.speakText(currentWord.word, currentWord.audio_url)
          );
        }

        if (state.phase === 'learn_5s') {
          container.querySelector('#study-skip-5s').addEventListener('click', () => {
            clearActiveTimer();
            state.phase = 'learn_input';
            state.inputVal = '';
            render();
          });
        } else if (state.phase === 'learn_input' || state.phase === 'learn_feedback') {
          const inp = container.querySelector('#study-meaning-input');
          if (inp && state.phase === 'learn_input') inp.focus();

          container.querySelector('#study-meaning-form').addEventListener('submit', (e) => {
            e.preventDefault();
            if (state.phase !== 'learn_input') return;
            const val = inp.value;
            state.inputVal = val;
            state.inputCorrect = isMeaningAccepted(val, currentWord);
            if (state.inputCorrect) {
              state.streak += 1;
              const earned = 10 + (state.streak >= 2 ? 5 : 0);
              state.points += earned;
              if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
            } else {
              state.streak = 0;
              if (window.TSAFX) window.TSAFX.playWrongSound();
            }
            state.phase = 'learn_feedback';
            render();
          });

          const nextW = container.querySelector('#study-next-word-btn');
          if (nextW) {
            nextW.addEventListener('click', () => {
              if (state.wordInBatchIdx < batch.length - 1) {
                state.wordInBatchIdx += 1;
                state.phase = 'learn_5s';
                render();
                startCountdown();
              } else {
                initCheckABCD();
                render();
              }
            });
          }
        } else if (state.phase === 'check_abcd') {
          container.querySelectorAll('.chk-abcd-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (state.checkAnswered) return;
              state.checkChosen = b.getAttribute('data-opt');
              state.checkAnswered = true;
              if (state.checkChosen === batch[state.checkIdx].meaning_vi) {
                state.checkScore += 1;
                state.streak += 1;
                const earned = 10 + (state.streak >= 2 ? 5 : 0);
                state.points += earned;
                if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
              } else {
                state.streak = 0;
                if (window.TSAFX) window.TSAFX.playWrongSound();
              }
              render();
            })
          );
          const nextBtn = container.querySelector('#chk-abcd-next');
          if (nextBtn) {
            nextBtn.addEventListener('click', () => {
              if (state.checkIdx < batch.length - 1) {
                state.checkIdx += 1;
                state.checkAnswered = false;
                state.checkChosen = null;
                state.checkOptions = buildDistractors(batch[state.checkIdx], allVocab, 'meaning_vi', 3);
                render();
              } else {
                state.phase = 'check_match';
                initCheckMatch(batch);
                render();
              }
            });
          }
        } else if (state.phase === 'check_match' || (state.phase === 'final_play' && state.finalModesOrder[state.finalModeIdx] === 'look_match_meaning')) {
          container.querySelectorAll('.vs-match-l').forEach((b) =>
            b.addEventListener('click', () => {
              if (state.matchChecked) return;
              const l = Number(b.getAttribute('data-l'));
              state.matchSelLeft = state.matchSelLeft === l ? null : l;
              render();
            })
          );
          container.querySelectorAll('.vs-match-r').forEach((b) =>
            b.addEventListener('click', () => {
              if (state.matchChecked || state.matchSelLeft === null) return;
              const r = Number(b.getAttribute('data-r'));
              Object.keys(state.matchPairs).forEach((k) => {
                if (state.matchPairs[k] === r) delete state.matchPairs[k];
              });
              state.matchPairs[state.matchSelLeft] = r;
              state.matchSelLeft = null;
              render();
            })
          );
          const chkBtn = container.querySelector('#vs-match-check');
          if (chkBtn) {
            chkBtn.addEventListener('click', () => {
              let ok = true;
              state.matchLeft.forEach((lItem, lIdx) => {
                const rIdx = state.matchPairs[lIdx];
                if (rIdx === undefined || state.matchRight[rIdx].origIdx !== lItem.origIdx) ok = false;
              });
              state.matchChecked = true;
              state.matchAllOk = ok;
              if (state.phase === 'final_play') {
                state.finalTotalAnswered += 1;
                if (ok) state.finalScore += 1;
              }
              if (ok) {
                state.streak += 1;
                const earned = 20;
                state.points += earned;
                if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
              } else {
                state.streak = 0;
                if (window.TSAFX) window.TSAFX.playWrongSound();
              }
              render();
            });
          }
          const nxtBtn = container.querySelector('#vs-match-next');
          if (nxtBtn) {
            nxtBtn.addEventListener('click', () => {
              if (state.phase === 'check_match') {
                initCheckTap();
                render();
              } else {
                if (state.finalSequenceMode && state.finalModeIdx < 4) {
                  startFinalMode(state.finalModesOrder[state.finalModeIdx + 1], true);
                } else {
                  state.phase = 'final_done';
                  render();
                }
              }
            });
          }
        } else if (state.phase === 'check_tap') {
          const inp = container.querySelector('#chk-type-meaning-input');
          if (inp && !state.checkAnswered) inp.focus();
          const form = container.querySelector('#chk-type-meaning-form');
          if (form) {
            form.addEventListener('submit', (e) => {
              e.preventDefault();
              if (state.checkAnswered) return;
              const val = inp ? inp.value : '';
              state.checkChosen = val;
              state.inputCorrect = isMeaningAccepted(val, batch[state.checkIdx]);
              state.checkAnswered = true;
              if (state.inputCorrect) {
                state.checkScore += 1;
                state.streak += 1;
                const earned = 10 + (state.streak >= 2 ? 5 : 0);
                state.points += earned;
                if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
              } else {
                state.streak = 0;
                if (window.TSAFX) window.TSAFX.playWrongSound();
              }
              render();
            });
          }
          const nextBtn = container.querySelector('#chk-tap-next');
          if (nextBtn) {
            nextBtn.addEventListener('click', () => {
              if (state.checkIdx < batch.length - 1) {
                state.checkIdx += 1;
                state.checkAnswered = false;
                state.checkChosen = '';
                state.inputCorrect = false;
                render();
              } else {
                state.phase = 'batch_done';
                render();
              }
            });
          }
        } else if (state.phase === 'batch_done') {
          const nextB = container.querySelector('#next-batch-btn');
          if (nextB) {
            nextB.addEventListener('click', () => {
              state.batchIdx += 1;
              state.wordInBatchIdx = 0;
              state.phase = 'learn_5s';
              render();
              startCountdown();
            });
          }
          const goFinal = container.querySelector('#go-final-menu-btn');
          if (goFinal) {
            goFinal.addEventListener('click', () => {
              state.phase = 'final_menu';
              render();
            });
          }
        } else if (state.phase === 'final_menu') {
          container.querySelector('#start-all-5-modes').addEventListener('click', () => {
            startFinalMode('look_choose_meaning', true);
          });
          container.querySelectorAll('.pick-final-mode').forEach((b) =>
            b.addEventListener('click', () => {
              const m = b.getAttribute('data-mode');
              state.finalModeIdx = state.finalModesOrder.indexOf(m);
              startFinalMode(m, false);
            })
          );
        } else if (state.phase === 'final_play') {
          const modeKey = state.finalModesOrder[state.finalModeIdx];
          const item = state.finalPool[state.finalItemIdx];
          const isSeeMeaning = modeKey === 'see_meaning_choose_word' || modeKey === 'see_meaning_tap_word';
          const targetAnswer = isSeeMeaning ? item.word : item.meaning_vi;

          const listenBtn = container.querySelector('#final-listen-btn');
          if (listenBtn) {
            listenBtn.addEventListener('click', () =>
              window.TSAStudentUI.speakText(item.word, item.audio_url)
            );
          }

          const typeWordInp = container.querySelector('#final-type-word-input');
          if (typeWordInp && !state.checkAnswered) typeWordInp.focus();
          const typeWordForm = container.querySelector('#final-type-word-form');
          if (typeWordForm) {
            typeWordForm.addEventListener('submit', (e) => {
              e.preventDefault();
              if (state.checkAnswered) return;
              const val = typeWordInp ? typeWordInp.value : '';
              state.checkChosen = val;
              state.inputCorrect = normalizeText(val) === normalizeText(item.word);
              state.checkAnswered = true;
              state.finalTotalAnswered += 1;
              if (state.inputCorrect) {
                state.finalScore += 1;
                state.streak += 1;
                const earned = 10 + (state.streak >= 2 ? 5 : 0);
                state.points += earned;
                if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
              } else {
                state.streak = 0;
                if (window.TSAFX) window.TSAFX.playWrongSound();
              }
              render();
            });
          }
          container.querySelectorAll('.final-opt-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (state.checkAnswered) return;
              state.checkChosen = b.getAttribute('data-opt');
              state.checkAnswered = true;
              state.finalTotalAnswered += 1;
              if (state.checkChosen === targetAnswer) {
                state.finalScore += 1;
                state.streak += 1;
                const earned = 10 + (state.streak >= 2 ? 5 : 0);
                state.points += earned;
                if (window.TSAFX) { window.TSAFX.playCorrectSound(); window.TSAFX.showFloatingPoints(earned, state.streak); }
              } else {
                state.streak = 0;
                if (window.TSAFX) window.TSAFX.playWrongSound();
              }
              render();
            })
          );

          const nextBtn = container.querySelector('#final-next-btn');
          if (nextBtn) {
            nextBtn.addEventListener('click', () => {
              if (state.finalItemIdx < state.finalPool.length - 1) {
                state.finalItemIdx += 1;
                state.checkAnswered = false;
                state.checkChosen = null;
                const nextItem = state.finalPool[state.finalItemIdx];
                if (modeKey === 'look_choose_meaning' || modeKey === 'listen_choose_meaning') {
                  state.checkOptions = buildDistractors(nextItem, allVocab, 'meaning_vi', 3);
                } else if (modeKey === 'see_meaning_choose_word') {
                  state.checkOptions = buildDistractors(nextItem, allVocab, 'word', 3);
                } else if (modeKey === 'see_meaning_tap_word') {
                  state.checkOptions = shuffleArray(
                    buildDistractors(nextItem, allVocab, 'word', Math.min(5, Math.max(3, allVocab.length - 1)))
                  );
                }
                render();
                if (modeKey === 'listen_choose_meaning') {
                  window.TSAStudentUI.speakText(nextItem.word, nextItem.audio_url);
                }
              } else if (state.finalSequenceMode && state.finalModeIdx < 4) {
                startFinalMode(state.finalModesOrder[state.finalModeIdx + 1], true);
              } else {
                state.phase = 'final_done';
                render();
              }
            });
          }
        } else if (state.phase === 'final_done') {
          container.querySelector('#final-again-btn').addEventListener('click', () => {
            state.phase = 'final_menu';
            render();
          });
          container.querySelector('#study-restart-btn').addEventListener('click', () => {
            state.batchIdx = 0;
            state.wordInBatchIdx = 0;
            state.phase = 'learn_5s';
            render();
            startCountdown();
          });
        }
      }

      render();
      startCountdown();
    }
  };
})();
