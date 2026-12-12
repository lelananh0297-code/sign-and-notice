/**
 * TRAFFIC SIGN ACADEMY - Interactive Exercises Engine
 * Supports 5 exercise types:
 * 1. multiple_choice
 * 2. fill_blank (click or drag-and-drop word bank)
 * 3. matching (English word/sign <-> Vietnamese meaning)
 * 4. image_quiz
 * 5. true_false
 */
(function () {
  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const TYPE_LABELS = {
    multiple_choice: 'Multiple Choice (Trắc nghiệm)',
    fill_blank: 'Fill in the Blank (Điền từ)',
    matching: 'Matching (Nối cặp)',
    image_quiz: 'Image Quiz (Nhận diện biển báo)',
    true_false: 'True or False (Đúng / Sai)'
  };

  window.TSAExercises = {
    TYPE_LABELS,

    renderPlayer(container, exercise, items, onExit) {
      if (!items || items.length === 0) {
        container.innerHTML = `
          <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p class="text-slate-600 mb-4">Bài tập này chưa có câu hỏi nào.</p>
            <button id="ex-back-btn" class="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Quay lại danh sách</button>
          </div>`;
        container.querySelector('#ex-back-btn').addEventListener('click', onExit);
        return;
      }

      let state = {
        questions: shuffleArray(items),
        currentIdx: 0,
        score: 0,
        points: 0,
        streak: 0,
        answered: false,
        isCorrect: false,
        selectedOption: null,
        // Matching state
        matchLeftOrder: [],
        matchRightOrder: [],
        selectedLeftIdx: null,
        matchedPairs: {}, // leftIdx -> rightIdx
        finished: false
      };

      function initQuestionState() {
        const q = state.questions[state.currentIdx];
        state.answered = false;
        state.isCorrect = false;
        state.selectedOption = null;
        state.selectedLeftIdx = null;
        state.matchedPairs = {};

        if (exercise.exercise_type === 'matching') {
          const pairs = (q.options_json && q.options_json.pairs) || [];
          state.matchLeftOrder = pairs.map((p, i) => ({ ...p, origIdx: i }));
          state.matchRightOrder = shuffleArray(pairs.map((p, i) => ({ ...p, origIdx: i })));
        }
      }

      initQuestionState();

      function render() {
        if (state.finished) {
          const total = state.questions.length;
          const pct = Math.round((state.score / total) * 100);
          const evalInfo = window.TSAFX
            ? window.TSAFX.getResultEvaluation(pct)
            : { title: 'Hoàn thành!', message: '', badgeClass: 'bg-blue-600 text-white', illustration: '' };

          container.innerHTML = `
            <div class="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-10 text-center max-w-2xl mx-auto">
              <div class="mb-4">${evalInfo.illustration}</div>
              <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold ${evalInfo.badgeClass} mb-4">${evalInfo.title}</div>
              <h3 class="text-2xl font-extrabold text-slate-900 mb-2">Hoàn thành: ${escapeHtml(exercise.title)}</h3>
              <p class="text-slate-600 mb-4">${evalInfo.message}</p>
              <div class="grid grid-cols-3 gap-3 max-w-md mx-auto mb-6">
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Số câu đúng</div>
                  <div class="text-xl font-extrabold text-blue-600">${state.score}/${total}</div>
                </div>
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Tỷ lệ đúng</div>
                  <div class="text-xl font-extrabold text-emerald-600">${pct}%</div>
                </div>
                <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <div class="text-[11px] font-bold uppercase text-slate-400">Điểm thưởng</div>
                  <div class="text-xl font-extrabold text-amber-600">+${state.points}</div>
                </div>
              </div>
              <div class="w-full bg-slate-100 rounded-full h-3 mb-8 overflow-hidden">
                <div class="h-3 rounded-full transition-all duration-500 ${pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-blue-500' : 'bg-amber-500'}" style="width:${pct}%"></div>
              </div>
              <div class="flex flex-wrap justify-center gap-3">
                <button id="ex-retry-btn" class="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-sm transition">Làm lại bài tập</button>
                <button id="ex-exit-btn" class="px-6 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition">Chọn bài tập khác</button>
              </div>
            </div>`;
          if (window.TSAFX) {
            window.TSAFX.playCelebrationSound();
            window.TSAFX.launchFireworks(pct);
          }
          container.querySelector('#ex-retry-btn').addEventListener('click', () => {
            state.questions = shuffleArray(items);
            state.currentIdx = 0;
            state.score = 0;
            state.points = 0;
            state.streak = 0;
            state.finished = false;
            initQuestionState();
            render();
          });
          container.querySelector('#ex-exit-btn').addEventListener('click', onExit);
          return;
        }

        const q = state.questions[state.currentIdx];
        const total = state.questions.length;
        const progressPct = Math.round(((state.currentIdx + (state.answered ? 1 : 0)) / total) * 100);
        const type = exercise.exercise_type;

        let bodyHtml = '';

        // Optional image (for multiple_choice, fill_blank, true_false, and prominently for image_quiz)
        const imgHtml = q.image_url
          ? `<div class="mb-5 flex justify-center">
              <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 inline-flex items-center justify-center">
                <img src="${escapeHtml(q.image_url)}" alt="Traffic sign" class="${type === 'image_quiz' ? 'h-40 w-40' : 'h-28 w-28'} object-contain max-w-full" />
              </div>
            </div>`
          : '';

        if (type === 'multiple_choice' || type === 'image_quiz') {
          const opts = (q.options_json && q.options_json.options) || [];
          const shuffledOpts = state.answered ? opts : shuffleArray(opts);
          // Store rendered options on q temporarily if not answered so order stays stable during feedback
          if (!q._renderedOpts) q._renderedOpts = shuffledOpts;
          const displayOpts = q._renderedOpts;

          bodyHtml = `
            ${imgHtml}
            <p class="text-lg font-semibold text-slate-900 mb-5">${escapeHtml(q.question_text)}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" id="mc-options">
              ${displayOpts
                .map((opt) => {
                  let cls = 'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
                  if (state.answered) {
                    if (opt === q.correct_answer) {
                      cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
                    } else if (opt === state.selectedOption && opt !== q.correct_answer) {
                      cls = 'border-red-500 bg-red-50 text-red-900';
                    } else {
                      cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                  }
                  return `<button type="button" data-opt="${escapeHtml(opt)}" ${state.answered ? 'disabled' : ''} class="mc-opt-btn text-left px-4 py-3.5 rounded-xl border-2 font-medium transition ${cls}">${escapeHtml(opt)}</button>`;
                })
                .join('')}
            </div>`;
        } else if (type === 'true_false') {
          const opts = ['True', 'False'];
          bodyHtml = `
            ${imgHtml}
            <p class="text-lg font-semibold text-slate-900 mb-5">${escapeHtml(q.question_text)}</p>
            <div class="grid grid-cols-2 gap-4 max-w-md mx-auto">
              ${opts
                .map((opt) => {
                  let cls = 'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50 text-slate-800';
                  if (state.answered) {
                    if (opt === q.correct_answer) {
                      cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-200';
                    } else if (opt === state.selectedOption && opt !== q.correct_answer) {
                      cls = 'border-red-500 bg-red-50 text-red-900';
                    } else {
                      cls = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                  }
                  const label = opt === 'True' ? 'True (Đúng)' : 'False (Sai)';
                  return `<button type="button" data-opt="${opt}" ${state.answered ? 'disabled' : ''} class="mc-opt-btn py-4 px-5 rounded-xl border-2 font-bold text-center transition ${cls}">${label}</button>`;
                })
                .join('')}
            </div>`;
        } else if (type === 'fill_blank') {
          const bank = (q.options_json && q.options_json.word_bank) || [];
          const chosen = state.selectedOption || '________';
          const sentenceHtml = escapeHtml(q.question_text).replace(
            /____+/g,
            `<span id="fb-dropzone" class="inline-flex items-center justify-center min-w-[110px] px-3 py-1 mx-1 rounded-lg border-2 border-dashed ${
              state.answered
                ? state.isCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold'
                  : 'border-red-500 bg-red-50 text-red-800 font-bold'
                : state.selectedOption
                ? 'border-blue-500 bg-blue-50 text-blue-800 font-bold'
                : 'border-slate-300 bg-slate-50 text-slate-400'
            }">${escapeHtml(chosen)}</span>`
          );

          bodyHtml = `
            ${imgHtml}
            <p class="text-lg font-medium text-slate-900 leading-relaxed mb-6">${sentenceHtml}</p>
            <div class="mb-4">
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Word Bank (Nhấn hoặc kéo từ vào chỗ trống):</p>
              <div class="flex flex-wrap gap-2.5">
                ${bank
                  .map((w) => {
                    const isSel = state.selectedOption === w;
                    return `<button type="button" draggable="${!state.answered}" data-word="${escapeHtml(w)}" ${state.answered ? 'disabled' : ''} class="fb-word-btn px-4 py-2 rounded-xl border-2 font-semibold text-sm transition ${
                      isSel ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white hover:border-blue-400 text-slate-800'
                    }">${escapeHtml(w)}</button>`;
                  })
                  .join('')}
              </div>
            </div>
            ${
              !state.answered
                ? `<button type="button" id="fb-check-btn" ${!state.selectedOption ? 'disabled' : ''} class="mt-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-40 transition">Kiểm tra đáp án</button>`
                : ''
            }`;
        } else if (type === 'matching') {
          const leftList = state.matchLeftOrder;
          const rightList = state.matchRightOrder;
          const pairColors = ['bg-blue-100 border-blue-400 text-blue-900', 'bg-emerald-100 border-emerald-400 text-emerald-900', 'bg-purple-100 border-purple-400 text-purple-900', 'bg-amber-100 border-amber-400 text-amber-900', 'bg-rose-100 border-rose-400 text-rose-900'];

          // Map rightIdx -> leftIdx
          const rightToLeft = {};
          Object.entries(state.matchedPairs).forEach(([lIdx, rIdx]) => {
            rightToLeft[rIdx] = Number(lIdx);
          });

          bodyHtml = `
            <p class="text-lg font-semibold text-slate-900 mb-2">${escapeHtml(q.question_text)}</p>
            <p class="text-sm text-slate-500 mb-5">Nhấn một từ ở cột trái, sau đó nhấn nghĩa tương ứng ở cột phải để nối cặp.</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              <div class="space-y-2.5">
                <div class="text-xs font-bold uppercase text-slate-400">English</div>
                ${leftList
                  .map((item, lIdx) => {
                    const isSelected = state.selectedLeftIdx === lIdx;
                    const matchedR = state.matchedPairs[lIdx];
                    let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
                    if (isSelected) cls = 'border-blue-600 bg-blue-50 ring-2 ring-blue-200 text-blue-900';
                    else if (matchedR !== undefined) {
                      if (state.answered) {
                        const isPairOk = leftList[lIdx].origIdx === rightList[matchedR].origIdx;
                        cls = isPairOk ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-red-500 bg-red-50 text-red-900';
                      } else {
                        cls = pairColors[lIdx % pairColors.length];
                      }
                    }
                    return `<button type="button" data-lidx="${lIdx}" ${state.answered ? 'disabled' : ''} class="match-left-btn w-full text-left px-4 py-3 rounded-xl border-2 font-semibold transition flex items-center justify-between ${cls}">
                      <span>${escapeHtml(item.left)}</span>
                      ${matchedR !== undefined ? `<span class="text-xs px-2 py-0.5 rounded-full bg-white/80 border border-current">#${lIdx + 1}</span>` : ''}
                    </button>`;
                  })
                  .join('')}
              </div>
              <div class="space-y-2.5">
                <div class="text-xs font-bold uppercase text-slate-400">Vietnamese</div>
                ${rightList
                  .map((item, rIdx) => {
                    const matchedL = rightToLeft[rIdx];
                    let cls = 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400';
                    if (matchedL !== undefined) {
                      if (state.answered) {
                        const isPairOk = leftList[matchedL].origIdx === rightList[rIdx].origIdx;
                        cls = isPairOk ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-red-500 bg-red-50 text-red-900';
                      } else {
                        cls = pairColors[matchedL % pairColors.length];
                      }
                    }
                    return `<button type="button" data-ridx="${rIdx}" ${state.answered ? 'disabled' : ''} class="match-right-btn w-full text-left px-4 py-3 rounded-xl border-2 font-medium transition flex items-center justify-between ${cls}">
                      <span>${escapeHtml(item.right)}</span>
                      ${matchedL !== undefined ? `<span class="text-xs px-2 py-0.5 rounded-full bg-white/80 border border-current">#${matchedL + 1}</span>` : ''}
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
            ${
              !state.answered
                ? `<button type="button" id="match-check-btn" ${Object.keys(state.matchedPairs).length < leftList.length ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-40 transition">Kiểm tra kết quả nối cặp</button>`
                : ''
            }`;
        }

        const feedbackHtml = state.answered
          ? `<div class="mt-6 p-4 rounded-xl border ${
              state.isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
            }">
              <div class="font-bold mb-1">${state.isCorrect ? 'Chính xác!' : 'Chưa chính xác!'}</div>
              ${
                !state.isCorrect && type !== 'matching'
                  ? `<div class="text-sm mb-1">Đáp án đúng: <span class="font-bold">${escapeHtml(q.correct_answer)}</span></div>`
                  : ''
              }
              ${q.explanation ? `<div class="text-sm opacity-90">${escapeHtml(q.explanation)}</div>` : ''}
              <div class="mt-4">
                <button type="button" id="ex-next-btn" class="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition">
                  ${state.currentIdx < total - 1 ? 'Câu tiếp theo →' : 'Xem kết quả'}
                </button>
              </div>
            </div>`
          : '';

        container.innerHTML = `
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-3xl mx-auto">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span class="inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 mb-1">${TYPE_LABELS[type] || type}</span>
                <h3 class="text-xl font-bold text-slate-900">${escapeHtml(exercise.title)}</h3>
              </div>
              <div class="flex items-center gap-3"><span class="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold">Điểm: ${state.points}</span><button type="button" id="ex-quit-btn" class="text-sm font-semibold text-slate-500 hover:text-slate-800">✕ Thoát</button></div>
            </div>
            <div class="flex items-center gap-3 mb-6">
              <div class="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div class="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style="width:${progressPct}%"></div>
              </div>
              <span class="text-xs font-bold text-slate-600 whitespace-nowrap">Câu ${state.currentIdx + 1} / ${total}</span>
            </div>
            ${bodyHtml}
            ${feedbackHtml}
          </div>`;

        // Attach event listeners
        container.querySelector('#ex-quit-btn').addEventListener('click', onExit);

        if (type === 'multiple_choice' || type === 'image_quiz' || type === 'true_false') {
          container.querySelectorAll('.mc-opt-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (state.answered) return;
              const chosen = btn.getAttribute('data-opt');
              state.selectedOption = chosen;
              state.answered = true;
              state.isCorrect = chosen === q.correct_answer;
              if (state.isCorrect) {
                state.score += 1;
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
          });
        } else if (type === 'fill_blank') {
          container.querySelectorAll('.fb-word-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (state.answered) return;
              state.selectedOption = btn.getAttribute('data-word');
              render();
            });
            btn.addEventListener('dragstart', (e) => {
              e.dataTransfer.setData('text/plain', btn.getAttribute('data-word'));
            });
          });
          const dz = container.querySelector('#fb-dropzone');
          if (dz) {
            dz.addEventListener('dragover', (e) => e.preventDefault());
            dz.addEventListener('drop', (e) => {
              e.preventDefault();
              if (state.answered) return;
              const word = e.dataTransfer.getData('text/plain');
              if (word) {
                state.selectedOption = word;
                render();
              }
            });
          }
          const chk = container.querySelector('#fb-check-btn');
          if (chk) {
            chk.addEventListener('click', () => {
              if (!state.selectedOption || state.answered) return;
              state.answered = true;
              state.isCorrect =
                state.selectedOption.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
              if (state.isCorrect) {
                state.score += 1;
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
        } else if (type === 'matching') {
          container.querySelectorAll('.match-left-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (state.answered) return;
              const lIdx = Number(btn.getAttribute('data-lidx'));
              state.selectedLeftIdx = state.selectedLeftIdx === lIdx ? null : lIdx;
              render();
            });
          });
          container.querySelectorAll('.match-right-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (state.answered || state.selectedLeftIdx === null) return;
              const rIdx = Number(btn.getAttribute('data-ridx'));
              // Remove any previous left mapped to this rIdx
              Object.keys(state.matchedPairs).forEach((k) => {
                if (state.matchedPairs[k] === rIdx) delete state.matchedPairs[k];
              });
              state.matchedPairs[state.selectedLeftIdx] = rIdx;
              state.selectedLeftIdx = null;
              render();
            });
          });
          const chk = container.querySelector('#match-check-btn');
          if (chk) {
            chk.addEventListener('click', () => {
              if (state.answered) return;
              let allOk = true;
              state.matchLeftOrder.forEach((lItem, lIdx) => {
                const rIdx = state.matchedPairs[lIdx];
                if (rIdx === undefined || state.matchRightOrder[rIdx].origIdx !== lItem.origIdx) {
                  allOk = false;
                }
              });
              state.answered = true;
              state.isCorrect = allOk;
              if (allOk) {
                state.score += 1;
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
        }

        const nextBtn = container.querySelector('#ex-next-btn');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            delete q._renderedOpts;
            if (state.currentIdx < total - 1) {
              state.currentIdx += 1;
              initQuestionState();
            } else {
              state.finished = true;
            }
            render();
          });
        }
      }

      render();
    }
  };
})();
