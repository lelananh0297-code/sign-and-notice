/**
 * TRAFFIC SIGN ACADEMY - Supabase Backend Service
 * Handles Auth (Teacher role check), PostgreSQL CRUD, Storage, and Realtime.
 */
(function () {
  const DEFAULT_URL_PLACEHOLDER = 'YOUR_PROJECT_ID';
  const STORAGE_KEY_CFG = 'tsa_supabase_runtime_cfg';

  function getStoredRuntimeConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CFG);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveRuntimeConfig(url, anonKey) {
    try {
      localStorage.setItem(
        STORAGE_KEY_CFG,
        JSON.stringify({ SUPABASE_URL: url.trim(), SUPABASE_ANON_KEY: anonKey.trim() })
      );
    } catch (_) {}
  }

  function clearRuntimeConfig() {
    try {
      localStorage.removeItem(STORAGE_KEY_CFG);
    } catch (_) {}
  }

  function getActiveConfig() {
    const base = window.TSA_CONFIG || {};
    const runtime = getStoredRuntimeConfig();
    const url = (runtime && runtime.SUPABASE_URL) || base.SUPABASE_URL || '';
    const key = (runtime && runtime.SUPABASE_ANON_KEY) || base.SUPABASE_ANON_KEY || '';
    const bucket = base.STORAGE_BUCKET || 'traffic-signs';
    const isConfigured =
      Boolean(url && key) &&
      !url.includes(DEFAULT_URL_PLACEHOLDER) &&
      !key.includes('YOUR_SUPABASE_ANON_KEY') &&
      url.startsWith('https://');
    return { url, key, bucket, isConfigured };
  }

  let client = null;
  let realtimeChannel = null;

  function initClient() {
    const cfg = getActiveConfig();
    if (!cfg.isConfigured || !window.supabase || !window.supabase.createClient) {
      client = null;
      return { isLive: false, client: null, config: cfg };
    }
    client = window.supabase.createClient(cfg.url, cfg.key);
    return { isLive: true, client, config: cfg };
  }

  // Deep clone sample data for in-memory Preview Mode
  function cloneSampleData() {
    return JSON.parse(JSON.stringify(window.TSA_SAMPLE_DATA));
  }

  const Service = {
    isLive: false,
    bucket: 'traffic-signs',

    init() {
      const res = initClient();
      this.isLive = res.isLive;
      this.bucket = res.config.bucket;
      return res;
    },

    getConfig: getActiveConfig,
    saveRuntimeConfig,
    clearRuntimeConfig,

    // ------------------------------------------------------------------------
    // AUTHENTICATION (Teacher Role Verification)
    // ------------------------------------------------------------------------
    async getCurrentTeacher() {
      if (!this.isLive || !client) return null;
      const { data: sessionData } = await client.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return null;

      const { data: profile, error } = await client
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', user.id)
        .single();

      if (error || !profile || profile.role !== 'teacher') {
        return null;
      }
      return profile;
    },

    async signInTeacher(email, password) {
      if (!this.isLive || !client) {
        throw new Error('Chưa kết nối Supabase. Vui lòng cấu hình SUPABASE_URL và SUPABASE_ANON_KEY trước khi đăng nhập.');
      }
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);

      const { data: profile, error: profErr } = await client
        .from('profiles')
        .select('id, email, full_name, role')
        .eq('id', data.user.id)
        .single();

      if (profErr || !profile) {
        await client.auth.signOut();
        throw new Error('Không tìm thấy hồ sơ người dùng trong bảng profiles.');
      }
      if (profile.role !== 'teacher') {
        await client.auth.signOut();
        throw new Error('Tài khoản này không có quyền Teacher. Chỉ quản trị viên mới có thể cấp quyền Teacher trong Supabase.');
      }
      return profile;
    },

    async signOut() {
      if (this.isLive && client) {
        await client.auth.signOut();
      }
    },

    // ------------------------------------------------------------------------
    // FETCH ALL DATA
    // ------------------------------------------------------------------------
    async fetchAllData(includeUnpublished = false) {
      if (!this.isLive || !client) {
        const d = cloneSampleData();
        if (!includeUnpublished) {
          d.topics = d.topics.filter((t) => t.is_published);
          const pubIds = new Set(d.topics.map((t) => t.id));
          d.traffic_signs = d.traffic_signs.filter((s) => s.is_published && pubIds.has(s.topic_id));
          d.vocabulary = d.vocabulary.filter((v) => v.is_published && pubIds.has(v.topic_id));
          d.exercises = d.exercises.filter((e) => e.is_published && pubIds.has(e.topic_id));
        }
        return d;
      }

      const [tRes, sRes, vRes, eRes, iRes, mRes] = await Promise.all([
        client.from('topics').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('traffic_signs').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('vocabulary').select('*').order('created_at', { ascending: false }),
        client.from('exercises').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('exercise_items').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
        client.from('media_assets').select('*').order('created_at', { ascending: false })
      ]);

      if (tRes.error) throw tRes.error;
      if (sRes.error) throw sRes.error;
      if (vRes.error) throw vRes.error;
      if (eRes.error) throw eRes.error;
      if (iRes.error) throw iRes.error;

      return {
        topics: tRes.data || [],
        traffic_signs: sRes.data || [],
        vocabulary: vRes.data || [],
        exercises: eRes.data || [],
        exercise_items: iRes.data || [],
        media_assets: mRes.data || []
      };
    },

    // ------------------------------------------------------------------------
    // REALTIME SUBSCRIPTION
    // ------------------------------------------------------------------------
    subscribeRealtime(onChangeCallback) {
      if (!this.isLive || !client) return;
      if (realtimeChannel) {
        client.removeChannel(realtimeChannel);
      }
      realtimeChannel = client
        .channel('tsa-public-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'topics' }, onChangeCallback)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'traffic_signs' }, onChangeCallback)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'vocabulary' }, onChangeCallback)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'exercises' }, onChangeCallback)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'exercise_items' }, onChangeCallback)
        .subscribe();
    },

    // ------------------------------------------------------------------------
    // CRUD: TOPICS
    // ------------------------------------------------------------------------
    async upsertTopic(payload) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (payload.id) {
        const { data, error } = await client.from('topics').update(payload).eq('id', payload.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await client.from('topics').insert(payload).select().single();
      if (error) throw error;
      return data;
    },

    async deleteTopic(id) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error } = await client.from('topics').delete().eq('id', id);
      if (error) throw error;
    },

    // ------------------------------------------------------------------------
    // CRUD: TRAFFIC SIGNS
    // ------------------------------------------------------------------------
    async upsertSign(payload) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (payload.id) {
        const { data, error } = await client.from('traffic_signs').update(payload).eq('id', payload.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await client.from('traffic_signs').insert(payload).select().single();
      if (error) throw error;
      return data;
    },

    async deleteSign(id) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error } = await client.from('traffic_signs').delete().eq('id', id);
      if (error) throw error;
    },

    // ------------------------------------------------------------------------
    // CRUD: VOCABULARY
    // ------------------------------------------------------------------------
    async upsertVocab(payload) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (payload.id) {
        const { data, error } = await client.from('vocabulary').update(payload).eq('id', payload.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await client.from('vocabulary').insert(payload).select().single();
      if (error) throw error;
      return data;
    },

    async insertVocabBatch(rows) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { data, error } = await client.from('vocabulary').insert(rows).select();
      if (error) throw error;
      return data;
    },

    async deleteVocab(id) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error } = await client.from('vocabulary').delete().eq('id', id);
      if (error) throw error;
    },

    // ------------------------------------------------------------------------
    // CRUD: EXERCISES & ITEMS
    // ------------------------------------------------------------------------
    async upsertExercise(payload) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (payload.id) {
        const { data, error } = await client.from('exercises').update(payload).eq('id', payload.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await client.from('exercises').insert(payload).select().single();
      if (error) throw error;
      return data;
    },

    async deleteExercise(id) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error } = await client.from('exercises').delete().eq('id', id);
      if (error) throw error;
    },

    async upsertExerciseItem(payload) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (payload.id) {
        const { data, error } = await client.from('exercise_items').update(payload).eq('id', payload.id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await client.from('exercise_items').insert(payload).select().single();
      if (error) throw error;
      return data;
    },

    async insertExerciseItemsBatch(rows) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { data, error } = await client.from('exercise_items').insert(rows).select();
      if (error) throw error;
      return data;
    },

    async deleteExerciseItem(id) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error } = await client.from('exercise_items').delete().eq('id', id);
      if (error) throw error;
    },

    // ------------------------------------------------------------------------
    // STORAGE: IMAGE UPLOAD / REPLACE / DELETE
    // ------------------------------------------------------------------------
    async uploadImage(file, customName = '') {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
      if (!allowed.includes(file.type)) {
        throw new Error('Chỉ hỗ trợ định dạng ảnh PNG, JPG, JPEG hoặc WEBP.');
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Dung lượng ảnh tối đa là 5MB.');
      }

      const ext = file.name.split('.').pop().toLowerCase();
      const safeBase = (customName || file.name.replace(/\.[^/.]+$/, ''))
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-|-$/g, '') || 'sign';
      const uniqueName = `${safeBase}-${Date.now()}.${ext}`;
      const storagePath = `signs/${uniqueName}`;

      const { error: upErr } = await client.storage
        .from(this.bucket)
        .upload(storagePath, file, { cacheControl: '3600', upsert: false });

      if (upErr) throw upErr;

      const { data: urlData } = client.storage.from(this.bucket).getPublicUrl(storagePath);
      const publicUrl = urlData.publicUrl;

      const { data: asset, error: dbErr } = await client
        .from('media_assets')
        .insert({
          file_name: uniqueName,
          storage_path: storagePath,
          public_url: publicUrl,
          mime_type: file.type,
          file_size: file.size
        })
        .select()
        .single();

      if (dbErr) throw dbErr;
      return asset;
    },

    async replaceImage(asset, newFile) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      const { error: upErr } = await client.storage
        .from(this.bucket)
        .upload(asset.storage_path, newFile, { cacheControl: '60', upsert: true });
      if (upErr) throw upErr;

      const bustUrl = asset.public_url.split('?')[0] + '?v=' + Date.now();
      const { data, error } = await client
        .from('media_assets')
        .update({ public_url: bustUrl, file_size: newFile.size, mime_type: newFile.type })
        .eq('id', asset.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    async deleteImage(asset) {
      if (!this.isLive) throw new Error('PREVIEW_MODE');
      if (asset.storage_path && !asset.storage_path.startsWith('sample/')) {
        const { error: stErr } = await client.storage.from(this.bucket).remove([asset.storage_path]);
        if (stErr) throw stErr;
      }
      const { error: dbErr } = await client.from('media_assets').delete().eq('id', asset.id);
      if (dbErr) throw dbErr;
    }
  };

  window.TSAService = Service;
})();
