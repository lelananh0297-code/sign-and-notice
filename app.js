/**
 * TRAFFIC SIGN ACADEMY - Main Application Controller
 */
(function () {
  const state = {
    route: 'home', // 'home' | 'signs' | 'vocab' | 'practice' | 'teacher'
    selectedTopicId: 'all',
    teacherProfile: null,
    isPreviewCms: false,
    cmsTab: 'dashboard',
    managingExerciseId: null,
    data: {
      topics: [],
      traffic_signs: [],
      vocabulary: [],
      exercises: [],
      exercise_items: [],
      media_assets: []
    }
  };

  function showToast(message, type = 'info') {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-red-600 text-white',
      warning: 'bg-amber-500 text-white',
      info: 'bg-slate-900 text-white'
    };
    const el = document.createElement('div');
    el.className = `px-4 py-3 rounded-xl shadow-lg text-sm font-semibold transition-all duration-300 ${colors[type] || colors.info}`;
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function showConfirmModal(message, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    const msgEl = document.getElementById('confirm-modal-msg');
    const okBtn = document.getElementById('confirm-modal-ok');
    const cancelBtn = document.getElementById('confirm-modal-cancel');

    msgEl.textContent = message;
    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      okBtn.replaceWith(okBtn.cloneNode(true));
      cancelBtn.replaceWith(cancelBtn.cloneNode(true));
    }

    document.getElementById('confirm-modal-ok').addEventListener('click', async () => {
      cleanup();
      try {
        await onConfirm();
      } catch (err) {
        showToast('Lỗi: ' + (err.message || err), 'error');
      }
    });

    document.getElementById('confirm-modal-cancel').addEventListener('click', cleanup);
  }

  function openImagePicker(onSelect) {
    const modal = document.getElementById('image-picker-modal');
    const grid = document.getElementById('image-picker-grid');
    const closeBtn = document.getElementById('image-picker-close');
    const assets = state.data.media_assets || [];

    grid.innerHTML =
      assets.length === 0
        ? '<p class="col-span-full text-center text-slate-500 py-8">Chưa có ảnh nào trong thư viện. Hãy tải ảnh lên ở tab Thư viện ảnh.</p>'
        : assets
            .map(
              (m) => `
            <button type="button" data-url="${m.public_url.replace(/"/g, '&quot;')}" class="picker-img-item group border border-slate-200 rounded-xl p-2 hover:border-blue-500 hover:bg-blue-50/40 transition text-left">
              <div class="h-24 bg-slate-50 rounded-lg flex items-center justify-center p-1 mb-1.5">
                <img src="${m.public_url.replace(/"/g, '&quot;')}" alt="" class="max-h-full max-w-full object-contain" />
              </div>
              <div class="text-xs font-semibold text-slate-700 truncate">${m.file_name}</div>
            </button>`
            )
            .join('');

    modal.classList.remove('hidden');

    function close() {
      modal.classList.add('hidden');
    }

    closeBtn.onclick = close;
    grid.querySelectorAll('.picker-img-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelect(btn.getAttribute('data-url'));
        close();
      });
    });
  }

  function updateNavHighlight() {
    document.querySelectorAll('.nav-link-btn').forEach((btn) => {
      const r = btn.getAttribute('data-route');
      const isActive = r === state.route;
      if (r === 'teacher') {
        btn.className = `nav-link-btn px-3.5 py-2 rounded-xl text-sm font-bold transition ${
          isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
        }`;
      } else {
        btn.className = `nav-link-btn px-3.5 py-2 rounded-xl text-sm font-bold transition ${
          isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`;
      }
    });

    const badge = document.getElementById('connection-badge');
    if (badge) {
      if (window.TSAService.isLive) {
        badge.textContent = 'Supabase Online';
        badge.className = 'hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800';
      } else {
        badge.textContent = 'Preview Mode';
        badge.className = 'hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800';
      }
    }

    const previewBanner = document.getElementById('preview-mode-banner');
    if (previewBanner) {
      previewBanner.classList.toggle('hidden', window.TSAService.isLive);
    }
  }

  function renderCurrentRoute() {
    updateNavHighlight();
    const main = document.getElementById('app-main');
    if (!main) return;

    if (state.route === 'home') {
      window.TSAStudentUI.renderHome(main, state.data, (targetRoute, topicId) => {
        state.route = targetRoute;
        state.selectedTopicId = topicId || 'all';
        renderCurrentRoute();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    } else if (state.route === 'signs') {
      window.TSAStudentUI.renderSigns(main, state.data, state.selectedTopicId);
    } else if (state.route === 'vocab') {
      window.TSAStudentUI.renderVocabulary(main, state.data);
    } else if (state.route === 'practice') {
      window.TSAStudentUI.renderPractice(main, state.data);
    } else if (state.route === 'teacher') {
      window.TSATeacherUI.render(main, state, {
        showToast,
        showConfirmModal,
        reloadAll,
        openImagePicker
      });
    }
  }

  async function reloadAll() {
    try {
      state.teacherProfile = await window.TSAService.getCurrentTeacher();
      const includeDrafts = Boolean(state.teacherProfile);
      state.data = await window.TSAService.fetchAllData(includeDrafts);
    } catch (err) {
      showToast('Không thể tải dữ liệu: ' + (err.message || err), 'error');
    }
    renderCurrentRoute();
  }

  async function boot() {
    window.TSAService.init();
    await reloadAll();

    // Realtime live sync for students & teachers
    window.TSAService.subscribeRealtime(async () => {
      await reloadAll();
      if (state.route !== 'teacher') {
        showToast('Nội dung bài học vừa được cập nhật mới!', 'info');
      }
    });

    document.querySelectorAll('.nav-link-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.TSAVocabStudy) window.TSAVocabStudy.clearActiveTimer();
        state.route = btn.getAttribute('data-route');
        if (state.route !== 'signs') state.selectedTopicId = 'all';
        document.getElementById('mobile-menu')?.classList.add('hidden');
        renderCurrentRoute();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const mobileToggle = document.getElementById('mobile-menu-btn');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        document.getElementById('mobile-menu')?.classList.toggle('hidden');
      });
    }

    const soundBtn = document.getElementById('sound-toggle-btn');
    if (soundBtn && window.TSAFX) {
      soundBtn.addEventListener('click', () => {
        const muted = window.TSAFX.toggleMute();
        soundBtn.textContent = muted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật';
        soundBtn.classList.toggle('text-slate-400', muted);
      });
    }

    const bannerBtn = document.getElementById('banner-connect-btn');
    if (bannerBtn) {
      bannerBtn.addEventListener('click', () => {
        state.route = 'teacher';
        state.isPreviewCms = false;
        renderCurrentRoute();
      });
    }
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
