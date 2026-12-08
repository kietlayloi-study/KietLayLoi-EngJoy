(function (global) {
  'use strict';

  const TOPICS = [
    {
      id: 'travel',
      title: 'Du lịch & Sân bay',
      subtitle: 'Hành trang giao tiếp tự tin mọi chuyến đi',
      icon: '✈️',
      color: '#3B82F6',
      bgLight: '#EFF6FF',
      recommendedLevel: 'beginner'
    },
    {
      id: 'daily',
      title: 'Giao tiếp hàng ngày',
      subtitle: 'Mẫu câu tự nhiên dùng mỗi ngày với bạn bè',
      icon: '💬',
      color: '#10B981',
      bgLight: '#ECFDF5',
      recommendedLevel: 'beginner'
    },
    {
      id: 'food',
      title: 'Ẩm thực & Nhà hàng',
      subtitle: 'Gọi món, khen ngon và khám phá hương vị',
      icon: '🍜',
      color: '#F59E0B',
      bgLight: '#FFFBEB',
      recommendedLevel: 'beginner'
    },
    {
      id: 'work',
      title: 'Công việc & Công sở',
      subtitle: 'Họp hành, email và phối hợp đồng nghiệp',
      icon: '💼',
      color: '#8B5CF6',
      bgLight: '#F5F3FF',
      recommendedLevel: 'intermediate'
    },
    {
      id: 'tech',
      title: 'Công nghệ & IT',
      subtitle: 'Thuật ngữ công nghệ, sản phẩm và làm việc số',
      icon: '💻',
      color: '#06B6D4',
      bgLight: '#ECFEFF',
      recommendedLevel: 'intermediate'
    },
    {
      id: 'health',
      title: 'Sức khỏe & Lối sống',
      subtitle: 'Thói quen lành mạnh, tập luyện và nghỉ ngơi',
      icon: '🌿',
      color: '#EC4899',
      bgLight: '#FDF2F8',
      recommendedLevel: 'advanced'
    }
  ];

  const VOCABULARY = [
    // --- TRAVEL (10) ---
    {
      id: 'tr_1',
      topicId: 'travel',
      en: 'boarding pass',
      ipa: '/ˈbɔːrdɪŋ pæs/',
      pos: 'noun',
      vi: 'thẻ lên máy bay',
      example: 'Please show your boarding pass at the gate.',
      exampleVi: 'Vui lòng xuất trình thẻ lên máy bay tại cửa khởi hành.',
      cloze: 'Please show your _____ at the gate.',
      level: 'beginner'
    },
    {
      id: 'tr_2',
      topicId: 'travel',
      en: 'itinerary',
      ipa: '/aɪˈtɪnəreri/',
      pos: 'noun',
      vi: 'lịch trình chuyến đi',
      example: 'We planned a detailed itinerary for our trip to Kyoto.',
      exampleVi: 'Chúng tôi đã lên một lịch trình chi tiết cho chuyến đi Kyoto.',
      cloze: 'We planned a detailed _____ for our trip to Kyoto.',
      level: 'intermediate'
    },
    {
      id: 'tr_3',
      topicId: 'travel',
      en: 'accommodation',
      ipa: '/əˌkɒməˈdeɪʃn/',
      pos: 'noun',
      vi: 'chỗ ở, nơi lưu trú',
      example: 'Did you book your accommodation near the city center?',
      exampleVi: 'Bạn đã đặt chỗ ở gần trung tâm thành phố chưa?',
      cloze: 'Did you book your _____ near the city center?',
      level: 'intermediate'
    },
    {
      id: 'tr_4',
      topicId: 'travel',
      en: 'luggage',
      ipa: '/ˈlʌɡɪdʒ/',
      pos: 'noun',
      vi: 'hành lý',
      example: 'You can pick up your luggage at carousel number three.',
      exampleVi: 'Bạn có thể nhận hành lý tại băng chuyền số ba.',
      cloze: 'You can pick up your _____ at carousel number three.',
      level: 'beginner'
    },
    {
      id: 'tr_5',
      topicId: 'travel',
      en: 'check in',
      ipa: '/tʃek ɪn/',
      pos: 'verb',
      vi: 'làm thủ tục nhận phòng / bay',
      example: 'We need to check in at the hotel before 2 PM.',
      exampleVi: 'Chúng ta cần làm thủ tục nhận phòng trước 2 giờ chiều.',
      cloze: 'We need to _____ at the hotel before 2 PM.',
      level: 'beginner'
    },
    {
      id: 'tr_6',
      topicId: 'travel',
      en: 'departure',
      ipa: '/dɪˈpɑːrtʃər/',
      pos: 'noun',
      vi: 'giờ / sự khởi hành',
      example: 'Our departure time was delayed by thirty minutes.',
      exampleVi: 'Giờ khởi hành của chúng tôi bị hoãn lại 30 phút.',
      cloze: 'Our _____ time was delayed by thirty minutes.',
      level: 'intermediate'
    },
    {
      id: 'tr_7',
      topicId: 'travel',
      en: 'currency exchange',
      ipa: '/ˈkɜːrənsi ɪksˈtʃeɪndʒ/',
      pos: 'noun',
      vi: 'quầy đổi ngoại tệ',
      example: 'There is a currency exchange counter next to the exit.',
      exampleVi: 'Có một quầy đổi ngoại tệ ngay cạnh lối ra.',
      cloze: 'There is a _____ counter next to the exit.',
      level: 'beginner'
    },
    {
      id: 'tr_8',
      topicId: 'travel',
      en: 'sightseeing',
      ipa: '/ˈsaɪtsiːɪŋ/',
      pos: 'noun',
      vi: 'việc tham quan ngắm cảnh',
      example: 'We spent the whole afternoon sightseeing in the old town.',
      exampleVi: 'Chúng tôi dành cả buổi chiều tham quan phố cổ.',
      cloze: 'We spent the whole afternoon _____ in the old town.',
      level: 'beginner'
    },
    {
      id: 'tr_9',
      topicId: 'travel',
      en: 'customs',
      ipa: '/ˈkʌstəmz/',
      pos: 'noun',
      vi: 'hải quan',
      example: 'Passengers must go through customs after landing.',
      exampleVi: 'Hành khách phải đi qua cửa hải quan sau khi hạ cánh.',
      cloze: 'Passengers must go through _____ after landing.',
      level: 'intermediate'
    },
    {
      id: 'tr_10',
      topicId: 'travel',
      en: 'layover',
      ipa: '/ˈleɪoʊvər/',
      pos: 'noun',
      vi: 'thời gian quá cảnh',
      example: 'I have a two-hour layover in Singapore before flying to Tokyo.',
      exampleVi: 'Tôi có hai tiếng quá cảnh ở Singapore trước khi bay tới Tokyo.',
      cloze: 'I have a two-hour _____ in Singapore before flying to Tokyo.',
      level: 'advanced'
    },

    // --- DAILY CONVERSATION (10) ---
    {
      id: 'da_1',
      topicId: 'daily',
      en: 'catch up',
      ipa: '/kætʃ ʌp/',
      pos: 'verb',
      vi: 'hàn huyên, cập nhật tin tức với nhau',
      example: 'Let us grab coffee soon and catch up!',
      exampleVi: 'Hôm nào tụi mình đi cà phê và trò chuyện cập nhật tình hình nhé!',
      cloze: 'Let us grab coffee soon and _____!',
      level: 'beginner'
    },
    {
      id: 'da_2',
      topicId: 'daily',
      en: 'sounds great',
      ipa: '/saʊndz ɡreɪt/',
      pos: 'phrase',
      vi: 'nghe tuyệt đấy',
      example: 'Dinner at seven tonight? That sounds great!',
      exampleVi: 'Tối nay ăn tối lúc 7 giờ nhé? Nghe tuyệt đấy!',
      cloze: 'Dinner at seven tonight? That _____!',
      level: 'beginner'
    },
    {
      id: 'da_3',
      topicId: 'daily',
      en: 'no worries',
      ipa: '/noʊ ˈwɜːriz/',
      pos: 'phrase',
      vi: 'không sao đâu, đừng bận tâm',
      example: 'Sorry I am five minutes late! — No worries at all.',
      exampleVi: 'Xin lỗi mình đến trễ 5 phút! — Không sao đâu mà.',
      cloze: 'Sorry I am five minutes late! — _____ at all.',
      level: 'beginner'
    },
    {
      id: 'da_4',
      topicId: 'daily',
      en: 'figure out',
      ipa: '/ˈfɪɡjər aʊt/',
      pos: 'verb',
      vi: 'tìm ra cách, hiểu ra',
      example: 'I finally managed to figure out how this app works.',
      exampleVi: 'Cuối cùng tôi cũng hiểu ra cách ứng dụng này hoạt động.',
      cloze: 'I finally managed to _____ how this app works.',
      level: 'intermediate'
    },
    {
      id: 'da_5',
      topicId: 'daily',
      en: 'make up my mind',
      ipa: '/meɪk ʌp maɪ maɪnd/',
      pos: 'phrase',
      vi: 'đưa ra quyết định',
      example: 'Both jackets look nice, so I cannot make up my mind.',
      exampleVi: 'Cả hai chiếc áo đều đẹp nên tôi chưa quyết định được.',
      cloze: 'Both jackets look nice, so I cannot _____.',
      level: 'intermediate'
    },
    {
      id: 'da_6',
      topicId: 'daily',
      en: 'hang out',
      ipa: '/hæŋ aʊt/',
      pos: 'verb',
      vi: 'đi chơi, tụ tập thư giãn',
      example: 'We usually hang out at the park on Sunday mornings.',
      exampleVi: 'Chúng tôi thường tụ tập thư giãn ở công viên sáng Chủ nhật.',
      cloze: 'We usually _____ at the park on Sunday mornings.',
      level: 'beginner'
    },
    {
      id: 'da_7',
      topicId: 'daily',
      en: 'by the way',
      ipa: '/baɪ ðə weɪ/',
      pos: 'phrase',
      vi: 'nhân tiện đây, à mà này',
      example: 'By the way, did you finish reading that book?',
      exampleVi: 'À nhân tiện, bạn đã đọc xong cuốn sách đó chưa?',
      cloze: '_____, did you finish reading that book?',
      level: 'beginner'
    },
    {
      id: 'da_8',
      topicId: 'daily',
      en: 'keep in touch',
      ipa: '/kiːp ɪn tʌtʃ/',
      pos: 'phrase',
      vi: 'giữ liên lạc',
      example: 'Even after moving away, we always keep in touch.',
      exampleVi: 'Ngay cả sau khi chuyển đi xa, chúng tôi vẫn luôn giữ liên lạc.',
      cloze: 'Even after moving away, we always _____.',
      level: 'beginner'
    },
    {
      id: 'da_9',
      topicId: 'daily',
      en: 'grateful',
      ipa: '/ˈɡreɪtfl/',
      pos: 'adj',
      vi: 'biết ơn, trân trọng',
      example: 'I am really grateful for your kind support.',
      exampleVi: 'Tôi thực sự biết ơn sự hỗ trợ tử tế của bạn.',
      cloze: 'I am really _____ for your kind support.',
      level: 'intermediate'
    },
    {
      id: 'da_10',
      topicId: 'daily',
      en: 'in the mood for',
      ipa: '/ɪn ðə muːd fɔːr/',
      pos: 'phrase',
      vi: 'đang có hứng thú với',
      example: 'I am in the mood for a warm cup of matcha tea.',
      exampleVi: 'Tôi đang thèm một tách trà matcha ấm.',
      cloze: 'I am _____ a warm cup of matcha tea.',
      level: 'intermediate'
    },

    // --- FOOD & DINING (10) ---
    {
      id: 'fo_1',
      topicId: 'food',
      en: 'appetizer',
      ipa: '/ˈæpɪtaɪzər/',
      pos: 'noun',
      vi: 'món khai vị',
      example: 'We ordered spring rolls as an appetizer.',
      exampleVi: 'Chúng tôi gọi gỏi cuốn làm món khai vị.',
      cloze: 'We ordered spring rolls as an _____.',
      level: 'beginner'
    },
    {
      id: 'fo_2',
      topicId: 'food',
      en: 'bill, please',
      ipa: '/bɪl pliːz/',
      pos: 'phrase',
      vi: 'làm ơn cho tính tiền',
      example: 'Excuse me, could we have the bill, please?',
      exampleVi: 'Xin lỗi, cho chúng tôi xin hóa đơn tính tiền ạ?',
      cloze: 'Excuse me, could we have the _____?',
      level: 'beginner'
    },
    {
      id: 'fo_3',
      topicId: 'food',
      en: 'spicy',
      ipa: '/ˈspaɪsi/',
      pos: 'adj',
      vi: 'cay (vị cay)',
      example: 'Can you make this noodle soup less spicy?',
      exampleVi: 'Bạn có thể nấu món bún này ít cay hơn được không?',
      cloze: 'Can you make this noodle soup less _____?',
      level: 'beginner'
    },
    {
      id: 'fo_4',
      topicId: 'food',
      en: 'reservation',
      ipa: '/ˌrezərˈveɪʃn/',
      pos: 'noun',
      vi: 'đặt bàn / đặt chỗ trước',
      example: 'I made a dinner reservation for four people at seven.',
      exampleVi: 'Tôi đã đặt bàn ăn tối cho bốn người lúc 7 giờ.',
      cloze: 'I made a dinner _____ for four people at seven.',
      level: 'intermediate'
    },
    {
      id: 'fo_5',
      topicId: 'food',
      en: 'vegetarian',
      ipa: '/ˌvedʒəˈteriən/',
      pos: 'adj',
      vi: 'chay / người ăn chay',
      example: 'Do you have any vegetarian options on the menu?',
      exampleVi: 'Nhà hàng mình có món chay nào trong thực đơn không ạ?',
      cloze: 'Do you have any _____ options on the menu?',
      level: 'beginner'
    },
    {
      id: 'fo_6',
      topicId: 'food',
      en: 'beverage',
      ipa: '/ˈbevərɪdʒ/',
      pos: 'noun',
      vi: 'đồ uống, thức uống',
      example: 'Would you like a cold beverage with your meal?',
      exampleVi: 'Bạn có muốn dùng thêm đồ uống mát cùng bữa ăn không?',
      cloze: 'Would you like a cold _____ with your meal?',
      level: 'intermediate'
    },
    {
      id: 'fo_7',
      topicId: 'food',
      en: 'takeaway',
      ipa: '/ˈteɪkəweɪ/',
      pos: 'noun',
      vi: 'đồ ăn mang đi',
      example: 'I am in a hurry, so I will get a takeaway coffee.',
      exampleVi: 'Tôi đang vội nên sẽ mua một ly cà phê mang đi.',
      cloze: 'I am in a hurry, so I will get a _____ coffee.',
      level: 'beginner'
    },
    {
      id: 'fo_8',
      topicId: 'food',
      en: 'specialty',
      ipa: '/ˈspeʃəlti/',
      pos: 'noun',
      vi: 'món đặc sản',
      example: 'Grilled salmon is the chef’s specialty here.',
      exampleVi: 'Cá hồi nướng là món đặc sản của đầu bếp ở đây.',
      cloze: 'Grilled salmon is the chef’s _____ here.',
      level: 'intermediate'
    },
    {
      id: 'fo_9',
      topicId: 'food',
      en: 'allergic to',
      ipa: '/əˈlɜːrdʒɪk tuː/',
      pos: 'adj',
      vi: 'bị dị ứng với',
      example: 'I am allergic to peanuts, so please leave them out.',
      exampleVi: 'Tôi bị dị ứng đậu phộng nên vui lòng đừng cho vào món ăn.',
      cloze: 'I am _____ peanuts, so please leave them out.',
      level: 'intermediate'
    },
    {
      id: 'fo_10',
      topicId: 'food',
      en: 'mouth-watering',
      ipa: '/ˈmaʊθ wɔːtərɪŋ/',
      pos: 'adj',
      vi: 'ngon chảy nước miếng, hấp dẫn',
      example: 'The aroma from the bakery was truly mouth-watering.',
      exampleVi: 'Mùi thơm từ tiệm bánh thật sự hấp dẫn khó cưỡng.',
      cloze: 'The aroma from the bakery was truly _____.',
      level: 'advanced'
    },

    // --- WORK & OFFICE (10) ---
    {
      id: 'wo_1',
      topicId: 'work',
      en: 'deadline',
      ipa: '/ˈdedlaɪn/',
      pos: 'noun',
      vi: 'hạn chót hoàn thành',
      example: 'We need to submit the report before Friday’s deadline.',
      exampleVi: 'Chúng ta cần nộp báo cáo trước hạn chót thứ Sáu.',
      cloze: 'We need to submit the report before Friday’s _____.',
      level: 'beginner'
    },
    {
      id: 'wo_2',
      topicId: 'work',
      en: 'agenda',
      ipa: '/əˈdʒendə/',
      pos: 'noun',
      vi: 'chương trình, nội dung cuộc họp',
      example: 'Let us review the meeting agenda before we begin.',
      exampleVi: 'Hãy cùng xem lại nội dung cuộc họp trước khi bắt đầu.',
      cloze: 'Let us review the meeting _____ before we begin.',
      level: 'intermediate'
    },
    {
      id: 'wo_3',
      topicId: 'work',
      en: 'collaborate',
      ipa: '/kəˈlæbəreɪt/',
      pos: 'verb',
      vi: 'hợp tác, cộng tác',
      example: 'Our design and engineering teams collaborate closely.',
      exampleVi: 'Đội thiết kế và đội kỹ thuật của chúng tôi phối hợp rất chặt chẽ.',
      cloze: 'Our design and engineering teams _____ closely.',
      level: 'intermediate'
    },
    {
      id: 'wo_4',
      topicId: 'work',
      en: 'follow up',
      ipa: '/ˈfɑːloʊ ʌp/',
      pos: 'verb',
      vi: 'theo dõi tiếp, nhắc lại sau',
      example: 'I will follow up with the client tomorrow morning.',
      exampleVi: 'Tôi sẽ liên hệ theo dõi tiếp với khách hàng vào sáng mai.',
      cloze: 'I will _____ with the client tomorrow morning.',
      level: 'intermediate'
    },
    {
      id: 'wo_5',
      topicId: 'work',
      en: 'feedback',
      ipa: '/ˈfiːdbæk/',
      pos: 'noun',
      vi: 'phản hồi, góp ý',
      example: 'Thank you for your constructive feedback on the presentation.',
      exampleVi: 'Cảm ơn những góp ý mang tính xây dựng của bạn cho bài thuyết trình.',
      cloze: 'Thank you for your constructive _____ on the presentation.',
      level: 'beginner'
    },
    {
      id: 'wo_6',
      topicId: 'work',
      en: 'prioritize',
      ipa: '/praɪˈɔːrətaɪz/',
      pos: 'verb',
      vi: 'ưu tiên',
      example: 'It helps to prioritize urgent tasks at the start of the day.',
      exampleVi: 'Ưu tiên các việc khẩn cấp vào đầu ngày sẽ rất hữu ích.',
      cloze: 'It helps to _____ urgent tasks at the start of the day.',
      level: 'intermediate'
    },
    {
      id: 'wo_7',
      topicId: 'work',
      en: 'reschedule',
      ipa: '/ˌriːˈskedʒuːl/',
      pos: 'verb',
      vi: 'dời lịch, sắp xếp lại lịch',
      example: 'Could we reschedule our call to 3 PM?',
      exampleVi: 'Chúng ta có thể dời cuộc gọi sang 3 giờ chiều được không?',
      cloze: 'Could we _____ our call to 3 PM?',
      level: 'intermediate'
    },
    {
      id: 'wo_8',
      topicId: 'work',
      en: 'milestone',
      ipa: '/ˈmaɪlstoʊn/',
      pos: 'noun',
      vi: 'cột mốc quan trọng',
      example: 'Launching version 1.0 was a major milestone for the team.',
      exampleVi: 'Ra mắt phiên bản 1.0 là một cột mốc lớn của cả đội.',
      cloze: 'Launching version 1.0 was a major _____ for the team.',
      level: 'intermediate'
    },
    {
      id: 'wo_9',
      topicId: 'work',
      en: 'streamline',
      ipa: '/ˈstriːmlaɪn/',
      pos: 'verb',
      vi: 'tinh gọn, tối ưu quy trình',
      example: 'The new tool helped us streamline our approval process.',
      exampleVi: 'Công cụ mới giúp chúng tôi tinh gọn quy trình phê duyệt.',
      cloze: 'The new tool helped us _____ our approval process.',
      level: 'advanced'
    },
    {
      id: 'wo_10',
      topicId: 'work',
      en: 'brainstorm',
      ipa: '/ˈbreɪnstɔːrm/',
      pos: 'verb',
      vi: 'động não, cùng nghĩ ý tưởng',
      example: 'Let us brainstorm fresh ideas for the autumn campaign.',
      exampleVi: 'Hãy cùng nhau nghĩ những ý tưởng mới mẻ cho chiến dịch mùa thu.',
      cloze: 'Let us _____ fresh ideas for the autumn campaign.',
      level: 'beginner'
    },

    // --- TECH & IT (10) ---
    {
      id: 'te_1',
      topicId: 'tech',
      en: 'deploy',
      ipa: '/dɪˈplɔɪ/',
      pos: 'verb',
      vi: 'triển khai (lên hệ thống)',
      example: 'We will deploy the new update tonight after testing.',
      exampleVi: 'Chúng tôi sẽ triển khai bản cập nhật mới tối nay sau khi kiểm thử.',
      cloze: 'We will _____ the new update tonight after testing.',
      level: 'intermediate'
    },
    {
      id: 'te_2',
      topicId: 'tech',
      en: 'troubleshoot',
      ipa: '/ˈtrʌblʃuːt/',
      pos: 'verb',
      vi: 'gỡ lỗi, xử lý sự cố',
      example: 'She helped troubleshoot the network issue in ten minutes.',
      exampleVi: 'Cô ấy đã giúp xử lý sự cố mạng chỉ trong mười phút.',
      cloze: 'She helped _____ the network issue in ten minutes.',
      level: 'intermediate'
    },
    {
      id: 'te_3',
      topicId: 'tech',
      en: 'user-friendly',
      ipa: '/ˌjuːzər ˈfrendli/',
      pos: 'adj',
      vi: 'thân thiện với người dùng',
      example: 'We redesigned the dashboard to be more user-friendly.',
      exampleVi: 'Chúng tôi đã thiết kế lại bảng điều khiển để thân thiện hơn với người dùng.',
      cloze: 'We redesigned the dashboard to be more _____.',
      level: 'beginner'
    },
    {
      id: 'te_4',
      topicId: 'tech',
      en: 'backup',
      ipa: '/ˈbækʌp/',
      pos: 'noun',
      vi: 'bản sao lưu dữ liệu',
      example: 'Always keep a cloud backup of your important files.',
      exampleVi: 'Luôn giữ một bản sao lưu đám mây cho các tệp quan trọng.',
      cloze: 'Always keep a cloud _____ of your important files.',
      level: 'beginner'
    },
    {
      id: 'te_5',
      topicId: 'tech',
      en: 'bandwidth',
      ipa: '/ˈbændwɪdθ/',
      pos: 'noun',
      vi: 'băng thông (hoặc sức tải công việc)',
      example: 'High-definition video calls require stable bandwidth.',
      exampleVi: 'Các cuộc gọi video độ phân giải cao cần băng thông ổn định.',
      cloze: 'High-definition video calls require stable _____.',
      level: 'intermediate'
    },
    {
      id: 'te_6',
      topicId: 'tech',
      en: 'scalable',
      ipa: '/ˈskeɪləbl/',
      pos: 'adj',
      vi: 'có khả năng mở rộng quy mô',
      example: 'They built a scalable architecture for millions of users.',
      exampleVi: 'Họ đã xây dựng một kiến trúc có thể mở rộng cho hàng triệu người dùng.',
      cloze: 'They built a _____ architecture for millions of users.',
      level: 'advanced'
    },
    {
      id: 'te_7',
      topicId: 'tech',
      en: 'authentication',
      ipa: '/ɔːˌθentɪˈkeɪʃn/',
      pos: 'noun',
      vi: 'xác thực danh tính',
      example: 'Two-factor authentication makes your account much safer.',
      exampleVi: 'Xác thực hai yếu tố giúp tài khoản của bạn an toàn hơn nhiều.',
      cloze: 'Two-factor _____ makes your account much safer.',
      level: 'intermediate'
    },
    {
      id: 'te_8',
      topicId: 'tech',
      en: 'bug fix',
      ipa: '/bʌɡ fɪks/',
      pos: 'noun',
      vi: 'bản vá / sửa lỗi phần mềm',
      example: 'This release includes several important bug fixes.',
      exampleVi: 'Bản phát hành này bao gồm nhiều phần sửa lỗi quan trọng.',
      cloze: 'This release includes an important _____ for login.',
      level: 'beginner'
    },
    {
      id: 'te_9',
      topicId: 'tech',
      en: 'latency',
      ipa: '/ˈleɪtənsi/',
      pos: 'noun',
      vi: 'độ trễ kết nối',
      example: 'Gamers prefer servers with the lowest possible latency.',
      exampleVi: 'Người chơi game thích các máy chủ có độ trễ thấp nhất có thể.',
      cloze: 'Gamers prefer servers with the lowest possible _____.',
      level: 'advanced'
    },
    {
      id: 'te_10',
      topicId: 'tech',
      en: 'seamless',
      ipa: '/ˈsiːmləs/',
      pos: 'adj',
      vi: 'mượt mà, liền mạch',
      example: 'The app offers a seamless experience across phone and laptop.',
      exampleVi: 'Ứng dụng mang lại trải nghiệm liền mạch giữa điện thoại và laptop.',
      cloze: 'The app offers a _____ experience across phone and laptop.',
      level: 'advanced'
    },

    // --- HEALTH & LIFESTYLE (10) ---
    {
      id: 'he_1',
      topicId: 'health',
      en: 'hydrated',
      ipa: '/ˈhaɪdreɪtɪd/',
      pos: 'adj',
      vi: 'đủ nước (cho cơ thể)',
      example: 'Remember to stay hydrated during hot summer days.',
      exampleVi: 'Hãy nhớ uống đủ nước trong những ngày hè nóng bức.',
      cloze: 'Remember to stay _____ during hot summer days.',
      level: 'intermediate'
    },
    {
      id: 'he_2',
      topicId: 'health',
      en: 'workout',
      ipa: '/ˈwɜːrkaʊt/',
      pos: 'noun',
      vi: 'buổi tập thể dục',
      example: 'A twenty-minute morning workout boosts my energy.',
      exampleVi: 'Một buổi tập 20 phút buổi sáng giúp tôi tràn đầy năng lượng.',
      cloze: 'A twenty-minute morning _____ boosts my energy.',
      level: 'beginner'
    },
    {
      id: 'he_3',
      topicId: 'health',
      en: 'mindfulness',
      ipa: '/ˈmaɪndflnəs/',
      pos: 'noun',
      vi: 'chánh niệm, sự tĩnh tâm',
      example: 'Practicing mindfulness reduces daily stress effectively.',
      exampleVi: 'Thực hành tĩnh tâm giúp giảm căng thẳng hàng ngày hiệu quả.',
      cloze: 'Practicing _____ reduces daily stress effectively.',
      level: 'advanced'
    },
    {
      id: 'he_4',
      topicId: 'health',
      en: 'balanced diet',
      ipa: '/ˈbælənst ˈdaɪət/',
      pos: 'noun',
      vi: 'chế độ ăn cân bằng',
      example: 'Eating plenty of vegetables is key to a balanced diet.',
      exampleVi: 'Ăn nhiều rau xanh là chìa khóa cho chế độ ăn cân bằng.',
      cloze: 'Eating plenty of vegetables is key to a _____.',
      level: 'beginner'
    },
    {
      id: 'he_5',
      topicId: 'health',
      en: 'recharge',
      ipa: '/ˌriːˈtʃɑːrdʒ/',
      pos: 'verb',
      vi: 'nạp lại năng lượng',
      example: 'I like reading quietly on weekends to recharge.',
      exampleVi: 'Tôi thích đọc sách yên tĩnh vào cuối tuần để nạp lại năng lượng.',
      cloze: 'I like reading quietly on weekends to _____.',
      level: 'intermediate'
    },
    {
      id: 'he_6',
      topicId: 'health',
      en: 'sleep quality',
      ipa: '/sliːp ˈkwɑːləti/',
      pos: 'noun',
      vi: 'chất lượng giấc ngủ',
      example: 'Putting your phone away early improves your sleep quality.',
      exampleVi: 'Cất điện thoại sớm giúp cải thiện chất lượng giấc ngủ.',
      cloze: 'Putting your phone away early improves your _____.',
      level: 'intermediate'
    },
    {
      id: 'he_7',
      topicId: 'health',
      en: 'posture',
      ipa: '/ˈpɑːstʃər/',
      pos: 'noun',
      vi: 'tư thế (ngồi, đứng)',
      example: 'Good sitting posture prevents back pain at work.',
      exampleVi: 'Tư thế ngồi đúng giúp tránh đau lưng khi làm việc.',
      cloze: 'Good sitting _____ prevents back pain at work.',
      level: 'intermediate'
    },
    {
      id: 'he_8',
      topicId: 'health',
      en: 'consistency',
      ipa: '/kənˈsɪstənsi/',
      pos: 'noun',
      vi: 'sự kiên trì đều đặn',
      example: 'Consistency matters more than intensity when learning habits.',
      exampleVi: 'Sự đều đặn quan trọng hơn cường độ khi rèn thói quen mới.',
      cloze: '_____ matters more than intensity when learning habits.',
      level: 'advanced'
    },
    {
      id: 'he_9',
      topicId: 'health',
      en: 'burnout',
      ipa: '/ˈbɜːrnaʊt/',
      pos: 'noun',
      vi: 'sự kiệt sức (tinh thần & thể chất)',
      example: 'Taking short breaks throughout the day helps prevent burnout.',
      exampleVi: 'Nghỉ ngắn giữa giờ giúp ngăn ngừa tình trạng kiệt sức.',
      cloze: 'Taking short breaks throughout the day helps prevent _____.',
      level: 'advanced'
    },
    {
      id: 'he_10',
      topicId: 'health',
      en: 'stretch',
      ipa: '/stretʃ/',
      pos: 'verb',
      vi: 'giãn cơ, vươn vai',
      example: 'Stand up and stretch for two minutes every hour.',
      exampleVi: 'Hãy đứng dậy và giãn cơ hai phút sau mỗi giờ làm việc.',
      cloze: 'Stand up and _____ for two minutes every hour.',
      level: 'beginner'
    }
  ];

  const BADGES = [
    {
      id: 'first_step',
      name: 'Khởi hành rực rỡ',
      desc: 'Hoàn thành mini-game đầu tiên của bạn',
      icon: '🚀',
      conditionText: 'Chơi xong 1 ván quiz'
    },
    {
      id: 'combo_master',
      name: 'Tay súng Combo',
      desc: 'Đạt chuỗi trả lời đúng 5 câu liên tiếp',
      icon: '🔥',
      conditionText: 'Combo 5x trong một ván'
    },
    {
      id: 'perfect_round',
      name: 'Điểm 10 tuyệt đối',
      desc: 'Hoàn thành một ván quiz không sai câu nào',
      icon: '💎',
      conditionText: 'Đạt 100% chính xác'
    },
    {
      id: 'goal_crusher',
      name: 'Chinh phục mục tiêu',
      desc: 'Hoàn thành 100% mục tiêu XP hàng ngày',
      icon: '🎯',
      conditionText: 'Đạt mục tiêu XP ngày'
    },
    {
      id: 'streak_3',
      name: 'Ngọn lửa bền bỉ',
      desc: 'Duy trì học tập liên tục 3 ngày',
      icon: '🕯️',
      conditionText: 'Streak 3 ngày'
    },
    {
      id: 'reviewer',
      name: 'Chiến binh ôn bài',
      desc: 'Ôn tập ít nhất 10 thẻ từ cũ',
      icon: '🧠',
      conditionText: 'Ôn 10 lượt bài cũ'
    },
    {
      id: 'polyglot_explorer',
      name: 'Nhà thám hiểm chủ đề',
      desc: 'Học từ vựng ở ít nhất 3 chủ đề khác nhau',
      icon: '🗺️',
      conditionText: 'Chạm 3 chủ đề khác nhau'
    },
    {
      id: 'xp_500',
      name: 'Ngôi sao 500 XP',
      desc: 'Tích lũy tổng cộng 500 điểm kinh nghiệm',
      icon: '🌟',
      conditionText: 'Tổng 500 XP'
    },
    {
      id: 'confident_speaker',
      name: 'Diễn giả tự tin',
      desc: 'Thực hành nói tiếng Anh với AI ít nhất 5 lượt',
      icon: '🎙️',
      conditionText: 'Nói 5 lượt với AI'
    }
  ];

  const SHOP_ITEMS = [
    // Avatars
    { id: 'av_cat', type: 'avatar', name: 'Mèo Mochi', icon: '🐱', price: 0, desc: 'Người bạn đồng hành mặc định siêu dễ thương.' },
    { id: 'av_fox', type: 'avatar', name: 'Cáo Tốc Độ', icon: '🦊', price: 60, desc: 'Nhanh trí và nhạy bén với mọi câu đố.' },
    { id: 'av_owl', type: 'avatar', name: 'Cú Thông Thái', icon: '🦉', price: 100, desc: 'Biểu tượng của trí tuệ và từ vựng sâu sắc.' },
    { id: 'av_panda', type: 'avatar', name: 'Gấu Trúc Chill', icon: '🐼', price: 120, desc: 'Học đều mỗi ngày mà vẫn cực kỳ thư thái.' },
    { id: 'av_dragon', type: 'avatar', name: 'Rồng Ngôn Ngữ', icon: '🐲', price: 220, desc: 'Linh vật huyền thoại cho cao thủ tiếng Anh!' },
    // Titles
    { id: 'ti_starter', type: 'title', name: 'Tân binh chăm chỉ', icon: '🌱', price: 0, desc: 'Danh hiệu khởi đầu hành trình.' },
    { id: 'ti_hunter', type: 'title', name: 'Thợ săn từ vựng', icon: '🏹', price: 80, desc: 'Bắt gọn mọi từ mới trong tích tắc.' },
    { id: 'ti_wizard', type: 'title', name: 'Phù thủy phát âm', icon: '🪄', price: 150, desc: 'Nghe chuẩn, nói hay, phản xạ mượt.' },
    { id: 'ti_legend', type: 'title', name: 'Huyền thoại KietLayLoi.EngJoy', icon: '👑', price: 280, desc: 'Tỏa sáng trên đỉnh bảng xếp hạng!' },
    // Themes
    { id: 'th_sunshine', type: 'theme', name: 'Nắng Mai Tươi Sáng', icon: '☀️', price: 0, desc: 'Giao diện ấm áp, năng động mặc định.', themeKey: 'sunshine' },
    { id: 'th_matcha', type: 'theme', name: 'Rừng Xanh Matcha', icon: '🍵', price: 90, desc: 'Dịu mắt, tập trung sâu khi ôn bài.', themeKey: 'matcha' },
    { id: 'th_berry', type: 'theme', name: 'Kẹo Ngọt Berry', icon: '🍓', price: 140, desc: 'Tươi tắn trẻ trung đầy cảm hứng.', themeKey: 'berry' },
    { id: 'th_galaxy', type: 'theme', name: 'Đêm Ngân Hà', icon: '🌌', price: 200, desc: 'Chế độ tối lung linh cho cú đêm học bài.', themeKey: 'galaxy' },
    // Powerups (consumables)
    { id: 'pw_shield', type: 'powerup', name: 'Khiên giữ Streak', icon: '🛡️', price: 70, desc: 'Bảo vệ chuỗi ngày học nếu bạn lỡ quên 1 ngày.', itemKey: 'shields' },
    { id: 'pw_hint', type: 'powerup', name: 'Vé gợi ý 50/50', icon: '💡', price: 40, desc: 'Loại bỏ 2 đáp án sai trong mini-game trắc nghiệm.', itemKey: 'hints' }
  ];

  const AI_LEADERBOARD_PEERS = [
    { id: 'bot_1', name: 'Mèo Béo Chăm Chỉ', avatar: '🐱', title: 'Thợ săn từ vựng', baseXp: 680, dailyRate: 35 },
    { id: 'bot_2', name: 'Cáo Thông Thái', avatar: '🦊', title: 'Phù thủy phát âm', baseXp: 540, dailyRate: 28 },
    { id: 'bot_3', name: 'Gấu Trúc Chill', avatar: '🐼', title: 'Tân binh chăm chỉ', baseXp: 390, dailyRate: 20 },
    { id: 'bot_4', name: 'Thỏ Siêu Tốc', avatar: '🐰', title: 'Thợ săn từ vựng', baseXp: 260, dailyRate: 18 },
    { id: 'bot_5', name: 'Cún Con Ham Học', avatar: '🐶', title: 'Tân binh chăm chỉ', baseXp: 150, dailyRate: 15 },
    { id: 'bot_6', name: 'Cánh Cụt Kỷ Luật', avatar: '🐧', title: 'Huyền thoại KietLayLoi.EngJoy', baseXp: 820, dailyRate: 42 }
  ];

  const GOAL_PRESETS = [
    'Giao tiếp tự tin khi đi du lịch nước ngoài',
    'Phản xạ nhanh trong các buổi họp công việc',
    'Đọc hiểu tài liệu công nghệ & tin tức mỗi ngày',
    'Nâng vốn từ vựng để thi IELTS / TOEIC'
  ];

  const SPEAKING_SCENARIOS = [
    {
      id: 'cafe',
      title: 'Gọi món ở Quán Cà Phê',
      icon: '☕',
      roleName: 'Barista Mia',
      roleAvatar: '👩‍🍳',
      level: 'beginner',
      desc: 'Luyện gọi đồ uống, chọn kích cỡ và thanh toán tự nhiên.',
      opening: {
        en: 'Hi there! Welcome to Sunny Cafe. What can I get started for you today?',
        vi: 'Chào bạn! Chào mừng đến Sunny Cafe. Hôm nay mình có thể pha cho bạn món gì nhỉ?',
        hints: [
          'Hi! Could I have an iced latte, please?',
          'Hello, I would like a cup of matcha tea.',
          'What is your specialty drink today?'
        ]
      },
      turns: [
        {
          branches: [
            {
              match: ['specialty', 'recommend', 'popular', 'best', 'menu'],
              en: 'Our signature drink is iced salted caramel latte! Would you like to try a medium or large size?',
              vi: 'Món đặc trưng bên mình là latte caramel muối đá! Bạn muốn thử cỡ vừa hay cỡ lớn?'
            },
            {
              match: ['tea', 'matcha', 'juice', 'chocolate'],
              en: 'Great choice! Would you like it hot or iced, and what size would you prefer?',
              vi: 'Lựa chọn tuyệt đấy! Bạn muốn dùng nóng hay đá, và cỡ nào ạ?'
            }
          ],
          fallback: {
            en: 'Sounds great! Would you like a regular or large size, and is that for here or takeaway?',
            vi: 'Nghe tuyệt đấy! Bạn muốn cỡ vừa hay cỡ lớn, và dùng tại quán hay mang đi ạ?'
          },
          hints: [
            'A medium size for takeaway, please.',
            'Large size, and I will have it here.',
            'Less ice and less sugar, please.'
          ],
          upgradeTip: 'Mẹo hay: Thay vì nói "I want...", hãy dùng "Could I have..." hoặc "I would like..." để nghe lịch sự và tự nhiên như người bản xứ.'
        },
        {
          branches: [
            {
              match: ['sugar', 'ice', 'less', 'sweet'],
              en: 'Got it, less ice and less sugar! Would you like to add any pastry or appetizer with that?',
              vi: 'Đã rõ, ít đá và ít đường! Bạn có muốn dùng kèm bánh ngọt hay món nhẹ gì không?'
            }
          ],
          fallback: {
            en: 'Perfect! Would you like any snack or croissant to go with your drink?',
            vi: 'Hoàn hảo! Bạn có muốn gọi thêm bánh sừng bò hoặc đồ ăn nhẹ kèm đồ uống không?'
          },
          hints: [
            'No thank you, just the drink. How much is it?',
            'Yes, one chocolate croissant, please.',
            'Can I have the bill, please?'
          ],
          upgradeTip: 'Khi từ chối lịch sự trong nhà hàng/quán cà phê, câu "No thank you, I am good with just the drink" cực kỳ tự nhiên!'
        },
        {
          fallback: {
            en: 'Your total is six dollars. You can pay by card or cash, and your drink will be ready in two minutes!',
            vi: 'Tổng của bạn là 6 đô la. Bạn có thể trả bằng thẻ hoặc tiền mặt, đồ uống sẽ xong sau 2 phút nhé!'
          },
          hints: [
            'Here is my card. Thank you so much!',
            'I will pay by cash. Have a great day!',
            'Sounds great, thanks for your help!'
          ],
          upgradeTip: 'Kết thúc giao dịch thân thiện: "Thank you, have a great day!" luôn tạo thiện cảm.'
        }
      ]
    },
    {
      id: 'airport',
      title: 'Làm thủ tục tại Sân bay',
      icon: '✈️',
      roleName: 'Staff Alex',
      roleAvatar: '🧑‍✈️',
      level: 'beginner',
      desc: 'Luyện check-in chuyến bay, chọn chỗ ngồi và gửi hành lý.',
      opening: {
        en: 'Good morning! May I see your passport and booking reference to check you in?',
        vi: 'Chào buổi sáng! Cho tôi xem hộ chiếu và mã đặt chỗ để làm thủ tục cho bạn nhé?',
        hints: [
          'Good morning! Here is my passport.',
          'Hi, I would like to check in for my flight to Tokyo.',
          'Sure, here you go. Is the flight on time?'
        ]
      },
      turns: [
        {
          branches: [
            {
              match: ['time', 'delay', 'late', 'schedule'],
              en: 'Yes, your flight is right on schedule! Do you have any luggage to check in today?',
              vi: 'Vâng, chuyến bay đúng giờ ạ! Hôm nay bạn có hành lý ký gửi không?'
            }
          ],
          fallback: {
            en: 'Thank you! Do you have any luggage to check in, or just carry-on?',
            vi: 'Cảm ơn bạn! Bạn có hành lý ký gửi không, hay chỉ mang hành lý xách tay?'
          },
          hints: [
            'I have one suitcase to check in.',
            'Just one carry-on bag today.',
            'Yes, one luggage. Could I get a window seat?'
          ],
          upgradeTip: 'Từ vựng quan trọng: "check-in luggage" (hành lý ký gửi) và "carry-on bag" (hành lý xách tay).'
        },
        {
          branches: [
            {
              match: ['window', 'aisle', 'seat'],
              en: 'Of course! I have assigned you a nice window seat. Here is your boarding pass. Boarding starts at gate twelve.',
              vi: 'Tất nhiên rồi! Tôi đã xếp cho bạn một chỗ ngồi cạnh cửa sổ đẹp. Đây là thẻ lên máy bay của bạn. Lên tàu tại cửa số 12 nhé.'
            }
          ],
          fallback: {
            en: 'Got it! Would you prefer a window seat or an aisle seat?',
            vi: 'Đã rõ! Bạn thích ngồi cạnh cửa sổ hay cạnh lối đi?'
          },
          hints: [
            'I prefer a window seat, please.',
            'An aisle seat would be great, thank you.',
            'Any seat is fine, thank you!'
          ],
          upgradeTip: 'Mẫu câu chọn chỗ ngồi: "Could I have a window seat, please?" hoặc "I prefer an aisle seat."'
        },
        {
          fallback: {
            en: 'Here is your boarding pass! Please go through security and head to gate twelve. Have a safe flight!',
            vi: 'Đây là thẻ lên máy bay của bạn! Vui lòng qua cửa an ninh và đi tới cổng 12. Chúc bạn có chuyến bay an toàn!'
          },
          hints: [
            'Thank you very much! Have a nice day.',
            'Got it, where is the security check?',
            'Thanks! Do I have time for coffee before departure?'
          ],
          upgradeTip: 'Nếu cần hỏi đường ở sân bay: "Excuse me, could you tell me where gate 12 is?"'
        }
      ]
    },
    {
      id: 'daily_chat',
      title: 'Trò chuyện cùng Bạn bè',
      icon: '💬',
      roleName: 'Friend Sam',
      roleAvatar: '🧑‍🎨',
      level: 'beginner',
      desc: 'Hàn huyên cuối tuần, hỏi thăm sở thích và rủ đi chơi.',
      opening: {
        en: 'Hey! Long time no see! How have you been lately?',
        vi: 'Này! Lâu rồi không gặp! Dạo này bạn thế nào rồi?',
        hints: [
          'Hey Sam! I have been great, thanks for asking!',
          'Pretty busy with work, how about you?',
          'Good! I have been practicing English every day.'
        ]
      },
      turns: [
        {
          branches: [
            {
              match: ['english', 'study', 'learn', 'practice'],
              en: 'Wow, that is awesome! Your English sounds really natural! What are you up to this weekend?',
              vi: 'Ồ, tuyệt quá! Tiếng Anh của bạn nghe tự nhiên lắm! Cuối tuần này bạn dự định làm gì?'
            }
          ],
          fallback: {
            en: 'Nice to hear that! By the way, do you have any plans for this weekend?',
            vi: 'Nghe vui quá! Nhân tiện, cuối tuần này bạn có kế hoạch gì chưa?'
          },
          hints: [
            'I am in the mood for coffee and catching up!',
            'Not yet! Do you want to hang out on Sunday?',
            'I plan to work out and recharge at home.'
          ],
          upgradeTip: 'Dùng "By the way..." để chuyển chủ đề tự nhiên, và "catch up" khi rủ bạn bè trò chuyện hàn huyên.'
        },
        {
          fallback: {
            en: 'That sounds great! How about grabbing lunch at that new spicy noodle place on Saturday at noon?',
            vi: 'Nghe tuyệt đấy! Thứ Bảy lúc trưa tụi mình đi ăn trưa ở quán mì cay mới mở nhé?'
          },
          hints: [
            'Sounds great! Let us meet at twelve.',
            'I am not a fan of spicy food, maybe sushi instead?',
            'Sure! Let us keep in touch before Saturday.'
          ],
          upgradeTip: 'Khi muốn đề xuất đổi món khéo léo: "Maybe we could try... instead?" nghe rất nhẹ nhàng.'
        },
        {
          fallback: {
            en: 'Deal! I will send you the location tonight. See you on Saturday!',
            vi: 'Chốt nhé! Tối nay mình sẽ gửi địa chỉ cho bạn. Hẹn gặp vào thứ Bảy!'
          },
          hints: [
            'Awesome, see you then!',
            'No worries, take your time. Bye!',
            'Sounds good! Talk to you soon.'
          ],
          upgradeTip: 'Tạm biệt thân mật với bạn bè: "See you then!" hoặc "Talk to you soon!"'
        }
      ]
    },
    {
      id: 'work_meeting',
      title: 'Họp & Phỏng vấn Công việc',
      icon: '💼',
      roleName: 'Manager Elena',
      roleAvatar: '👩‍💼',
      level: 'intermediate',
      desc: 'Giới thiệu bản thân, cập nhật tiến độ và thảo luận deadline.',
      opening: {
        en: 'Hi! Thanks for joining the call today. Could you quickly share how your current project is going?',
        vi: 'Chào bạn! Cảm ơn đã tham gia cuộc họp hôm nay. Bạn có thể chia sẻ nhanh tiến độ dự án hiện tại không?',
        hints: [
          'Sure! We are making good progress and right on schedule.',
          'Hi Elena, we finished the first milestone yesterday.',
          'Things are going smoothly, though we need some feedback.'
        ]
      },
      turns: [
        {
          branches: [
            {
              match: ['feedback', 'review', 'help', 'issue', 'problem'],
              en: 'Thanks for flagging that early. What specific feedback or support do you need before the deadline?',
              vi: 'Cảm ơn bạn đã báo sớm. Bạn cần góp ý hay hỗ trợ cụ thể gì trước hạn chót?'
            }
          ],
          fallback: {
            en: 'Awesome progress! Are there any blockers or tasks we should prioritize this week?',
            vi: 'Tiến độ tuyệt vời! Tuần này có trở ngại nào hay việc gì cần ưu tiên trước không?'
          },
          hints: [
            'We should prioritize testing before Friday’s deadline.',
            'Everything is clear, I will collaborate with the design team.',
            'Could we reschedule tomorrow’s review to 3 PM?'
          ],
          upgradeTip: 'Trong môi trường công sở, "prioritize", "milestone" và "collaborate" giúp câu nói chuyên nghiệp hẳn lên.'
        },
        {
          fallback: {
            en: 'That makes total sense. Let us follow up on Friday morning to finalize everything. Do you have any questions?',
            vi: 'Hoàn toàn hợp lý. Hãy theo dõi tiếp vào sáng thứ Sáu để chốt mọi thứ nhé. Bạn còn câu hỏi nào không?'
          },
          hints: [
            'No questions from my side. Thank you for your feedback!',
            'Yes, I will send the meeting summary after this call.',
            'Sounds like a plan! Talk to you on Friday.'
          ],
          upgradeTip: 'Chốt cuộc họp chuyên nghiệp: "No questions from my side, thanks for your time!"'
        }
      ]
    },
    {
      id: 'tech_standup',
      title: 'Thảo luận Sản phẩm & IT',
      icon: '💻',
      roleName: 'Tech Lead Kevin',
      roleAvatar: '🧑‍💻',
      level: 'intermediate',
      desc: 'Luyện báo cáo Daily Standup, xử lý bug và triển khai tính năng.',
      opening: {
        en: 'Hey! Ready for our quick standup? What did you work on yesterday, and what is your focus today?',
        vi: 'Chào bạn! Sẵn sàng cho buổi họp nhanh chưa? Hôm qua bạn đã làm gì và hôm nay tập trung vào phần nào?',
        hints: [
          'Yesterday I fixed a login bug, and today I will deploy the update.',
          'I am working on making the dashboard more user-friendly.',
          'I helped troubleshoot a latency issue on the server.'
        ]
      },
      turns: [
        {
          fallback: {
            en: 'Nice! Did you run into any issues with authentication or server latency during testing?',
            vi: 'Tuyệt! Trong lúc kiểm thử bạn có gặp vấn đề gì với xác thực hay độ trễ máy chủ không?'
          },
          hints: [
            'Everything looks seamless after our latest bug fix.',
            'We noticed minor latency, so we are optimizing it now.',
            'No issues! I also made a backup before testing.'
          ],
          upgradeTip: 'Cụm từ hay dùng trong IT: "run into an issue" (gặp sự cố) và "seamless experience" (trải nghiệm mượt mà).'
        },
        {
          fallback: {
            en: 'Great work! Ping me once you are ready to deploy to production.',
            vi: 'Làm tốt lắm! Nhắn mình khi bạn sẵn sàng triển khai lên hệ thống thật nhé.'
          },
          hints: [
            'Will do! I will follow up right after testing finishes.',
            'Thanks Kevin, I will message you in an hour.',
            'Sounds good! Let us deploy together at 4 PM.'
          ],
          upgradeTip: '"Will do!" là cách phản hồi ngắn gọn, chuyên nghiệp và cực tự nhiên khi nhận việc từ đồng đội.'
        }
      ]
    },
    {
      id: 'free_talk',
      title: 'Luyện Nói Tự Do theo Mục Tiêu',
      icon: '🌟',
      roleName: 'AI Coach Nova',
      roleAvatar: '🦉',
      level: 'advanced',
      desc: 'Trò chuyện cởi mở về thói quen, ước mơ và mục tiêu tiếng Anh của bạn.',
      opening: {
        en: 'Hello! I am Nova, your speaking coach. Tell me in English: what motivates you to improve your English right now?',
        vi: 'Xin chào! Mình là Nova, huấn luyện viên nói của bạn. Hãy kể bằng tiếng Anh: điều gì đang thúc đẩy bạn cải thiện tiếng Anh lúc này?',
        hints: [
          'I want to travel abroad and speak confidently with locals.',
          'I am learning English to get a better job opportunity.',
          'Consistency is my goal — I want to practice every day!'
        ]
      },
      turns: [
        {
          fallback: {
            en: 'I love that mindset! What is one topic you enjoy talking about most in your daily life?',
            vi: 'Mình rất thích tinh thần đó! Chủ đề nào bạn thích nói chuyện nhất trong cuộc sống hàng ngày?'
          },
          hints: [
            'I love talking about food, travel, and technology.',
            'I enjoy sharing about fitness and a balanced lifestyle.',
            'I usually talk about movies and music with my friends.'
          ],
          upgradeTip: 'Hãy thử mở rộng câu trả lời bằng từ nối "because..." hoặc "for example..." để nói được câu dài hơn!'
        },
        {
          fallback: {
            en: 'Awesome! Can you give me one quick sentence about what you did today to recharge or learn something new?',
            vi: 'Tuyệt vời! Bạn có thể nói nhanh một câu về việc bạn làm hôm nay để nạp năng lượng hoặc học điều gì mới không?'
          },
          hints: [
            'Today I practiced English mini-games and stretched for ten minutes.',
            'I drank plenty of water to stay hydrated and read an article.',
            'I practiced speaking with my microphone on KietLayLoi.EngJoy!'
          ],
          upgradeTip: 'Nói to thành tiếng mỗi ngày chỉ 3–5 phút giúp cơ miệng quen âm tiếng Anh nhanh gấp đôi so với chỉ đọc thầm!'
        }
      ]
    }
  ];

  global.ENGJOY_DATA = {
    TOPICS: TOPICS,
    VOCABULARY: VOCABULARY,
    BADGES: BADGES,
    SHOP_ITEMS: SHOP_ITEMS,
    AI_LEADERBOARD_PEERS: AI_LEADERBOARD_PEERS,
    GOAL_PRESETS: GOAL_PRESETS,
    SPEAKING_SCENARIOS: SPEAKING_SCENARIOS
  };
})(window);
