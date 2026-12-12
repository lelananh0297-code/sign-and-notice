/**
 * TRAFFIC SIGN ACADEMY - Student Area UI
 * Public, no login required, responsive, realtime-ready.
 */
(function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function speakText(text, audioUrl) {
    if (audioUrl) {
      try {
        const audio = new Audio(audioUrl);
        audio.play().catch(() => {});
        return;
      } catch (_) {}
    }
    if ('speechSynthesis' in window && text) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    }
  }

  const THEME_BADGE = {
    amber: 'bg-amber-100 text-amber-800 border-amber-200',
    red: 'bg-red-100 text-red-800 border-red-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    slate: 'bg-slate-100 text-slate-800 border-slate-200',
    teal: 'bg-teal-100 text-teal-800 border-teal-200'
  };

  window.TSAStudentUI = {
    speakText,

    renderHome(container, data, onNavigate) {
      const topics = data.topics || [];
      const signs = data.traffic_signs || [];
      const vocab = data.vocabulary || [];
      const exercises = data.exercises || [];

      container.innerHTML = `
        <section class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-emerald-600 text-white p-8 sm:p-12 shadow-lg mb-10">
          <div class="relative z-10 max-w-3xl">
            <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-bold uppercase tracking-wider mb-4">
              Nền tảng học tập trực tuyến dành cho học sinh THCS
            </span>
            <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
              Sign and Notice Academy
            </h1>
            <p class="text-blue-50 text-base sm:text-lg mb-7 leading-relaxed">
              Học biển báo giao thông và thông báo (Signs & Notices) trực quan, ghi nhớ từ vựng tiếng Anh theo lộ trình 5 từ và luyện tập qua 5 dạng bài tập tương tác.
            </p>
            <div class="flex flex-wrap gap-3">
              <button type="button" data-nav="signs" class="home-nav-btn px-6 py-3 rounded-xl bg-white text-blue-700 font-bold shadow hover:bg-blue-50 transition">
                Học Biển Báo Ngay
              </button>
              <button type="button" data-nav="vocab" class="home-nav-btn px-6 py-3 rounded-xl bg-emerald-500 text-white font-bold shadow hover:bg-emerald-400 transition">
                Học Từ Vựng & Flashcards
              </button>
              <button type="button" data-nav="practice" class="home-nav-btn px-6 py-3 rounded-xl bg-blue-800/70 text-white font-bold border border-white/25 hover:bg-blue-800 transition">
                Làm Bài Tập
              </button>
            </div>
          </div>
        </section>

        <section class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="text-xs font-bold uppercase text-slate-400 mb-1">Chủ đề bài học</div>
            <div class="text-3xl font-extrabold text-blue-600">${topics.length}</div>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="text-xs font-bold uppercase text-slate-400 mb-1">Biển báo giao thông</div>
            <div class="text-3xl font-extrabold text-emerald-600">${signs.length}</div>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="text-xs font-bold uppercase text-slate-400 mb-1">Từ vựng tiếng Anh</div>
            <div class="text-3xl font-extrabold text-indigo-600">${vocab.length}</div>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="text-xs font-bold uppercase text-slate-400 mb-1">Bộ bài tập tương tác</div>
            <div class="text-3xl font-extrabold text-amber-600">${exercises.length}</div>
          </div>
        </section>

        <section>
          <div class="flex items-center justify-between mb-5">
            <h2 class="text-2xl font-bold text-slate-900">Chủ đề học tập</h2>
            <button type="button" data-nav="signs" class="home-nav-btn text-sm font-semibold text-blue-600 hover:underline">Xem tất cả →</button>
          </div>
          ${
            topics.length === 0
              ? `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">Chưa có chủ đề nào được xuất bản.</div>`
              : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  ${topics
                    .map((t) => {
                      const signCount = signs.filter((s) => s.topic_id === t.id).length;
                      const vocabCount = vocab.filter((v) => v.topic_id === t.id).length;
                      const badgeCls = THEME_BADGE[t.color_theme] || THEME_BADGE.blue;
                      return `
                        <div data-topic="${escapeHtml(t.id)}" class="topic-card cursor-pointer group bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition flex flex-col justify-between">
                          <div>
                            <div class="flex items-start justify-between gap-3 mb-4">
                              <div class="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 shrink-0">
                                ${
                                  t.image_url
                                    ? `<img src="${escapeHtml(t.image_url)}" alt="${escapeHtml(t.title)}" class="max-h-full max-w-full object-contain" />`
                                    : `<span class="text-2xl font-bold text-blue-600">${escapeHtml(t.title.charAt(0))}</span>`
                                }
                              </div>
                              <span class="px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeCls}">${signCount} biển báo · ${vocabCount} từ</span>
                            </div>
                            <h3 class="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition mb-2">${escapeHtml(t.title)}</h3>
                            <p class="text-sm text-slate-600 line-clamp-2">${escapeHtml(t.description)}</p>
                          </div>
                          <div class="mt-4 pt-3 border-t border-slate-100 text-sm font-semibold text-blue-600 flex items-center justify-between">
                            <span>Khám phá chủ đề</span>
                            <span>→</span>
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </section>`;

      container.querySelectorAll('.home-nav-btn').forEach((btn) => {
        btn.addEventListener('click', () => onNavigate(btn.getAttribute('data-nav')));
      });
      container.querySelectorAll('.topic-card').forEach((card) => {
        card.addEventListener('click', () => onNavigate('signs', card.getAttribute('data-topic')));
      });
    },

    renderSigns(container, data, initialTopicId = 'all') {
      let selectedTopic = initialTopicId || 'all';
      let searchQuery = '';

      function render() {
        const topics = data.topics || [];
        const signs = (data.traffic_signs || []).filter((s) => {
          const matchTopic = selectedTopic === 'all' || s.topic_id === selectedTopic;
          const q = searchQuery.trim().toLowerCase();
          const matchSearch =
            !q ||
            s.name_en.toLowerCase().includes(q) ||
            s.name_vi.toLowerCase().includes(q) ||
            (s.sign_code && s.sign_code.toLowerCase().includes(q));
          return matchTopic && matchSearch;
        });

        const activeTopicObj = topics.find((t) => t.id === selectedTopic);

        container.innerHTML = `
          <div class="mb-6">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Học Biển Báo Giao Thông</h2>
            <p class="text-slate-600">Chọn chủ đề để xem hình ảnh, tên tiếng Anh, ý nghĩa và quy tắc an toàn.</p>
          </div>

          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div class="flex flex-wrap gap-2">
              <button type="button" data-tid="all" class="sign-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                selectedTopic === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }">Tất cả (${data.traffic_signs.length})</button>
              ${topics
                .map(
                  (t) => `<button type="button" data-tid="${escapeHtml(t.id)}" class="sign-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                    selectedTopic === t.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }">${escapeHtml(t.title)}</button>`
                )
                .join('')}
            </div>
            <input id="sign-search-input" type="search" value="${escapeHtml(searchQuery)}" placeholder="Tìm biển báo (VD: Stop, Pedestrian)..." class="w-full md:w-72 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          ${
            activeTopicObj
              ? `<div class="bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-6 flex items-center gap-4">
                  ${
                    activeTopicObj.image_url
                      ? `<img src="${escapeHtml(activeTopicObj.image_url)}" alt="" class="w-14 h-14 object-contain rounded-xl bg-white p-1.5 border border-blue-100 shrink-0" />`
                      : ''
                  }
                  <div>
                    <h3 class="font-bold text-blue-950 text-lg">${escapeHtml(activeTopicObj.title)}</h3>
                    <p class="text-sm text-blue-800">${escapeHtml(activeTopicObj.description)}</p>
                  </div>
                </div>`
              : ''
          }

          ${
            signs.length === 0
              ? `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">Không tìm thấy biển báo nào phù hợp.</div>`
              : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  ${signs
                    .map((s) => {
                      const topicObj = topics.find((t) => t.id === s.topic_id);
                      return `
                        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col">
                          <div class="flex items-center justify-between mb-3">
                            <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">${escapeHtml(topicObj ? topicObj.title : 'Traffic Sign')}</span>
                            ${s.sign_code ? `<span class="text-xs font-mono font-bold text-slate-400">${escapeHtml(s.sign_code)}</span>` : ''}
                          </div>
                          <div class="h-36 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center p-3 mb-4">
                            ${
                              s.image_url
                                ? `<img src="${escapeHtml(s.image_url)}" alt="${escapeHtml(s.name_en)}" class="max-h-full max-w-full object-contain" />`
                                : `<span class="text-slate-400 text-sm">Chưa có hình ảnh</span>`
                            }
                          </div>
                          <div class="flex items-start justify-between gap-2 mb-1">
                            <h3 class="text-lg font-bold text-slate-900">${escapeHtml(s.name_en)}</h3>
                            <button type="button" data-speak="${escapeHtml(s.name_en)}" class="speak-btn shrink-0 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition" title="Nghe phát âm">Nghe</button>
                          </div>
                          <p class="text-sm font-semibold text-emerald-700 mb-2">${escapeHtml(s.name_vi)}</p>
                          <p class="text-sm text-slate-600 mb-3 flex-1">${escapeHtml(s.description)}</p>
                          ${
                            s.safety_rule
                              ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                                  <span class="font-bold">Quy tắc:</span> ${escapeHtml(s.safety_rule)}
                                </div>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
          }`;

        container.querySelectorAll('.sign-topic-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedTopic = btn.getAttribute('data-tid');
            render();
          });
        });
        const inp = container.querySelector('#sign-search-input');
        inp.addEventListener('input', (e) => {
          searchQuery = e.target.value;
          render();
          const newInp = container.querySelector('#sign-search-input');
          newInp.focus();
          newInp.setSelectionRange(searchQuery.length, searchQuery.length);
        });
        container.querySelectorAll('.speak-btn').forEach((btn) => {
          btn.addEventListener('click', () => speakText(btn.getAttribute('data-speak')));
        });
      }

      render();
    },

    renderVocabulary(container, data) {
      let selectedTopic = 'all';
      let searchQuery = '';
      let mode = 'list'; // 'list' | 'flashcard'
      let cardIndex = 0;
      let isFlipped = false;

      function getFiltered() {
        return (data.vocabulary || []).filter((v) => {
          const matchTopic = selectedTopic === 'all' || v.topic_id === selectedTopic;
          const q = searchQuery.trim().toLowerCase();
          const matchSearch =
            !q || v.word.toLowerCase().includes(q) || v.meaning_vi.toLowerCase().includes(q);
          return matchTopic && matchSearch;
        });
      }

      function render() {
        const topics = data.topics || [];
        const list = getFiltered();
        if (cardIndex >= list.length) cardIndex = 0;

        let contentHtml = '';
        if (list.length === 0) {
          contentHtml = `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">Chưa có từ vựng nào phù hợp.</div>`;
        } else if (mode === 'list') {
          contentHtml = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${list
                .map((v) => {
                  const topicObj = topics.find((t) => t.id === v.topic_id);
                  return `
                    <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex gap-4 items-start">
                      <div class="w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 shrink-0">
                        ${
                          v.image_url
                            ? `<img src="${escapeHtml(v.image_url)}" alt="${escapeHtml(v.word)}" class="max-h-full max-w-full object-contain" />`
                            : `<span class="text-xl font-bold text-blue-600">${escapeHtml(v.word.charAt(0).toUpperCase())}</span>`
                        }
                      </div>
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2 mb-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(v.word)}</h3>
                            ${v.word_type ? `<span class="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">${escapeHtml(v.word_type)}</span>` : ''}
                          </div>
                          <button type="button" data-word="${escapeHtml(v.word)}" data-audio="${escapeHtml(v.audio_url || '')}" class="vocab-speak-btn px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 shrink-0">Phát âm</button>
                        </div>
                        ${v.ipa ? `<div class="text-sm font-mono text-slate-500 mb-1">${escapeHtml(v.ipa)}</div>` : ''}
                        <div class="text-base font-bold text-emerald-700 mb-2">${escapeHtml(v.meaning_vi)}</div>
                        ${v.example_sentence ? `<p class="text-sm text-slate-600 italic">"${escapeHtml(v.example_sentence)}"</p>` : ''}
                        <div class="mt-2 text-xs text-slate-400">${escapeHtml(topicObj ? topicObj.title : '')}</div>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`;
        } else if (mode === 'study') {
          contentHtml = `<div id="vocab-study-host"></div>`;
        } else {
          // Flashcard mode
          const card = list[cardIndex];
          contentHtml = `
            <div class="max-w-xl mx-auto">
              <div class="flex items-center justify-between text-sm font-semibold text-slate-600 mb-3">
                <span>Thẻ ${cardIndex + 1} / ${list.length}</span>
                <span>Nhấn vào thẻ để lật</span>
              </div>
              <div id="flashcard-box" class="cursor-pointer select-none bg-white rounded-3xl border-2 ${
                isFlipped ? 'border-emerald-400 bg-emerald-50/40' : 'border-blue-300'
              } shadow-md p-8 min-h-[300px] flex flex-col items-center justify-center text-center transition-all duration-300">
                ${
                  !isFlipped
                    ? `
                      ${card.image_url ? `<img src="${escapeHtml(card.image_url)}" alt="" class="h-28 w-28 object-contain mb-4" />` : ''}
                      <div class="text-3xl font-extrabold text-slate-900 mb-2">${escapeHtml(card.word)}</div>
                      ${card.ipa ? `<div class="text-base font-mono text-slate-500 mb-4">${escapeHtml(card.ipa)}</div>` : ''}
                      <button type="button" id="fc-speak-btn" class="px-4 py-1.5 rounded-full bg-blue-100 text-blue-800 text-sm font-bold hover:bg-blue-200">Nghe phát âm</button>
                    `
                    : `
                      <span class="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 mb-3">${escapeHtml(card.word_type || 'vocabulary')}</span>
                      <div class="text-3xl font-extrabold text-emerald-700 mb-3">${escapeHtml(card.meaning_vi)}</div>
                      ${card.example_sentence ? `<p class="text-base text-slate-700 italic max-w-md">"${escapeHtml(card.example_sentence)}"</p>` : ''}
                    `
                }
              </div>
              <div class="flex items-center justify-between gap-3 mt-5">
                <button type="button" id="fc-prev" class="px-5 py-2.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50">← Thẻ trước</button>
                <button type="button" id="fc-flip" class="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Lật thẻ</button>
                <button type="button" id="fc-next" class="px-5 py-2.5 rounded-xl bg-white border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50">Thẻ tiếp →</button>
              </div>
            </div>`;
        }

        container.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">Từ Vựng Tiếng Anh</h2>
              <p class="text-slate-600">Học phát âm IPA, ví dụ thực tế và luyện nhớ với Flashcards.</p>
            </div>
            <div class="inline-flex flex-wrap rounded-xl bg-slate-200/70 p-1 self-start gap-1">
              <button type="button" id="mode-study-btn" class="px-4 py-2 rounded-lg text-sm font-bold transition ${
                mode === 'study' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
              }">Học 5 từ (Lộ trình)</button>
              <button type="button" id="mode-list-btn" class="px-4 py-2 rounded-lg text-sm font-bold transition ${
                mode === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
              }">Danh sách từ</button>
              <button type="button" id="mode-fc-btn" class="px-4 py-2 rounded-lg text-sm font-bold transition ${
                mode === 'flashcard' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
              }">Flashcards</button>
            </div>
          </div>

          ${mode === 'study' ? '' : `<div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div class="flex flex-wrap gap-2">
              <button type="button" data-tid="all" class="vocab-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                selectedTopic === 'all' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }">Tất cả (${data.vocabulary.length})</button>
              ${topics
                .map(
                  (t) => `<button type="button" data-tid="${escapeHtml(t.id)}" class="vocab-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                    selectedTopic === t.id ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }">${escapeHtml(t.title)}</button>`
                )
                .join('')}
            </div>
            <input id="vocab-search-input" type="search" value="${escapeHtml(searchQuery)}" placeholder="Tìm từ tiếng Anh hoặc tiếng Việt..." class="w-full md:w-72 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>`}

          ${contentHtml}`;

        container.querySelector('#mode-study-btn').addEventListener('click', () => {
          mode = 'study';
          render();
        });
        container.querySelector('#mode-list-btn').addEventListener('click', () => {
          if (window.TSAVocabStudy) window.TSAVocabStudy.clearActiveTimer();
          mode = 'list';
          render();
        });
        container.querySelector('#mode-fc-btn').addEventListener('click', () => {
          if (window.TSAVocabStudy) window.TSAVocabStudy.clearActiveTimer();
          mode = 'flashcard';
          isFlipped = false;
          render();
        });
        const studyHost = container.querySelector('#vocab-study-host');
        if (studyHost && window.TSAVocabStudy) {
          window.TSAVocabStudy.render(studyHost, data, selectedTopic, (newTid) => {
            selectedTopic = newTid;
            render();
          });
        }
        container.querySelectorAll('.vocab-topic-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedTopic = btn.getAttribute('data-tid');
            cardIndex = 0;
            isFlipped = false;
            render();
          });
        });
        const inp = container.querySelector('#vocab-search-input');
        if (inp) inp.addEventListener('input', (e) => {
          searchQuery = e.target.value;
          cardIndex = 0;
          render();
          const newInp = container.querySelector('#vocab-search-input');
          newInp.focus();
          newInp.setSelectionRange(searchQuery.length, searchQuery.length);
        });
        container.querySelectorAll('.vocab-speak-btn').forEach((btn) => {
          btn.addEventListener('click', () =>
            speakText(btn.getAttribute('data-word'), btn.getAttribute('data-audio'))
          );
        });

        const fcBox = container.querySelector('#flashcard-box');
        if (fcBox) {
          fcBox.addEventListener('click', (e) => {
            if (e.target.id === 'fc-speak-btn') return;
            isFlipped = !isFlipped;
            render();
          });
          const fcSpeak = container.querySelector('#fc-speak-btn');
          if (fcSpeak) {
            fcSpeak.addEventListener('click', (e) => {
              e.stopPropagation();
              speakText(list[cardIndex].word, list[cardIndex].audio_url);
            });
          }
          container.querySelector('#fc-flip').addEventListener('click', () => {
            isFlipped = !isFlipped;
            render();
          });
          container.querySelector('#fc-prev').addEventListener('click', () => {
            cardIndex = (cardIndex - 1 + list.length) % list.length;
            isFlipped = false;
            render();
          });
          container.querySelector('#fc-next').addEventListener('click', () => {
            cardIndex = (cardIndex + 1) % list.length;
            isFlipped = false;
            render();
          });
        }
      }

      render();
    },

    renderPractice(container, data) {
      let selectedTopic = 'all';
      let activeExerciseId = null;

      function render() {
        if (activeExerciseId) {
          const ex = (data.exercises || []).find((e) => e.id === activeExerciseId);
          if (!ex) {
            activeExerciseId = null;
            render();
            return;
          }
          const items = (data.exercise_items || []).filter((i) => i.exercise_id === ex.id);
          window.TSAExercises.renderPlayer(container, ex, items, () => {
            activeExerciseId = null;
            render();
          });
          return;
        }

        const topics = data.topics || [];
        const exercises = (data.exercises || []).filter(
          (e) => selectedTopic === 'all' || e.topic_id === selectedTopic
        );

        container.innerHTML = `
          <div class="mb-6">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Luyện Tập Tương Tác</h2>
            <p class="text-slate-600">Chọn một bộ bài tập để kiểm tra kiến thức biển báo và từ vựng (tự động chấm điểm).</p>
          </div>

          <div class="flex flex-wrap gap-2 mb-6">
            <button type="button" data-tid="all" class="prac-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
              selectedTopic === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }">Tất cả (${data.exercises.length})</button>
            ${topics
              .map(
                (t) => `<button type="button" data-tid="${escapeHtml(t.id)}" class="prac-topic-btn px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                  selectedTopic === t.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }">${escapeHtml(t.title)}</button>`
              )
              .join('')}
          </div>

          ${
            exercises.length === 0
              ? `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">Chưa có bài tập nào cho chủ đề này.</div>`
              : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  ${exercises
                    .map((ex) => {
                      const topicObj = topics.find((t) => t.id === ex.topic_id);
                      const count = (data.exercise_items || []).filter((i) => i.exercise_id === ex.id).length;
                      const typeLabel = window.TSAExercises.TYPE_LABELS[ex.exercise_type] || ex.exercise_type;
                      return `
                        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                          <div>
                            <div class="flex items-center justify-between gap-2 mb-3">
                              <span class="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">${escapeHtml(typeLabel)}</span>
                              <span class="text-xs font-semibold text-slate-400">${count} câu hỏi</span>
                            </div>
                            <h3 class="text-lg font-bold text-slate-900 mb-2">${escapeHtml(ex.title)}</h3>
                            <p class="text-sm text-slate-600 mb-4">${escapeHtml(ex.description || '')}</p>
                          </div>
                          <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span class="text-xs font-semibold text-slate-500">${escapeHtml(topicObj ? topicObj.title : '')}</span>
                            <button type="button" data-exid="${escapeHtml(ex.id)}" class="start-ex-btn px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition">Làm bài →</button>
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }`;

        container.querySelectorAll('.prac-topic-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedTopic = btn.getAttribute('data-tid');
            render();
          });
        });
        container.querySelectorAll('.start-ex-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeExerciseId = btn.getAttribute('data-exid');
            render();
          });
        });
      }

      render();
    }
  };
})();
