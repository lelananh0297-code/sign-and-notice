/**
 * TRAFFIC SIGN ACADEMY - Teacher Corner CMS
 * Protected by Supabase Auth + profiles.role = 'teacher' + PostgreSQL RLS.
 */
(function () {
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function copyToClipboard(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => fallbackCopy(text, onDone));
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  window.TSATeacherUI = {
    render(container, appState, helpers) {
      const { teacherProfile, data, isPreviewCms } = appState;
      const { showToast, showConfirmModal, reloadAll, openImagePicker } = helpers;
      const isLive = window.TSAService.isLive;

      // 1. NOT LOGGED IN -> SHOW AUTH / CONNECTION SCREEN
      if (!teacherProfile && !isPreviewCms) {
        const cfg = window.TSAService.getConfig();
        container.innerHTML = `
          <div class="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-8">
            <div class="mb-6">
              <span class="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 mb-2">Teacher Corner</span>
              <h2 class="text-2xl font-extrabold text-slate-900">Đăng nhập Giáo viên</h2>
              <p class="text-sm text-slate-600 mt-1">Sử dụng tài khoản đã được cấp quyền <strong>Teacher</strong> trong Supabase Auth.</p>
            </div>

            ${
              !isLive
                ? `<div class="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                    <div class="font-bold mb-1">Chưa kết nối Supabase Online</div>
                    <p class="mb-3">Nhập <strong>Supabase Project URL</strong> và <strong>Anon Public Key</strong> để bật cơ sở dữ liệu thật, xác thực giáo viên và lưu trữ ảnh online.</p>
                    <form id="cfg-connect-form" class="space-y-3">
                      <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Supabase URL</label>
                        <input id="cfg-url" type="url" required placeholder="https://xxxxx.supabase.co" value="${escapeHtml(cfg.url.includes('YOUR_PROJECT_ID') ? '' : cfg.url)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
                      </div>
                      <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Supabase Anon Key</label>
                        <input id="cfg-key" type="text" required placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." value="${escapeHtml(cfg.key.includes('YOUR_SUPABASE_ANON_KEY') ? '' : cfg.key)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
                      </div>
                      <button type="submit" class="w-full py-2.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 transition">Lưu kết nối Supabase</button>
                    </form>
                    <div class="mt-4 pt-3 border-t border-amber-200/80 text-center">
                      <button type="button" id="enter-preview-cms" class="text-xs font-bold text-amber-800 underline hover:text-amber-950">
                        Xem thử giao diện Teacher CMS (Chế độ xem trước, không lưu online)
                      </button>
                    </div>
                  </div>`
                : `<form id="teacher-login-form" class="space-y-4">
                    <div>
                      <label class="block text-sm font-semibold text-slate-700 mb-1">Email giáo viên</label>
                      <input id="login-email" type="email" required placeholder="teacher@school.edu.vn" class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                    </div>
                    <div>
                      <label class="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu</label>
                      <input id="login-pass" type="password" required placeholder="••••••••" class="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                    </div>
                    <div id="login-error" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"></div>
                    <button type="submit" id="login-submit-btn" class="w-full py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition">Đăng nhập vào CMS</button>
                    <div class="text-center pt-2">
                      <button type="button" id="reset-cfg-btn" class="text-xs text-slate-400 hover:text-slate-600 underline">Thay đổi cấu hình Supabase</button>
                    </div>
                  </form>`
            }
          </div>`;

        const cfgForm = container.querySelector('#cfg-connect-form');
        if (cfgForm) {
          cfgForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const u = container.querySelector('#cfg-url').value;
            const k = container.querySelector('#cfg-key').value;
            window.TSAService.saveRuntimeConfig(u, k);
            window.TSAService.init();
            showToast('Đã lưu cấu hình Supabase! Đang tải lại dữ liệu...', 'success');
            reloadAll();
          });
          container.querySelector('#enter-preview-cms').addEventListener('click', () => {
            appState.isPreviewCms = true;
            window.TSATeacherUI.render(container, appState, helpers);
          });
        }

        const loginForm = container.querySelector('#teacher-login-form');
        if (loginForm) {
          loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = container.querySelector('#login-submit-btn');
            const errBox = container.querySelector('#login-error');
            errBox.classList.add('hidden');
            btn.disabled = true;
            btn.textContent = 'Đang xác thực...';
            try {
              const profile = await window.TSAService.signInTeacher(
                container.querySelector('#login-email').value.trim(),
                container.querySelector('#login-pass').value
              );
              appState.teacherProfile = profile;
              showToast(`Xin chào, ${profile.full_name || profile.email}!`, 'success');
              await reloadAll();
            } catch (err) {
              errBox.textContent = err.message || 'Đăng nhập thất bại.';
              errBox.classList.remove('hidden');
            } finally {
              btn.disabled = false;
              btn.textContent = 'Đăng nhập vào CMS';
            }
          });
          const resetBtn = container.querySelector('#reset-cfg-btn');
          if (resetBtn) {
            resetBtn.addEventListener('click', () => {
              window.TSAService.clearRuntimeConfig();
              window.TSAService.init();
              reloadAll();
            });
          }
        }
        return;
      }

      // 2. LOGGED IN (OR PREVIEW CMS) -> RENDER FULL DASHBOARD & TABS
      let activeTab = appState.cmsTab || 'dashboard';
      let editingTopic = null;
      let editingSign = null;
      let editingVocab = null;
      let editingExercise = null;
      let managingExerciseId = appState.managingExerciseId || null;
      let editingItem = null;
      let imageSearch = '';

      function setTab(tab) {
        activeTab = tab;
        appState.cmsTab = tab;
        editingTopic = null;
        editingSign = null;
        editingVocab = null;
        editingExercise = null;
        editingItem = null;
        renderCms();
      }

      function guardOnlineWrite() {
        if (!window.TSAService.isLive) {
          showToast('Chế độ xem trước: Hãy kết nối Supabase để lưu thay đổi lên cơ sở dữ liệu online.', 'warning');
          return false;
        }
        return true;
      }

      function renderCms() {
        const topics = data.topics || [];
        const signs = data.traffic_signs || [];
        const vocab = data.vocabulary || [];
        const exercises = data.exercises || [];
        const items = data.exercise_items || [];
        const images = data.media_assets || [];

        const tabs = [
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'topics', label: `Chủ đề (${topics.length})` },
          { id: 'signs', label: `Biển báo (${signs.length})` },
          { id: 'vocab', label: `Từ vựng (${vocab.length})` },
          { id: 'exercises', label: `Bài tập (${exercises.length})` },
          { id: 'images', label: `Thư viện ảnh (${images.length})` },
          { id: 'import', label: 'Import / Export JSON' }
        ];

        let tabContent = '';

        // ---------------- DASHBOARD ----------------
        if (activeTab === 'dashboard') {
          tabContent = `
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
              <div class="bg-white rounded-2xl border border-slate-200 p-5">
                <div class="text-xs font-bold uppercase text-slate-400">Tổng chủ đề</div>
                <div class="text-3xl font-extrabold text-blue-600 mt-1">${topics.length}</div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-5">
                <div class="text-xs font-bold uppercase text-slate-400">Tổng biển báo</div>
                <div class="text-3xl font-extrabold text-teal-600 mt-1">${signs.length}</div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-5">
                <div class="text-xs font-bold uppercase text-slate-400">Tổng từ vựng</div>
                <div class="text-3xl font-extrabold text-emerald-600 mt-1">${vocab.length}</div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-5">
                <div class="text-xs font-bold uppercase text-slate-400">Tổng bài tập</div>
                <div class="text-3xl font-extrabold text-indigo-600 mt-1">${exercises.length}</div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-5">
                <div class="text-xs font-bold uppercase text-slate-400">Tổng hình ảnh</div>
                <div class="text-3xl font-extrabold text-amber-600 mt-1">${images.length}</div>
              </div>
            </div>
            <div class="bg-white rounded-2xl border border-slate-200 p-6">
              <h3 class="text-lg font-bold text-slate-900 mb-3">Thao tác nhanh cho Giáo viên</h3>
              <div class="flex flex-wrap gap-3">
                <button type="button" data-go="topics" class="quick-go px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700">+ Thêm Chủ đề</button>
                <button type="button" data-go="signs" class="quick-go px-4 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700">+ Thêm Biển báo</button>
                <button type="button" data-go="vocab" class="quick-go px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700">+ Thêm Từ vựng</button>
                <button type="button" data-go="exercises" class="quick-go px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">+ Tạo Bài tập</button>
                <button type="button" data-go="images" class="quick-go px-4 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-bold hover:bg-amber-700">Tải ảnh lên Storage</button>
              </div>
            </div>`;
        }

        // ---------------- TOPICS ----------------
        else if (activeTab === 'topics') {
          const t = editingTopic || { title: '', description: '', image_url: '', color_theme: 'blue', sort_order: topics.length + 1, is_published: true };
          tabContent = `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form id="topic-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
                <h3 class="text-lg font-bold text-slate-900">${editingTopic ? 'Chỉnh sửa Chủ đề' : 'Thêm Chủ đề mới'}</h3>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Tên chủ đề *</label>
                  <input id="tf-title" type="text" required value="${escapeHtml(t.title)}" placeholder="VD: Warning Signs" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Mô tả</label>
                  <textarea id="tf-desc" rows="3" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(t.description)}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Ảnh minh họa (URL hoặc chọn từ Thư viện)</label>
                  <div class="flex gap-2">
                    <input id="tf-img" type="text" value="${escapeHtml(t.image_url)}" placeholder="https://..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                    <button type="button" id="tf-pick-img" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">Chọn ảnh</button>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Màu chủ đạo</label>
                    <select id="tf-color" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                      ${['blue', 'amber', 'red', 'emerald', 'slate', 'teal'].map((c) => `<option value="${c}" ${t.color_theme === c ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Thứ tự</label>
                    <input id="tf-order" type="number" value="${t.sort_order || 0}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                </div>
                <label class="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input id="tf-pub" type="checkbox" ${t.is_published ? 'checked' : ''} class="rounded" />
                  Xuất bản (Hiển thị cho học sinh)
                </label>
                <div class="flex gap-2">
                  <button type="submit" class="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700">${editingTopic ? 'Cập nhật' : 'Tạo chủ đề'}</button>
                  ${editingTopic ? `<button type="button" id="tf-cancel" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold text-sm">Hủy</button>` : ''}
                </div>
              </form>

              <div class="lg:col-span-2 space-y-3">
                ${topics
                  .map(
                    (item) => `
                    <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div class="flex items-center gap-3">
                        <div class="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center p-1 shrink-0">
                          ${item.image_url ? `<img src="${escapeHtml(item.image_url)}" class="max-h-full max-w-full object-contain" />` : `<span class="font-bold text-blue-600">${escapeHtml(item.title.charAt(0))}</span>`}
                        </div>
                        <div>
                          <div class="flex items-center gap-2">
                            <span class="font-bold text-slate-900">${escapeHtml(item.title)}</span>
                            <span class="text-xs px-2 py-0.5 rounded-full font-semibold ${item.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}">
                              ${item.is_published ? 'Đã xuất bản' : 'Đang ẩn'}
                            </span>
                          </div>
                          <p class="text-xs text-slate-500 line-clamp-1">${escapeHtml(item.description)}</p>
                        </div>
                      </div>
                      <div class="flex flex-wrap gap-2 shrink-0">
                        <button type="button" data-id="${item.id}" class="t-toggle-btn px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">${item.is_published ? 'Ẩn' : 'Xuất bản'}</button>
                        <button type="button" data-id="${item.id}" class="t-edit-btn px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100">Sửa</button>
                        <button type="button" data-id="${item.id}" class="t-del-btn px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100">Xóa</button>
                      </div>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`;
        }

        // ---------------- SIGNS ----------------
        else if (activeTab === 'signs') {
          const s = editingSign || { topic_id: topics[0]?.id || '', name_en: '', name_vi: '', sign_code: '', description: '', safety_rule: '', image_url: '', is_published: true };
          tabContent = `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form id="sign-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit">
                <h3 class="text-lg font-bold text-slate-900">${editingSign ? 'Chỉnh sửa Biển báo' : 'Thêm Biển báo mới'}</h3>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Chủ đề *</label>
                  <select id="sf-topic" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    ${topics.map((t) => `<option value="${t.id}" ${s.topic_id === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
                  </select>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Tên tiếng Anh *</label>
                    <input id="sf-en" type="text" required value="${escapeHtml(s.name_en)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Mã biển (tùy chọn)</label>
                    <input id="sf-code" type="text" value="${escapeHtml(s.sign_code || '')}" placeholder="VD: W.224" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Nghĩa tiếng Việt *</label>
                  <input id="sf-vi" type="text" required value="${escapeHtml(s.name_vi)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Hình ảnh biển báo</label>
                  <div class="flex gap-2">
                    <input id="sf-img" type="text" value="${escapeHtml(s.image_url)}" placeholder="https://..." class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                    <button type="button" id="sf-pick-img" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">Chọn ảnh</button>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Mô tả biển báo</label>
                  <textarea id="sf-desc" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(s.description)}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Quy tắc an toàn</label>
                  <input id="sf-rule" type="text" value="${escapeHtml(s.safety_rule || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <label class="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input id="sf-pub" type="checkbox" ${s.is_published !== false ? 'checked' : ''} /> Xuất bản
                </label>
                <div class="flex gap-2">
                  <button type="submit" class="flex-1 py-2.5 rounded-xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700">${editingSign ? 'Cập nhật' : 'Thêm biển báo'}</button>
                  ${editingSign ? `<button type="button" id="sf-cancel" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Hủy</button>` : ''}
                </div>
              </form>

              <div class="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 h-fit">
                ${signs
                  .map((item) => {
                    const top = topics.find((t) => t.id === item.topic_id);
                    return `
                      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3 min-w-0">
                          <img src="${escapeHtml(item.image_url)}" alt="" class="w-12 h-12 object-contain rounded-xl bg-slate-50 border border-slate-100 p-1 shrink-0" />
                          <div class="min-w-0">
                            <div class="font-bold text-slate-900 truncate">${escapeHtml(item.name_en)}</div>
                            <div class="text-xs text-emerald-700 truncate">${escapeHtml(item.name_vi)}</div>
                            <div class="text-[11px] text-slate-400">${escapeHtml(top ? top.title : '')}</div>
                          </div>
                        </div>
                        <div class="flex gap-1.5 shrink-0">
                          <button type="button" data-id="${item.id}" class="s-edit-btn px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">Sửa</button>
                          <button type="button" data-id="${item.id}" class="s-del-btn px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold">Xóa</button>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </div>`;
        }

        // ---------------- VOCABULARY ----------------
        else if (activeTab === 'vocab') {
          const v = editingVocab || { topic_id: topics[0]?.id || '', word: '', meaning_vi: '', ipa: '', word_type: 'noun', example_sentence: '', image_url: '', audio_url: '', is_published: true };
          tabContent = `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form id="vocab-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit">
                <h3 class="text-lg font-bold text-slate-900">${editingVocab ? 'Chỉnh sửa Từ vựng' : 'Thêm Từ vựng mới'}</h3>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Chủ đề *</label>
                  <select id="vf-topic" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    ${topics.map((t) => `<option value="${t.id}" ${v.topic_id === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Từ / Cụm từ tiếng Anh *</label>
                  <input id="vf-word" type="text" required value="${escapeHtml(v.word)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Nghĩa tiếng Việt *</label>
                  <input id="vf-vi" type="text" required value="${escapeHtml(v.meaning_vi)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Phiên âm IPA</label>
                    <input id="vf-ipa" type="text" value="${escapeHtml(v.ipa || '')}" placeholder="/ˈhelmɪt/" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Từ loại</label>
                    <select id="vf-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                      ${['noun', 'noun phrase', 'verb', 'adjective', 'adverb', 'phrase'].map((wt) => `<option value="${wt}" ${v.word_type === wt ? 'selected' : ''}>${wt}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Câu ví dụ</label>
                  <textarea id="vf-ex" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(v.example_sentence || '')}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Ảnh minh họa</label>
                  <div class="flex gap-2">
                    <input id="vf-img" type="text" value="${escapeHtml(v.image_url || '')}" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                    <button type="button" id="vf-pick-img" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Chọn ảnh</button>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Audio URL (tùy chọn, mặc định dùng phát âm AI trình duyệt)</label>
                  <input id="vf-audio" type="text" value="${escapeHtml(v.audio_url || '')}" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700">${editingVocab ? 'Cập nhật' : 'Thêm từ vựng'}</button>
                  ${editingVocab ? `<button type="button" id="vf-cancel" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Hủy</button>` : ''}
                </div>
              </form>

              <div class="lg:col-span-2 space-y-2.5 h-fit">
                ${vocab
                  .map((item) => {
                    const top = topics.find((t) => t.id === item.topic_id);
                    return `
                      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                          <div class="flex items-center gap-2">
                            <span class="font-bold text-slate-900">${escapeHtml(item.word)}</span>
                            <span class="text-xs font-mono text-slate-500">${escapeHtml(item.ipa || '')}</span>
                            <span class="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">${escapeHtml(item.word_type || '')}</span>
                          </div>
                          <div class="text-sm text-emerald-700 font-semibold">${escapeHtml(item.meaning_vi)}</div>
                          <div class="text-xs text-slate-400">${escapeHtml(top ? top.title : '')}</div>
                        </div>
                        <div class="flex gap-1.5 shrink-0">
                          <button type="button" data-id="${item.id}" class="v-edit-btn px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">Sửa</button>
                          <button type="button" data-id="${item.id}" class="v-del-btn px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold">Xóa</button>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </div>`;
        }

        // ---------------- EXERCISES ----------------
        else if (activeTab === 'exercises') {
          if (managingExerciseId) {
            const ex = exercises.find((e) => e.id === managingExerciseId);
            const exItems = items.filter((i) => i.exercise_id === managingExerciseId);
            const it = editingItem || { question_text: '', image_url: '', options_json: {}, correct_answer: '', explanation: '' };
            const t = ex ? ex.exercise_type : 'multiple_choice';

            let specificFields = '';
            if (t === 'multiple_choice' || t === 'image_quiz') {
              const optsStr = ((it.options_json && it.options_json.options) || []).join('\n');
              specificFields = `
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Các đáp án (mỗi đáp án 1 dòng, 3–4 đáp án) *</label>
                  <textarea id="if-opts" rows="4" required placeholder="Option A&#10;Option B&#10;Option C&#10;Option D" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(optsStr)}</textarea>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Đáp án đúng (nhập giống hệt 1 dòng ở trên) *</label>
                  <input id="if-ans" type="text" required value="${escapeHtml(it.correct_answer)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>`;
            } else if (t === 'fill_blank') {
              const bankStr = ((it.options_json && it.options_json.word_bank) || []).join(', ');
              specificFields = `
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Word Bank (cách nhau bởi dấu phẩy) *</label>
                  <input id="if-bank" type="text" required value="${escapeHtml(bankStr)}" placeholder="helmet, pedestrian, roundabout" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Từ đúng điền vào chỗ trống (____) *</label>
                  <input id="if-ans" type="text" required value="${escapeHtml(it.correct_answer)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>`;
            } else if (t === 'true_false') {
              specificFields = `
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Đáp án đúng *</label>
                  <select id="if-ans" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="True" ${it.correct_answer === 'True' ? 'selected' : ''}>True (Đúng)</option>
                    <option value="False" ${it.correct_answer === 'False' ? 'selected' : ''}>False (Sai)</option>
                  </select>
                </div>`;
            } else if (t === 'matching') {
              const pairsStr = ((it.options_json && it.options_json.pairs) || []).map((p) => `${p.left} = ${p.right}`).join('\n');
              specificFields = `
                <div>
                  <label class="block text-xs font-bold text-slate-600 mb-1">Các cặp nối (mỗi cặp 1 dòng, dạng: Tiếng Anh = Tiếng Việt) *</label>
                  <textarea id="if-pairs" rows="4" required placeholder="pedestrian = người đi bộ&#10;helmet = mũ bảo hiểm" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(pairsStr)}</textarea>
                </div>`;
            }

            tabContent = `
              <div class="mb-4 flex items-center justify-between">
                <div>
                  <button type="button" id="ex-back-list" class="text-sm font-bold text-blue-600 hover:underline mb-1">← Quay lại danh sách bài tập</button>
                  <h3 class="text-xl font-bold text-slate-900">Câu hỏi trong: ${escapeHtml(ex ? ex.title : '')}</h3>
                </div>
              </div>
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form id="item-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit">
                  <h4 class="font-bold text-slate-900">${editingItem ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}</h4>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Nội dung câu hỏi ${t === 'fill_blank' ? '(dùng ____ cho chỗ trống)' : ''} *</label>
                    <textarea id="if-q" rows="2" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(it.question_text)}</textarea>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Hình ảnh đính kèm (tùy chọn)</label>
                    <div class="flex gap-2">
                      <input id="if-img" type="text" value="${escapeHtml(it.image_url || '')}" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                      <button type="button" id="if-pick-img" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Chọn ảnh</button>
                    </div>
                  </div>
                  ${specificFields}
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Giải thích sau khi trả lời</label>
                    <textarea id="if-exp" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(it.explanation || '')}</textarea>
                  </div>
                  <div class="flex gap-2">
                    <button type="submit" class="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700">${editingItem ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi'}</button>
                    ${editingItem ? `<button type="button" id="if-cancel" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Hủy</button>` : ''}
                  </div>
                </form>
                <div class="lg:col-span-2 space-y-3">
                  ${exItems.length === 0 ? `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">Chưa có câu hỏi nào.</div>` : ''}
                  ${exItems
                    .map(
                      (q, idx) => `
                      <div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-3">
                        <div>
                          <div class="text-xs font-bold text-indigo-600 mb-1">Câu ${idx + 1}</div>
                          <div class="font-semibold text-slate-900">${escapeHtml(q.question_text)}</div>
                          <div class="text-xs text-emerald-700 mt-1">Đáp án: ${escapeHtml(q.correct_answer)}</div>
                        </div>
                        <div class="flex gap-1.5 shrink-0">
                          <button type="button" data-id="${q.id}" class="it-edit-btn px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">Sửa</button>
                          <button type="button" data-id="${q.id}" class="it-del-btn px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold">Xóa</button>
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>
              </div>`;
          } else {
            const ex = editingExercise || { topic_id: topics[0]?.id || '', title: '', description: '', exercise_type: 'multiple_choice', is_published: true };
            tabContent = `
              <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form id="ex-form" class="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 h-fit">
                  <h3 class="text-lg font-bold text-slate-900">${editingExercise ? 'Chỉnh sửa Bài tập' : 'Tạo Bộ Bài tập mới'}</h3>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Chủ đề *</label>
                    <select id="ef-topic" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                      ${topics.map((t) => `<option value="${t.id}" ${ex.topic_id === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Tiêu đề bài tập *</label>
                    <input id="ef-title" type="text" required value="${escapeHtml(ex.title)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Dạng bài tập *</label>
                    <select id="ef-type" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                      ${Object.entries(window.TSAExercises.TYPE_LABELS)
                        .map(([k, lbl]) => `<option value="${k}" ${ex.exercise_type === k ? 'selected' : ''}>${lbl}</option>`)
                        .join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold text-slate-600 mb-1">Mô tả ngắn</label>
                    <textarea id="ef-desc" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">${escapeHtml(ex.description || '')}</textarea>
                  </div>
                  <label class="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <input id="ef-pub" type="checkbox" ${ex.is_published !== false ? 'checked' : ''} /> Xuất bản
                  </label>
                  <div class="flex gap-2">
                    <button type="submit" class="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700">${editingExercise ? 'Cập nhật' : 'Tạo bài tập'}</button>
                    ${editingExercise ? `<button type="button" id="ef-cancel" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold">Hủy</button>` : ''}
                  </div>
                </form>

                <div class="lg:col-span-2 space-y-3">
                  ${exercises
                    .map((eItem) => {
                      const qCount = items.filter((i) => i.exercise_id === eItem.id).length;
                      return `
                        <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div class="font-bold text-slate-900">${escapeHtml(eItem.title)}</div>
                            <div class="text-xs text-slate-500">${window.TSAExercises.TYPE_LABELS[eItem.exercise_type]} · ${qCount} câu hỏi</div>
                          </div>
                          <div class="flex flex-wrap gap-1.5 shrink-0">
                            <button type="button" data-id="${eItem.id}" class="e-items-btn px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700">Quản lý câu hỏi (${qCount})</button>
                            <button type="button" data-id="${eItem.id}" class="e-edit-btn px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">Sửa</button>
                            <button type="button" data-id="${eItem.id}" class="e-del-btn px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold">Xóa</button>
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>
              </div>`;
          }
        }

        // ---------------- IMAGE LIBRARY ----------------
        else if (activeTab === 'images') {
          const filteredImgs = images.filter((m) =>
            !imageSearch.trim() || m.file_name.toLowerCase().includes(imageSearch.trim().toLowerCase())
          );
          tabContent = `
            <div class="bg-white rounded-2xl border border-slate-200 p-6 mb-6">
              <h3 class="text-lg font-bold text-slate-900 mb-2">Tải ảnh biển báo lên Supabase Storage</h3>
              <p class="text-sm text-slate-500 mb-4">Hỗ trợ PNG, JPG, JPEG, WEBP (tối đa 5MB). Ảnh sẽ được lưu trữ online vĩnh viễn.</p>
              <form id="img-upload-form" class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div class="flex-1">
                  <label class="block text-xs font-bold text-slate-600 mb-1">Chọn tệp ảnh *</label>
                  <input id="img-file-input" type="file" accept="image/png,image/jpeg,image/webp" required class="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-700 file:font-bold" />
                </div>
                <div class="sm:w-64">
                  <label class="block text-xs font-bold text-slate-600 mb-1">Tên ảnh (tùy chọn)</label>
                  <input id="img-custom-name" type="text" placeholder="VD: stop-sign" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <button type="submit" id="img-upload-btn" class="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700">Tải ảnh lên</button>
              </form>
            </div>

            <div class="flex items-center justify-between gap-4 mb-4">
              <h3 class="font-bold text-slate-900">Thư viện ảnh (${filteredImgs.length})</h3>
              <input id="img-search-input" type="search" value="${escapeHtml(imageSearch)}" placeholder="Tìm theo tên ảnh..." class="w-64 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              ${filteredImgs
                .map(
                  (m) => `
                  <div class="bg-white rounded-2xl border border-slate-200 p-3 flex flex-col">
                    <div class="h-32 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center p-2 mb-3">
                      <img src="${escapeHtml(m.public_url)}" alt="${escapeHtml(m.file_name)}" class="max-h-full max-w-full object-contain" />
                    </div>
                    <div class="text-xs font-bold text-slate-800 truncate mb-2" title="${escapeHtml(m.file_name)}">${escapeHtml(m.file_name)}</div>
                    <div class="flex flex-wrap gap-1.5 mt-auto">
                      <button type="button" data-url="${escapeHtml(m.public_url)}" class="img-copy-btn flex-1 px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">Copy URL</button>
                      <button type="button" data-id="${m.id}" class="img-del-btn px-2 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100">Xóa</button>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`;
        }

        // ---------------- IMPORT / EXPORT JSON ----------------
        else if (activeTab === 'import') {
          tabContent = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div class="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 class="text-lg font-bold text-slate-900 mb-2">Import Từ vựng (JSON)</h3>
                <p class="text-xs text-slate-500 mb-3">Dán mảng JSON hoặc chọn tệp <code>.json</code> có các trường: <code>topic</code>, <code>word</code>, <code>meaning_vi</code>, <code>ipa</code>, <code>word_type</code>, <code>example_sentence</code>.</p>
                <input type="file" id="imp-vocab-file" accept=".json,application/json" class="mb-3 text-xs block" />
                <textarea id="imp-vocab-text" rows="8" placeholder='[{"topic":"Warning Signs","word":"intersection","meaning_vi":"ngã tư","ipa":"/ˌɪntərˈsekʃən/","word_type":"noun","example_sentence":"Slow down at the intersection."}]' class="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs mb-3"></textarea>
                <div id="imp-vocab-err" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-3"></div>
                <button type="button" id="imp-vocab-btn" class="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700">Kiểm tra & Import Từ vựng</button>
              </div>

              <div class="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 class="text-lg font-bold text-slate-900 mb-2">Import Bài tập (JSON)</h3>
                <p class="text-xs text-slate-500 mb-3">Dán đối tượng JSON gồm <code>topic</code>, <code>title</code>, <code>exercise_type</code> và mảng <code>items</code>.</p>
                <input type="file" id="imp-ex-file" accept=".json,application/json" class="mb-3 text-xs block" />
                <textarea id="imp-ex-text" rows="8" placeholder='{"topic":"Warning Signs","title":"Quick Check","exercise_type":"multiple_choice","items":[{"question_text":"...","options_json":{"options":["A","B","C"]},"correct_answer":"A","explanation":"..."}]}' class="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs mb-3"></textarea>
                <div id="imp-ex-err" class="hidden p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 mb-3"></div>
                <button type="button" id="imp-ex-btn" class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700">Kiểm tra & Import Bài tập</button>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-6 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 class="text-lg font-bold text-slate-900">Sao lưu toàn bộ dữ liệu (Export JSON)</h3>
                <p class="text-sm text-slate-500">Tải xuống toàn bộ Chủ đề, Biển báo, Từ vựng và Bài tập hiện tại để sao lưu.</p>
              </div>
              <button type="button" id="export-all-btn" class="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 shrink-0">Tải xuống Backup JSON</button>
            </div>`;
        }

        container.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-2xl font-extrabold text-slate-900">Teacher Corner CMS</h2>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${isLive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                  ${isLive ? 'Supabase Live' : 'Preview Mode'}
                </span>
              </div>
              <p class="text-sm text-slate-600">${
                teacherProfile
                  ? `Đăng nhập: <strong>${escapeHtml(teacherProfile.email)}</strong> (Quyền: Teacher)`
                  : 'Đang xem thử giao diện CMS. Kết nối Supabase để lưu thay đổi online.'
              }</p>
            </div>
            <div class="flex gap-2">
              <button type="button" id="cms-logout-btn" class="px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-700 hover:bg-slate-50">
                ${teacherProfile ? 'Đăng xuất' : 'Thoát xem thử'}
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
            ${tabs
              .map(
                (t) => `<button type="button" data-tab="${t.id}" class="cms-tab-btn px-4 py-2 rounded-xl text-sm font-bold transition ${
                  activeTab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }">${t.label}</button>`
              )
              .join('')}
          </div>

          ${tabContent}`;

        // Bind tab switching & logout
        container.querySelectorAll('.cms-tab-btn').forEach((b) =>
          b.addEventListener('click', () => setTab(b.getAttribute('data-tab')))
        );
        container.querySelectorAll('.quick-go').forEach((b) =>
          b.addEventListener('click', () => setTab(b.getAttribute('data-go')))
        );
        container.querySelector('#cms-logout-btn').addEventListener('click', async () => {
          await window.TSAService.signOut();
          appState.teacherProfile = null;
          appState.isPreviewCms = false;
          await reloadAll();
        });

        // Bind Tab-specific handlers
        if (activeTab === 'topics') {
          container.querySelector('#tf-pick-img').addEventListener('click', () => {
            openImagePicker((url) => {
              container.querySelector('#tf-img').value = url;
            });
          });
          const cancelBtn = container.querySelector('#tf-cancel');
          if (cancelBtn) cancelBtn.addEventListener('click', () => { editingTopic = null; renderCms(); });

          container.querySelector('#topic-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!guardOnlineWrite()) return;
            const title = container.querySelector('#tf-title').value.trim();
            const payload = {
              ...(editingTopic ? { id: editingTopic.id } : {}),
              title,
              slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
              description: container.querySelector('#tf-desc').value.trim(),
              image_url: container.querySelector('#tf-img').value.trim(),
              color_theme: container.querySelector('#tf-color').value,
              sort_order: Number(container.querySelector('#tf-order').value) || 0,
              is_published: container.querySelector('#tf-pub').checked
            };
            try {
              await window.TSAService.upsertTopic(payload);
              editingTopic = null;
              showToast('Đã lưu chủ đề thành công!', 'success');
              await reloadAll();
            } catch (err) {
              showToast('Lỗi: ' + err.message, 'error');
            }
          });

          container.querySelectorAll('.t-edit-btn').forEach((b) =>
            b.addEventListener('click', () => {
              editingTopic = topics.find((x) => x.id === b.getAttribute('data-id'));
              renderCms();
            })
          );
          container.querySelectorAll('.t-toggle-btn').forEach((b) =>
            b.addEventListener('click', async () => {
              if (!guardOnlineWrite()) return;
              const item = topics.find((x) => x.id === b.getAttribute('data-id'));
              try {
                await window.TSAService.upsertTopic({ id: item.id, is_published: !item.is_published });
                showToast('Đã cập nhật trạng thái xuất bản!', 'success');
                await reloadAll();
              } catch (err) {
                showToast('Lỗi: ' + err.message, 'error');
              }
            })
          );
          container.querySelectorAll('.t-del-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (!guardOnlineWrite()) return;
              showConfirmModal('Xóa chủ đề này sẽ xóa toàn bộ biển báo, từ vựng và bài tập bên trong. Bạn chắc chắn chứ?', async () => {
                await window.TSAService.deleteTopic(b.getAttribute('data-id'));
                showToast('Đã xóa chủ đề.', 'success');
                await reloadAll();
              });
            })
          );
        }

        else if (activeTab === 'signs') {
          container.querySelector('#sf-pick-img').addEventListener('click', () => {
            openImagePicker((url) => {
              container.querySelector('#sf-img').value = url;
            });
          });
          const cancelBtn = container.querySelector('#sf-cancel');
          if (cancelBtn) cancelBtn.addEventListener('click', () => { editingSign = null; renderCms(); });

          container.querySelector('#sign-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!guardOnlineWrite()) return;
            const payload = {
              ...(editingSign ? { id: editingSign.id } : {}),
              topic_id: container.querySelector('#sf-topic').value,
              name_en: container.querySelector('#sf-en').value.trim(),
              name_vi: container.querySelector('#sf-vi').value.trim(),
              sign_code: container.querySelector('#sf-code').value.trim(),
              image_url: container.querySelector('#sf-img').value.trim(),
              description: container.querySelector('#sf-desc').value.trim(),
              safety_rule: container.querySelector('#sf-rule').value.trim(),
              is_published: container.querySelector('#sf-pub').checked
            };
            try {
              await window.TSAService.upsertSign(payload);
              editingSign = null;
              showToast('Đã lưu biển báo!', 'success');
              await reloadAll();
            } catch (err) {
              showToast('Lỗi: ' + err.message, 'error');
            }
          });

          container.querySelectorAll('.s-edit-btn').forEach((b) =>
            b.addEventListener('click', () => {
              editingSign = signs.find((x) => x.id === b.getAttribute('data-id'));
              renderCms();
            })
          );
          container.querySelectorAll('.s-del-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (!guardOnlineWrite()) return;
              showConfirmModal('Bạn muốn xóa biển báo này?', async () => {
                await window.TSAService.deleteSign(b.getAttribute('data-id'));
                showToast('Đã xóa biển báo.', 'success');
                await reloadAll();
              });
            })
          );
        }

        else if (activeTab === 'vocab') {
          container.querySelector('#vf-pick-img').addEventListener('click', () => {
            openImagePicker((url) => {
              container.querySelector('#vf-img').value = url;
            });
          });
          const cancelBtn = container.querySelector('#vf-cancel');
          if (cancelBtn) cancelBtn.addEventListener('click', () => { editingVocab = null; renderCms(); });

          container.querySelector('#vocab-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!guardOnlineWrite()) return;
            const payload = {
              ...(editingVocab ? { id: editingVocab.id } : {}),
              topic_id: container.querySelector('#vf-topic').value,
              word: container.querySelector('#vf-word').value.trim(),
              meaning_vi: container.querySelector('#vf-vi').value.trim(),
              ipa: container.querySelector('#vf-ipa').value.trim(),
              word_type: container.querySelector('#vf-type').value,
              example_sentence: container.querySelector('#vf-ex').value.trim(),
              image_url: container.querySelector('#vf-img').value.trim(),
              audio_url: container.querySelector('#vf-audio').value.trim(),
              is_published: true
            };
            try {
              await window.TSAService.upsertVocab(payload);
              editingVocab = null;
              showToast('Đã lưu từ vựng!', 'success');
              await reloadAll();
            } catch (err) {
              showToast('Lỗi: ' + err.message, 'error');
            }
          });

          container.querySelectorAll('.v-edit-btn').forEach((b) =>
            b.addEventListener('click', () => {
              editingVocab = vocab.find((x) => x.id === b.getAttribute('data-id'));
              renderCms();
            })
          );
          container.querySelectorAll('.v-del-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (!guardOnlineWrite()) return;
              showConfirmModal('Xóa từ vựng này?', async () => {
                await window.TSAService.deleteVocab(b.getAttribute('data-id'));
                showToast('Đã xóa từ vựng.', 'success');
                await reloadAll();
              });
            })
          );
        }

        else if (activeTab === 'exercises') {
          if (managingExerciseId) {
            const ex = exercises.find((e) => e.id === managingExerciseId);
            const t = ex ? ex.exercise_type : 'multiple_choice';
            container.querySelector('#ex-back-list').addEventListener('click', () => {
              managingExerciseId = null;
              appState.managingExerciseId = null;
              editingItem = null;
              renderCms();
            });
            container.querySelector('#if-pick-img').addEventListener('click', () => {
              openImagePicker((url) => {
                container.querySelector('#if-img').value = url;
              });
            });
            const cancelBtn = container.querySelector('#if-cancel');
            if (cancelBtn) cancelBtn.addEventListener('click', () => { editingItem = null; renderCms(); });

            container.querySelector('#item-form').addEventListener('submit', async (e) => {
              e.preventDefault();
              if (!guardOnlineWrite()) return;
              let options_json = {};
              let correct_answer = '';
              if (t === 'multiple_choice' || t === 'image_quiz') {
                const opts = container.querySelector('#if-opts').value.split('\n').map((x) => x.trim()).filter(Boolean);
                options_json = { options: opts };
                correct_answer = container.querySelector('#if-ans').value.trim();
              } else if (t === 'fill_blank') {
                const bank = container.querySelector('#if-bank').value.split(',').map((x) => x.trim()).filter(Boolean);
                options_json = { word_bank: bank };
                correct_answer = container.querySelector('#if-ans').value.trim();
              } else if (t === 'true_false') {
                options_json = { options: ['True', 'False'] };
                correct_answer = container.querySelector('#if-ans').value;
              } else if (t === 'matching') {
                const pairs = container.querySelector('#if-pairs').value.split('\n').map((line) => {
                  const [l, r] = line.split('=').map((s) => (s || '').trim());
                  return l && r ? { left: l, right: r } : null;
                }).filter(Boolean);
                options_json = { pairs };
                correct_answer = 'matched';
              }

              const payload = {
                ...(editingItem ? { id: editingItem.id } : {}),
                exercise_id: managingExerciseId,
                question_text: container.querySelector('#if-q').value.trim(),
                image_url: container.querySelector('#if-img').value.trim(),
                options_json,
                correct_answer,
                explanation: container.querySelector('#if-exp').value.trim()
              };
              try {
                await window.TSAService.upsertExerciseItem(payload);
                editingItem = null;
                showToast('Đã lưu câu hỏi!', 'success');
                await reloadAll();
              } catch (err) {
                showToast('Lỗi: ' + err.message, 'error');
              }
            });

            container.querySelectorAll('.it-edit-btn').forEach((b) =>
              b.addEventListener('click', () => {
                editingItem = items.find((x) => x.id === b.getAttribute('data-id'));
                renderCms();
              })
            );
            container.querySelectorAll('.it-del-btn').forEach((b) =>
              b.addEventListener('click', () => {
                if (!guardOnlineWrite()) return;
                showConfirmModal('Xóa câu hỏi này?', async () => {
                  await window.TSAService.deleteExerciseItem(b.getAttribute('data-id'));
                  showToast('Đã xóa câu hỏi.', 'success');
                  await reloadAll();
                });
              })
            );
          } else {
            const cancelBtn = container.querySelector('#ef-cancel');
            if (cancelBtn) cancelBtn.addEventListener('click', () => { editingExercise = null; renderCms(); });

            container.querySelector('#ex-form').addEventListener('submit', async (e) => {
              e.preventDefault();
              if (!guardOnlineWrite()) return;
              const payload = {
                ...(editingExercise ? { id: editingExercise.id } : {}),
                topic_id: container.querySelector('#ef-topic').value,
                title: container.querySelector('#ef-title').value.trim(),
                exercise_type: container.querySelector('#ef-type').value,
                description: container.querySelector('#ef-desc').value.trim(),
                is_published: container.querySelector('#ef-pub').checked
              };
              try {
                await window.TSAService.upsertExercise(payload);
                editingExercise = null;
                showToast('Đã lưu bộ bài tập!', 'success');
                await reloadAll();
              } catch (err) {
                showToast('Lỗi: ' + err.message, 'error');
              }
            });

            container.querySelectorAll('.e-items-btn').forEach((b) =>
              b.addEventListener('click', () => {
                managingExerciseId = b.getAttribute('data-id');
                appState.managingExerciseId = managingExerciseId;
                editingItem = null;
                renderCms();
              })
            );
            container.querySelectorAll('.e-edit-btn').forEach((b) =>
              b.addEventListener('click', () => {
                editingExercise = exercises.find((x) => x.id === b.getAttribute('data-id'));
                renderCms();
              })
            );
            container.querySelectorAll('.e-del-btn').forEach((b) =>
              b.addEventListener('click', () => {
                if (!guardOnlineWrite()) return;
                showConfirmModal('Xóa bộ bài tập và tất cả câu hỏi bên trong?', async () => {
                  await window.TSAService.deleteExercise(b.getAttribute('data-id'));
                  showToast('Đã xóa bài tập.', 'success');
                  await reloadAll();
                });
              })
            );
          }
        }

        else if (activeTab === 'images') {
          container.querySelector('#img-upload-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!guardOnlineWrite()) return;
            const file = container.querySelector('#img-file-input').files[0];
            if (!file) return;
            const customName = container.querySelector('#img-custom-name').value.trim();
            const btn = container.querySelector('#img-upload-btn');
            btn.disabled = true;
            btn.textContent = 'Đang tải lên...';
            try {
              await window.TSAService.uploadImage(file, customName);
              showToast('Tải ảnh lên Supabase Storage thành công!', 'success');
              await reloadAll();
            } catch (err) {
              showToast('Lỗi tải ảnh: ' + err.message, 'error');
            } finally {
              btn.disabled = false;
              btn.textContent = 'Tải ảnh lên';
            }
          });

          const searchInp = container.querySelector('#img-search-input');
          searchInp.addEventListener('input', (e) => {
            imageSearch = e.target.value;
            renderCms();
            const newInp = container.querySelector('#img-search-input');
            newInp.focus();
            newInp.setSelectionRange(imageSearch.length, imageSearch.length);
          });

          container.querySelectorAll('.img-copy-btn').forEach((b) =>
            b.addEventListener('click', () => {
              copyToClipboard(b.getAttribute('data-url'), () => showToast('Đã sao chép đường dẫn ảnh!', 'success'));
            })
          );
          container.querySelectorAll('.img-del-btn').forEach((b) =>
            b.addEventListener('click', () => {
              if (!guardOnlineWrite()) return;
              const asset = images.find((m) => m.id === b.getAttribute('data-id'));
              const isUsed =
                topics.some((t) => t.image_url === asset.public_url) ||
                signs.some((s) => s.image_url === asset.public_url) ||
                vocab.some((v) => v.image_url === asset.public_url) ||
                items.some((i) => i.image_url === asset.public_url);
              const msg = isUsed
                ? 'Cảnh báo: Ảnh này đang được gắn vào bài học/từ vựng. Bạn vẫn muốn xóa khỏi Storage?'
                : 'Bạn chắc chắn muốn xóa ảnh này khỏi Supabase Storage?';
              showConfirmModal(msg, async () => {
                await window.TSAService.deleteImage(asset);
                showToast('Đã xóa ảnh.', 'success');
                await reloadAll();
              });
            })
          );
        }

        else if (activeTab === 'import') {
          const vFile = container.querySelector('#imp-vocab-file');
          vFile.addEventListener('change', (e) => {
            const f = e.target.files[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => (container.querySelector('#imp-vocab-text').value = reader.result);
            reader.readAsText(f);
          });

          const eFile = container.querySelector('#imp-ex-file');
          eFile.addEventListener('change', (e) => {
            const f = e.target.files[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => (container.querySelector('#imp-ex-text').value = reader.result);
            reader.readAsText(f);
          });

          container.querySelector('#imp-vocab-btn').addEventListener('click', async () => {
            const errBox = container.querySelector('#imp-vocab-err');
            errBox.classList.add('hidden');
            let parsed;
            try {
              parsed = JSON.parse(container.querySelector('#imp-vocab-text').value);
              if (!Array.isArray(parsed) || parsed.length === 0) {
                throw new Error('JSON phải là một mảng [...] chứa ít nhất 1 từ vựng.');
              }
              const rows = parsed.map((item, idx) => {
                if (!item.word || !item.meaning_vi) {
                  throw new Error(`Phần tử #${idx + 1} thiếu trường bắt buộc "word" hoặc "meaning_vi".`);
                }
                const matchedTopic =
                  topics.find((t) => t.id === item.topic_id) ||
                  topics.find((t) => t.title.toLowerCase() === String(item.topic || '').toLowerCase()) ||
                  topics[0];
                if (!matchedTopic) throw new Error('Chưa có chủ đề nào trong hệ thống.');
                return {
                  topic_id: matchedTopic.id,
                  word: String(item.word).trim(),
                  meaning_vi: String(item.meaning_vi).trim(),
                  ipa: String(item.ipa || '').trim(),
                  word_type: String(item.word_type || 'noun').trim(),
                  example_sentence: String(item.example_sentence || '').trim(),
                  image_url: String(item.image_url || '').trim(),
                  is_published: item.is_published !== false
                };
              });
              if (!guardOnlineWrite()) return;
              await window.TSAService.insertVocabBatch(rows);
              showToast(`Đã import thành công ${rows.length} từ vựng!`, 'success');
              await reloadAll();
            } catch (err) {
              errBox.textContent = 'Lỗi định dạng JSON: ' + err.message;
              errBox.classList.remove('hidden');
            }
          });

          container.querySelector('#imp-ex-btn').addEventListener('click', async () => {
            const errBox = container.querySelector('#imp-ex-err');
            errBox.classList.add('hidden');
            try {
              const obj = JSON.parse(container.querySelector('#imp-ex-text').value);
              const validTypes = ['multiple_choice', 'fill_blank', 'matching', 'image_quiz', 'true_false'];
              if (!obj.title || !validTypes.includes(obj.exercise_type) || !Array.isArray(obj.items)) {
                throw new Error('JSON bài tập cần có "title", "exercise_type" hợp lệ và mảng "items".');
              }
              const matchedTopic =
                topics.find((t) => t.id === obj.topic_id) ||
                topics.find((t) => t.title.toLowerCase() === String(obj.topic || '').toLowerCase()) ||
                topics[0];
              if (!matchedTopic) throw new Error('Chưa có chủ đề nào trong hệ thống.');
              if (!guardOnlineWrite()) return;

              const createdEx = await window.TSAService.upsertExercise({
                topic_id: matchedTopic.id,
                title: obj.title,
                description: obj.description || '',
                exercise_type: obj.exercise_type,
                is_published: obj.is_published !== false
              });
              const itemRows = obj.items.map((q, idx) => ({
                exercise_id: createdEx.id,
                question_text: q.question_text,
                image_url: q.image_url || '',
                options_json: q.options_json || {},
                correct_answer: q.correct_answer || '',
                explanation: q.explanation || '',
                sort_order: idx + 1
              }));
              if (itemRows.length > 0) {
                await window.TSAService.insertExerciseItemsBatch(itemRows);
              }
              showToast(`Đã import bài tập "${obj.title}" (${itemRows.length} câu hỏi)!`, 'success');
              await reloadAll();
            } catch (err) {
              errBox.textContent = 'Lỗi định dạng JSON: ' + err.message;
              errBox.classList.remove('hidden');
            }
          });

          container.querySelector('#export-all-btn').addEventListener('click', () => {
            const backup = JSON.stringify(data, null, 2);
            const blob = new Blob([backup], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `traffic-sign-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Đã tải xuống file sao lưu JSON!', 'success');
          });
        }
      }

      renderCms();
    }
  };
})();
