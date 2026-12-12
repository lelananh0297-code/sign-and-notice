/**
 * TRAFFIC SIGN ACADEMY - Built-in SVG Sign Generator & Preview Sample Data
 * Used only when Supabase is not yet configured (Preview Mode).
 */
(function () {
  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.trim());
  }

  const SIGN_SVGS = {
    pedestrian: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="60,10 112,102 8,102" fill="#FACC15" stroke="#DC2626" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="60" cy="44" r="6" fill="#1E293B"/>
      <path d="M60 52 L54 74 L44 92 M60 54 L69 72 L75 92 M50 62 L70 58" stroke="#1E293B" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M32 95 H88" stroke="#1E293B" stroke-width="3" stroke-dasharray="6 5"/>
    </svg>`),
    school: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="60,10 112,102 8,102" fill="#FACC15" stroke="#DC2626" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="51" cy="48" r="5" fill="#1E293B"/>
      <circle cx="70" cy="52" r="4.5" fill="#1E293B"/>
      <path d="M51 54 L47 75 L41 92 M51 56 L58 76 L61 92 M42 64 L60 60" stroke="#1E293B" stroke-width="4.5" stroke-linecap="round" fill="none"/>
      <path d="M70 58 L67 76 L63 92 M70 59 L76 76 L80 92" stroke="#1E293B" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>`),
    slippery: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="60,10 112,102 8,102" fill="#FACC15" stroke="#DC2626" stroke-width="8" stroke-linejoin="round"/>
      <rect x="44" y="42" width="32" height="16" rx="4" fill="#1E293B"/>
      <path d="M40 70 Q52 62 46 78 T52 92 M78 70 Q66 62 72 78 T66 92" stroke="#1E293B" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`),
    stop: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="37,8 83,8 112,37 112,83 83,112 37,112 8,83 8,37" fill="#DC2626" stroke="#FFFFFF" stroke-width="4"/>
      <text x="60" y="69" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-weight="900" font-size="26">STOP</text>
    </svg>`),
    no_entry: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="50" fill="#DC2626" stroke="#FFFFFF" stroke-width="3"/>
      <rect x="22" y="51" width="76" height="18" rx="3" fill="#FFFFFF"/>
    </svg>`),
    no_left: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="48" fill="#FFFFFF" stroke="#DC2626" stroke-width="10"/>
      <path d="M72 82 V50 H42 M52 40 L40 50 L52 60" stroke="#1E293B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <line x1="28" y1="28" x2="92" y2="92" stroke="#DC2626" stroke-width="9" stroke-linecap="round"/>
    </svg>`),
    turn_right: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="50" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M44 84 V52 H78 M67 40 L81 52 L67 64" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`),
    roundabout: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="50" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
      <circle cx="60" cy="60" r="22" stroke="#FFFFFF" stroke-width="7" stroke-dasharray="28 16" fill="none"/>
      <polygon points="60,28 69,38 56,42" fill="#FFFFFF"/>
      <polygon points="88,74 75,78 79,65" fill="#FFFFFF"/>
      <polygon points="32,74 41,62 47,76" fill="#FFFFFF"/>
    </svg>`),
    hospital: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect x="14" y="14" width="92" height="92" rx="12" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
      <text x="60" y="76" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-weight="900" font-size="54">H</text>
    </svg>`),
    parking: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect x="14" y="14" width="92" height="92" rx="12" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
      <text x="60" y="77" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-weight="900" font-size="56">P</text>
    </svg>`),
    zebra: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect x="10" y="18" width="100" height="84" rx="10" fill="#334155"/>
      <rect x="20" y="30" width="14" height="60" rx="2" fill="#FFFFFF"/>
      <rect x="42" y="30" width="14" height="60" rx="2" fill="#FFFFFF"/>
      <rect x="64" y="30" width="14" height="60" rx="2" fill="#FFFFFF"/>
      <rect x="86" y="30" width="14" height="60" rx="2" fill="#FFFFFF"/>
    </svg>`),
    helmet: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="50" fill="#10B981"/>
      <path d="M30 66 C30 40 50 28 66 28 C84 28 94 42 94 60 L94 68 L30 68 Z" fill="#FFFFFF"/>
      <rect x="34" y="68" width="52" height="8" rx="4" fill="#065F46"/>
      <path d="M44 76 L50 90 H64" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>
    </svg>`)
  };

  window.TSA_SAMPLE_DATA = {
    topics: [
      {
        id: 't-warning',
        title: 'Warning Signs',
        slug: 'warning-signs',
        description: 'Biển báo nguy hiểm: cảnh báo trước các tình huống nguy hiểm trên đường để người tham gia giao thông phòng tránh.',
        image_url: SIGN_SVGS.pedestrian,
        color_theme: 'amber',
        sort_order: 1,
        is_published: true
      },
      {
        id: 't-prohibition',
        title: 'Prohibition Signs',
        slug: 'prohibition-signs',
        description: 'Biển báo cấm: biểu thị các điều cấm mà người tham gia giao thông không được vi phạm.',
        image_url: SIGN_SVGS.stop,
        color_theme: 'red',
        sort_order: 2,
        is_published: true
      },
      {
        id: 't-mandatory',
        title: 'Mandatory Signs',
        slug: 'mandatory-signs',
        description: 'Biển hiệu lệnh: báo hiệu các hiệu lệnh phải thi hành theo đúng hướng dẫn.',
        image_url: SIGN_SVGS.turn_right,
        color_theme: 'blue',
        sort_order: 3,
        is_published: true
      },
      {
        id: 't-info',
        title: 'Information Signs',
        slug: 'information-signs',
        description: 'Biển chỉ dẫn: cung cấp thông tin về hướng đi, tiện ích và chỉ dẫn cần thiết trên đường.',
        image_url: SIGN_SVGS.parking,
        color_theme: 'emerald',
        sort_order: 4,
        is_published: true
      },
      {
        id: 't-road',
        title: 'Road Markings',
        slug: 'road-markings',
        description: 'Vạch kẻ đường: quy định vị trí, làn đường, vạch qua đường cho người đi bộ và hướng di chuyển.',
        image_url: SIGN_SVGS.zebra,
        color_theme: 'slate',
        sort_order: 5,
        is_published: true
      },
      {
        id: 't-safety',
        title: 'Traffic Safety',
        slug: 'traffic-safety',
        description: 'An toàn giao thông: từ vựng và quy tắc cơ bản giúp học sinh THCS tham gia giao thông an toàn.',
        image_url: SIGN_SVGS.helmet,
        color_theme: 'teal',
        sort_order: 6,
        is_published: true
      }
    ],
    traffic_signs: [
      { id: 's-1', topic_id: 't-warning', name_en: 'Pedestrian Crossing Ahead', name_vi: 'Báo hiệu người đi bộ cắt ngang', sign_code: 'W.224', description: 'Tam giác viền đỏ nền vàng cảnh báo sắp tới vạch qua đường dành cho người đi bộ.', safety_rule: 'Giảm tốc độ và nhường đường cho người đi bộ.', image_url: SIGN_SVGS.pedestrian, is_published: true, sort_order: 1 },
      { id: 's-2', topic_id: 't-warning', name_en: 'School Zone Ahead', name_vi: 'Cảnh báo khu vực trường học', sign_code: 'W.225', description: 'Cảnh báo có trẻ em hoặc học sinh thường xuyên qua đường gần trường học.', safety_rule: 'Đi chậm dưới tốc độ quy định và quan sát kỹ hai bên.', image_url: SIGN_SVGS.school, is_published: true, sort_order: 2 },
      { id: 's-3', topic_id: 't-warning', name_en: 'Slippery Road', name_vi: 'Đường trơn trượt', sign_code: 'W.222a', description: 'Cảnh báo đoạn đường phía trước có thể trơn trượt khi trời mưa hoặc có dầu.', safety_rule: 'Không phanh gấp và giữ khoảng cách an toàn.', image_url: SIGN_SVGS.slippery, is_published: true, sort_order: 3 },
      { id: 's-4', topic_id: 't-prohibition', name_en: 'Stop Sign', name_vi: 'Biển báo Dừng lại', sign_code: 'R.122', description: 'Biển hình bát giác màu đỏ có chữ STOP màu trắng.', safety_rule: 'Bắt buộc dừng xe hoàn toàn trước vạch dừng và quan sát.', image_url: SIGN_SVGS.stop, is_published: true, sort_order: 1 },
      { id: 's-5', topic_id: 't-prohibition', name_en: 'No Entry', name_vi: 'Cấm đi ngược chiều', sign_code: 'P.102', description: 'Hình tròn màu đỏ có gạch ngang màu trắng ở giữa.', safety_rule: 'Không được phép đi vào đoạn đường đặt biển này.', image_url: SIGN_SVGS.no_entry, is_published: true, sort_order: 2 },
      { id: 's-6', topic_id: 't-prohibition', name_en: 'No Left Turn', name_vi: 'Cấm rẽ trái', sign_code: 'P.123a', description: 'Hình tròn viền đỏ có mũi tên rẽ trái bị gạch chéo.', safety_rule: 'Cấm các phương tiện rẽ sang trái tại nút giao.', image_url: SIGN_SVGS.no_left, is_published: true, sort_order: 3 },
      { id: 's-7', topic_id: 't-mandatory', name_en: 'Turn Right Only', name_vi: 'Chỉ được rẽ phải', sign_code: 'R.301b', description: 'Hình tròn nền xanh dương có mũi tên trắng chỉ sang phải.', safety_rule: 'Bắt buộc rẽ phải theo hướng mũi tên.', image_url: SIGN_SVGS.turn_right, is_published: true, sort_order: 1 },
      { id: 's-8', topic_id: 't-mandatory', name_en: 'Roundabout', name_vi: 'Nơi giao nhau chạy theo vòng xuyến', sign_code: 'R.303', description: 'Hình tròn nền xanh dương có 3 mũi tên trắng tạo thành vòng tròn.', safety_rule: 'Các xe phải đi vòng quanh đảo an toàn theo chiều ngược kim đồng hồ.', image_url: SIGN_SVGS.roundabout, is_published: true, sort_order: 2 },
      { id: 's-9', topic_id: 't-info', name_en: 'Hospital Ahead', name_vi: 'Bệnh viện phía trước', sign_code: 'I.423', description: 'Biển hình chữ nhật nền xanh dương có chữ H màu trắng.', safety_rule: 'Hạn chế bấm còi và giữ trật tự khi đi qua khu vực bệnh viện.', image_url: SIGN_SVGS.hospital, is_published: true, sort_order: 1 },
      { id: 's-10', topic_id: 't-info', name_en: 'Parking Area', name_vi: 'Nơi đỗ xe', sign_code: 'I.408', description: 'Biển hình vuông nền xanh dương có chữ P màu trắng.', safety_rule: 'Chỉ dẫn khu vực được phép dừng và đỗ xe đúng quy định.', image_url: SIGN_SVGS.parking, is_published: true, sort_order: 2 },
      { id: 's-11', topic_id: 't-road', name_en: 'Zebra Crossing', name_vi: 'Vạch kẻ đường cho người đi bộ', sign_code: 'RM.01', description: 'Các vạch trắng song song kẻ ngang mặt đường.', safety_rule: 'Người đi bộ chỉ qua đường tại vạch này khi an toàn.', image_url: SIGN_SVGS.zebra, is_published: true, sort_order: 1 },
      { id: 's-12', topic_id: 't-safety', name_en: 'Wear a Helmet', name_vi: 'Đội mũ bảo hiểm', sign_code: 'TS.01', description: 'Quy tắc bắt buộc khi đi xe máy, xe đạp điện.', safety_rule: 'Luôn cài quai mũ bảo hiểm đúng cách trước khi di chuyển.', image_url: SIGN_SVGS.helmet, is_published: true, sort_order: 1 }
    ],
    vocabulary: [
      { id: 'v-1', topic_id: 't-warning', word: 'pedestrian', meaning_vi: 'người đi bộ', ipa: '/pəˈdestriən/', word_type: 'noun', example_sentence: 'Drivers must slow down for pedestrians at the crosswalk.', image_url: SIGN_SVGS.pedestrian, audio_url: '', is_published: true },
      { id: 'v-2', topic_id: 't-warning', word: 'school zone', meaning_vi: 'khu vực trường học', ipa: '/skuːl zəʊn/', word_type: 'noun phrase', example_sentence: 'Drive slowly when entering a school zone.', image_url: SIGN_SVGS.school, audio_url: '', is_published: true },
      { id: 'v-3', topic_id: 't-warning', word: 'slippery', meaning_vi: 'trơn trượt', ipa: '/ˈslɪpəri/', word_type: 'adjective', example_sentence: 'Be careful because the road is slippery after the rain.', image_url: SIGN_SVGS.slippery, audio_url: '', is_published: true },
      { id: 'v-4', topic_id: 't-prohibition', word: 'prohibit', meaning_vi: 'cấm, ngăn cấm', ipa: '/prəˈhɪbɪt/', word_type: 'verb', example_sentence: 'This red sign prohibits vehicles from entering.', image_url: SIGN_SVGS.no_entry, audio_url: '', is_published: true },
      { id: 'v-5', topic_id: 't-prohibition', word: 'no entry', meaning_vi: 'cấm đi vào', ipa: '/nəʊ ˈentri/', word_type: 'noun phrase', example_sentence: 'Do not drive past the No Entry sign.', image_url: SIGN_SVGS.no_entry, audio_url: '', is_published: true },
      { id: 'v-6', topic_id: 't-prohibition', word: 'no left turn', meaning_vi: 'cấm rẽ trái', ipa: '/nəʊ left tɜːrn/', word_type: 'noun phrase', example_sentence: 'The No Left Turn sign is placed before the junction.', image_url: SIGN_SVGS.no_left, audio_url: '', is_published: true },
      { id: 'v-7', topic_id: 't-mandatory', word: 'mandatory', meaning_vi: 'bắt buộc, hiệu lệnh', ipa: '/ˈmændətɔːri/', word_type: 'adjective', example_sentence: 'Blue circular signs show mandatory instructions.', image_url: SIGN_SVGS.turn_right, audio_url: '', is_published: true },
      { id: 'v-8', topic_id: 't-mandatory', word: 'roundabout', meaning_vi: 'bùng binh, vòng xuyến', ipa: '/ˈraʊndəbaʊt/', word_type: 'noun', example_sentence: 'Turn right after you exit the roundabout.', image_url: SIGN_SVGS.roundabout, audio_url: '', is_published: true },
      { id: 'v-9', topic_id: 't-info', word: 'parking area', meaning_vi: 'khu vực đỗ xe', ipa: '/ˈpɑːrkɪŋ ˈeəriə/', word_type: 'noun phrase', example_sentence: 'The blue P sign points to the nearest parking area.', image_url: SIGN_SVGS.parking, audio_url: '', is_published: true },
      { id: 'v-10', topic_id: 't-road', word: 'zebra crossing', meaning_vi: 'vạch qua đường cho người đi bộ', ipa: '/ˈziːbrə ˈkrɒsɪŋ/', word_type: 'noun phrase', example_sentence: 'Always use the zebra crossing to cross the street safely.', image_url: SIGN_SVGS.zebra, audio_url: '', is_published: true },
      { id: 'v-11', topic_id: 't-safety', word: 'helmet', meaning_vi: 'mũ bảo hiểm', ipa: '/ˈhelmɪt/', word_type: 'noun', example_sentence: 'You must wear a helmet when riding an electric bike.', image_url: SIGN_SVGS.helmet, audio_url: '', is_published: true },
      { id: 'v-12', topic_id: 't-safety', word: 'stop', meaning_vi: 'dừng lại', ipa: '/stɒp/', word_type: 'verb', example_sentence: 'Every car must stop at the red octagonal sign.', image_url: SIGN_SVGS.stop, audio_url: '', is_published: true }
    ],
    exercises: [
      { id: 'ex-1', topic_id: 't-prohibition', title: 'Prohibition & Warning Quiz', description: 'Chọn đáp án đúng nhất về ý nghĩa các biển báo cấm và cảnh báo.', exercise_type: 'multiple_choice', is_published: true, sort_order: 1 },
      { id: 'ex-2', topic_id: 't-safety', title: 'Traffic Safety Fill in the Blank', description: 'Chọn hoặc kéo từ thích hợp từ ngân hàng từ để hoàn thành câu.', exercise_type: 'fill_blank', is_published: true, sort_order: 2 },
      { id: 'ex-3', topic_id: 't-warning', title: 'Vocabulary Matching Challenge', description: 'Nối từ vựng tiếng Anh với nghĩa tiếng Việt tương ứng.', exercise_type: 'matching', is_published: true, sort_order: 3 },
      { id: 'ex-4', topic_id: 't-mandatory', title: 'Traffic Sign Image Recognition', description: 'Nhìn hình ảnh biển báo và chọn tên tiếng Anh chính xác.', exercise_type: 'image_quiz', is_published: true, sort_order: 4 },
      { id: 'ex-5', topic_id: 't-safety', title: 'Road Rules: True or False?', description: 'Xác định các phát biểu về luật giao thông là Đúng hay Sai.', exercise_type: 'true_false', is_published: true, sort_order: 5 }
    ],
    exercise_items: [
      { id: 'ei-1', exercise_id: 'ex-1', question_text: 'What shape and color are most Warning Signs?', image_url: SIGN_SVGS.pedestrian, options_json: { options: ['Red octagon', 'Yellow triangle with red border', 'Blue circle', 'Green rectangle'] }, correct_answer: 'Yellow triangle with red border', explanation: 'Biển báo nguy hiểm thường có hình tam giác đều, viền đỏ và nền vàng.', sort_order: 1 },
      { id: 'ei-2', exercise_id: 'ex-1', question_text: 'What must a driver do when seeing a STOP sign?', image_url: SIGN_SVGS.stop, options_json: { options: ['Speed up quickly', 'Honk the horn', 'Come to a complete stop', 'Turn left immediately'] }, correct_answer: 'Come to a complete stop', explanation: 'Biển STOP yêu cầu tất cả phương tiện phải dừng lại hoàn toàn trước vạch dừng.', sort_order: 2 },
      { id: 'ei-3', exercise_id: 'ex-2', question_text: 'Always wear a ____ when riding a motorbike or electric bicycle.', image_url: SIGN_SVGS.helmet, options_json: { word_bank: ['helmet', 'pedestrian', 'roundabout', 'parking'] }, correct_answer: 'helmet', explanation: '"Helmet" nghĩa là mũ bảo hiểm.', sort_order: 1 },
      { id: 'ei-4', exercise_id: 'ex-2', question_text: 'Students should cross the street at the ____.', image_url: SIGN_SVGS.zebra, options_json: { word_bank: ['slippery', 'zebra crossing', 'prohibit', 'hospital'] }, correct_answer: 'zebra crossing', explanation: '"Zebra crossing" là vạch kẻ đường dành cho người đi bộ.', sort_order: 2 },
      { id: 'ei-5', exercise_id: 'ex-3', question_text: 'Match each English traffic term with its Vietnamese meaning.', image_url: '', options_json: { pairs: [{ left: 'pedestrian', right: 'người đi bộ' }, { left: 'roundabout', right: 'vòng xuyến' }, { left: 'slippery', right: 'trơn trượt' }, { left: 'helmet', right: 'mũ bảo hiểm' }] }, correct_answer: 'matched', explanation: 'Hoàn thành ghép cặp 4 từ vựng giao thông.', sort_order: 1 },
      { id: 'ei-6', exercise_id: 'ex-4', question_text: 'What does this traffic sign mean?', image_url: SIGN_SVGS.turn_right, options_json: { options: ['No Right Turn', 'Turn Right Only', 'Hospital Ahead', 'Slippery Road'] }, correct_answer: 'Turn Right Only', explanation: 'Biển hiệu lệnh nền xanh dương hình tròn với mũi tên trắng chỉ sang phải nghĩa là Chỉ được rẽ phải.', sort_order: 1 },
      { id: 'ei-7', exercise_id: 'ex-4', question_text: 'Identify this prohibition sign:', image_url: SIGN_SVGS.no_entry, options_json: { options: ['Parking Area', 'Roundabout', 'No Entry', 'School Zone Ahead'] }, correct_answer: 'No Entry', explanation: 'Hình tròn đỏ có gạch ngang trắng ở giữa là biển Cấm đi ngược chiều (No Entry).', sort_order: 2 },
      { id: 'ei-8', exercise_id: 'ex-5', question_text: 'A blue circular sign with white symbols is a Mandatory Sign.', image_url: SIGN_SVGS.roundabout, options_json: { options: ['True', 'False'] }, correct_answer: 'True', explanation: 'Đúng! Biển hình tròn nền xanh dương là biển hiệu lệnh (Mandatory Sign).', sort_order: 1 },
      { id: 'ei-9', exercise_id: 'ex-5', question_text: 'You are allowed to drive against the No Entry sign if the road is empty.', image_url: SIGN_SVGS.no_entry, options_json: { options: ['True', 'False'] }, correct_answer: 'False', explanation: 'Sai! Biển cấm đi ngược chiều (No Entry) cấm tuyệt đối mọi phương tiện đi vào.', sort_order: 2 }
    ],
    media_assets: Object.entries(SIGN_SVGS).map(([key, url], idx) => ({
      id: 'm-' + (idx + 1),
      file_name: key + '.svg',
      storage_path: 'sample/' + key + '.svg',
      public_url: url,
      mime_type: 'image/svg+xml',
      file_size: 1024,
      created_at: new Date().toISOString()
    }))
  };
})();
