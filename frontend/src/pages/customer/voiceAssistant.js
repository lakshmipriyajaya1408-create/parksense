export const SUPPORTED_VOICE_LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'hi-IN', label: 'हिन्दी' },
];

const ASSISTANT_COPY = {
  'en-IN': {
    greeting: 'Hi! Ask me to find parking, check spaces, read your reservation, or open the map.',
    help: 'Try “Find parking near Egmore,” “How many spaces are free near Marina Beach?”, “Show my reservation,” or “Open the map.”',
    languageChanged: 'Language set to English.',
    placeholder: 'Find parking near Egmore…',
    example: 'Try: “Find parking near Egmore.”',
    status: { idle: 'Ready', listening: 'Listening…', processing: 'Checking…', speaking: 'Speaking…' },
    checking: 'Checking the parking service…',
    voiceNote: 'Voice input and output depend on browser support and installed voices.',
    voiceUnsupported: 'Voice recognition is not supported in this browser. You can type a command.',
    microphoneDenied: 'Microphone access was denied. Allow microphone access or type a command.',
    couldNotHear: 'I could not hear that clearly. Please try again or type your command.',
    cannotStart: 'Voice recognition could not start. Please type your command instead.',
    speechUnavailable: 'Speech output is unavailable. You can still read the response here.',
    noDestination: 'Tell me a destination to search for parking.',
    unknownLocation: 'I could not identify that destination. Please say the Chennai place name in English, such as Egmore or Marina Beach.',
    searchFailed: 'I could not complete the parking search. Please try again.',
    signIn: 'Please sign in to check your reservations.',
    noBookings: 'I could not find an active reservation on your account.',
    bookingError: 'I could not load your reservations. Please check your connection and try again.',
    mapOpened: 'Opening the in-app parking map. Select Start Navigation to open route guidance in Google Maps.',
    noFacilities: 'The trip planner did not find parking facilities with slot data for this destination.',
    noAvailable: 'The trip planner did not find a nearby facility with predicted available spaces. Please check again later.',
  },
  'ta-IN': {
    greeting: 'வணக்கம்! பார்க்கிங் தேட, காலி இடங்கள் கேட்க, முன்பதிவைப் பார்க்க அல்லது வரைபடத்தைத் திறக்கச் சொல்லுங்கள்.',
    help: '“Egmore அருகில் பார்க்கிங் தேடு”, “Marina Beach அருகில் எத்தனை காலி இடங்கள்?”, “என் முன்பதிவைக் காட்டு” அல்லது “வரைபடம் திற” என்று கேளுங்கள்.',
    languageChanged: 'மொழி தமிழாக மாற்றப்பட்டது.',
    placeholder: 'Egmore அருகில் பார்க்கிங் தேடு…',
    example: 'உதாரணம்: “Egmore அருகில் பார்க்கிங் தேடு.”',
    status: { idle: 'தயார்', listening: 'கேட்கிறேன்…', processing: 'சரிபார்க்கிறது…', speaking: 'பேசுகிறது…' },
    checking: 'பார்க்கிங் சேவையைச் சரிபார்க்கிறது…',
    voiceNote: 'குரல் உள்ளீடு மற்றும் வெளியீடு உலாவி ஆதரவு மற்றும் நிறுவப்பட்ட குரல்களைப் பொறுத்தது.',
    voiceUnsupported: 'இந்த உலாவியில் குரல் அறிதல் இல்லை. கட்டளையைத் தட்டச்சு செய்யலாம்.',
    microphoneDenied: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அனுமதி அளிக்கவும் அல்லது கட்டளையைத் தட்டச்சு செய்யவும்.',
    couldNotHear: 'தெளிவாகக் கேட்கவில்லை. மீண்டும் பேசவும் அல்லது கட்டளையைத் தட்டச்சு செய்யவும்.',
    cannotStart: 'குரல் அறிதலைத் தொடங்க முடியவில்லை. கட்டளையைத் தட்டச்சு செய்யவும்.',
    speechUnavailable: 'குரல் பதில் கிடைக்கவில்லை. பதிலை இங்கே படிக்கலாம்.',
    noDestination: 'பார்க்கிங் தேட வேண்டிய இடத்தைச் சொல்லுங்கள்.',
    unknownLocation: 'அந்த இடத்தை அடையாளம் காண முடியவில்லை. Egmore அல்லது Marina Beach போன்ற இடத்தின் பெயரை ஆங்கிலத்தில் சொல்லுங்கள்.',
    searchFailed: 'பார்க்கிங் தேடலை முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    signIn: 'முன்பதிவைப் பார்க்க உள்நுழையவும்.',
    noBookings: 'உங்கள் கணக்கில் செயலில் உள்ள முன்பதிவு இல்லை.',
    bookingError: 'முன்பதிவுகளை ஏற்ற முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    mapOpened: 'பார்க்கிங் வரைபடத்தைத் திறக்கிறேன். Google Maps வழிகாட்டுதலுக்கு “Start Navigation” என்பதைத் தேர்ந்தெடுக்கவும்.',
    noFacilities: 'இந்த இடத்திற்கான பார்க்கிங் இடத் தகவலைத் திட்டமிடுபவர் கண்டறியவில்லை.',
    noAvailable: 'அருகில் காலி இடங்கள் இருப்பதாகக் கணிப்பு இல்லை. பின்னர் மீண்டும் பார்க்கவும்.',
  },
  'hi-IN': {
    greeting: 'नमस्ते! पार्किंग खोजने, खाली जगहें पूछने, बुकिंग देखने या नक्शा खोलने के लिए बोलें।',
    help: '“Egmore के पास पार्किंग खोजो”, “Marina Beach के पास कितनी जगहें खाली हैं?”, “मेरी बुकिंग दिखाओ” या “नक्शा खोलो” कहें।',
    languageChanged: 'भाषा हिन्दी में बदल दी गई है।',
    placeholder: 'Egmore के पास पार्किंग खोजो…',
    example: 'उदाहरण: “Egmore के पास पार्किंग खोजो।”',
    status: { idle: 'तैयार', listening: 'सुन रहा है…', processing: 'जाँच रहा है…', speaking: 'बोल रहा है…' },
    checking: 'पार्किंग सेवा की जाँच हो रही है…',
    voiceNote: 'आवाज़ की सुविधा ब्राउज़र समर्थन और इंस्टॉल की गई आवाज़ों पर निर्भर करती है।',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। आप कमांड टाइप कर सकते हैं।',
    microphoneDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। अनुमति दें या कमांड टाइप करें।',
    couldNotHear: 'आवाज़ साफ़ नहीं सुनाई दी। फिर बोलें या कमांड टाइप करें।',
    cannotStart: 'वॉइस पहचान शुरू नहीं हो सकी। कृपया कमांड टाइप करें।',
    speechUnavailable: 'आवाज़ में जवाब उपलब्ध नहीं है। जवाब यहाँ पढ़ सकते हैं।',
    noDestination: 'पार्किंग खोजने के लिए जगह का नाम बताइए।',
    unknownLocation: 'उस जगह को पहचान नहीं पाया। Egmore या Marina Beach जैसे स्थान का नाम अंग्रेज़ी में बोलें।',
    searchFailed: 'पार्किंग खोज पूरी नहीं हो सकी। फिर कोशिश करें।',
    signIn: 'बुकिंग देखने के लिए साइन इन करें।',
    noBookings: 'आपके खाते में कोई सक्रिय बुकिंग नहीं मिली।',
    bookingError: 'बुकिंग लोड नहीं हो सकी। कनेक्शन जाँचकर फिर कोशिश करें।',
    mapOpened: 'पार्किंग का इन-ऐप नक्शा खोल रहा हूँ। Google Maps में रास्ता देखने के लिए “Start Navigation” चुनें।',
    noFacilities: 'इस जगह के लिए पार्किंग और स्लॉट की जानकारी नहीं मिली।',
    noAvailable: 'पास में खाली जगहों का अनुमान नहीं मिला। बाद में फिर जाँचें।',
  },
};

const DESTINATION_ALIASES = [
  ['கபாலீஸ்வரர் கோவில்', 'Kapaleeshwarar Temple'],
  ['கபாலீஸ்வரர் கோயில்', 'Kapaleeshwarar Temple'],
  ['कपालेश्वर मंदिर', 'Kapaleeshwarar Temple'],
  ['कपालीश्वर मंदिर', 'Kapaleeshwarar Temple'],
  ['மெரினா கடற்கரை', 'Marina Beach'],
  ['மெரினா பீச்', 'Marina Beach'],
  ['मरीना बीच', 'Marina Beach'],
  ['मरीना समुद्र तट', 'Marina Beach'],
  ['चेन्नई सेंट्रल', 'Chennai Central'],
  ['चेन्नई सेंट्रल स्टेशन', 'Chennai Central'],
  ['சென்னை சென்ட்ரல்', 'Chennai Central'],
  ['எக்மோர்', 'Egmore'],
  ['एगमोर', 'Egmore'],
  ['एग्मोर', 'Egmore'],
  ['மயிலாப்பூர்', 'Mylapore'],
  ['मायलापुर', 'Mylapore'],
  ['டி நகர்', 'T Nagar'],
  ['टी नगर', 'T Nagar'],
  ['வேளச்சேரி', 'Velachery'],
  ['वेलाचेरी', 'Velachery'],
];

export function getVoiceAssistantCopy(language) {
  return ASSISTANT_COPY[language] || ASSISTANT_COPY['en-IN'];
}

function normalizeDestination(destination) {
  const value = destination?.trim();
  if (!value) return { destination: null, unsupported: false };
  const alias = DESTINATION_ALIASES.find(([spokenName]) => value.includes(spokenName));
  if (alias) return { destination: alias[1], unsupported: false };
  const containsUnsupportedScript = /[\u0B80-\u0BFF\u0900-\u097F]/u.test(value);
  return { destination: value, unsupported: containsUnsupportedScript };
}

function extractDestination(text) {
  const match = text.match(/\b(?:near|around|at|in|to)\s+(.+)$/i)
    || text.match(/(.+?)\s+(?:के पास|के नज़दीक|के करीब|में)\s+.+/u)
    || text.match(/(.+?)(?:க்கு)?\s+(?:அருகில்|அருகே|பக்கத்தில்)\s+.+/u);
  const placeAlias = DESTINATION_ALIASES.find(([spokenName]) => text.includes(spokenName));
  return match?.[1]?.trim() || placeAlias?.[0] || null;
}

export function parseVoiceCommand(command, currentDestination, language = 'en-IN') {
  const text = command.trim().replace(/[.!?।]+$/, '');
  const normalized = text.toLowerCase();
  const isTamil = language === 'ta-IN';
  const isHindi = language === 'hi-IN';

  if (/\b(help|what can you do|commands)\b/.test(normalized) || /உதவி|என்ன கேட்கலாம்|என்ன செய்யலாம்/u.test(text) || /मदद|क्या कर सकते हैं|क्या पूछ/u.test(text)) {
    return { intent: 'help' };
  }

  if (/\b(my (?:parking )?bookings?|my reservations?|my passes?|active bookings?|active reservations?)\b/.test(normalized)
    || /என் .*முன்பதிவு|எனது .*முன்பதிவு|முன்பதிவுகள்/u.test(text)
    || /मेरी .*बुकिंग|मेरा .*बुकिंग|बुकिंग दिखाओ|रिज़र्वेशन/u.test(text)) {
    return { intent: 'bookings' };
  }

  const preference = /\b(cheapest|lowest price|budget|least expensive)\b/.test(normalized)
    || /மலிவான|குறைந்த விலை|குறைந்த கட்டணம்/u.test(text)
    || /सबसे सस्ता|सबसे सस्ती|कम कीमत|कम दाम/u.test(text)
    ? 'Cheapest'
    : /\b(most available|more available|maximum availability|most slots)\b/.test(normalized)
      || /அதிக இடங்கள்|அதிக ஸ்லாட்டுகள்/u.test(text)
      || /ज्यादा जगह|अधिक स्लॉट|सबसे अधिक/u.test(text)
      ? 'Most Available'
      : /\b(nearest|closest)\b/.test(normalized)
        || /அருகிலுள்ள|அருகில்|நெருக்கமான/u.test(text)
        || /नज़दीकी|पास|निकटतम/u.test(text)
        ? 'Nearest'
        : 'Nearest + Affordable';
  const requestedDestination = extractDestination(text);
  const normalizedPlace = normalizeDestination(requestedDestination);
  const destination = normalizedPlace.destination || currentDestination;

  if (/\b(navigate|directions|route|take me|open map|show map)\b/.test(normalized)
    || /வழிகாட்டு|வழி காட்டு|வரைபடம்|மேப்/u.test(text)
    || /रास्ता|दिशा|नक्शा|मैप/u.test(text)) {
    return normalizedPlace.unsupported
      ? { intent: 'unsupported_destination' }
      : { intent: 'navigate', destination, preference };
  }

  if (/\b(available|availability|free slots|open slots|parking|park|options?|lots?|facilities|spaces?|slots?)\b/.test(normalized)
    || /பார்க்கிங்|நிறுத்துமிடம்|காலி|கிடைக்கும்|இடங்கள்|ஸ்லாட்/u.test(text)
    || /पार्किंग|खाली|उपलब्ध|जगह|स्थान|स्लॉट/u.test(text)) {
    if (normalizedPlace.unsupported) return { intent: 'unsupported_destination' };
    const intent = /\b(how many|availability|available|free slots|open slots)\b/.test(normalized)
      || /எத்தனை|காலி|கிடைக்கும்|உள்ளன/u.test(text)
      || /कितने|कितनी|कितना|खाली|उपलब्ध/u.test(text)
      ? 'availability'
      : 'search';
    return { intent, destination, preference };
  }

  if (isTamil || isHindi) return { intent: 'unknown' };
  return { intent: 'unknown' };
}

function formatNumber(value, language) {
  const locale = language || 'en-IN';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}

export function formatParkingResponse(results, language = 'en-IN') {
  const copy = getVoiceAssistantCopy(language);
  if (results?._usingFallback) {
    if (language === 'ta-IN') return 'நேரலை பார்க்கிங் தகவல் கிடைக்கவில்லை. வரைபடத்தில் டெமோ தகவல் இருக்கலாம்; தற்போதைய காலி இடங்களை உறுதிப்படுத்த முடியவில்லை.';
    if (language === 'hi-IN') return 'लाइव पार्किंग जानकारी उपलब्ध नहीं है। नक्शे पर डेमो जानकारी हो सकती है, इसलिए खाली जगह की पुष्टि नहीं कर सकता।';
    return 'Live parking data is unavailable. The page may show demo examples, so I cannot confirm current space availability.';
  }

  const recommendations = results?.recommendations || [];
  const availableLots = recommendations.filter(
    (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0
  );
  if (!recommendations.length) return copy.noFacilities;
  if (!availableLots.length) return copy.noAvailable;

  const recommended = recommendations.find(
    (lot) => lot.lot_id === results.recommended_lot_id
  ) || availableLots[0];
  const count = formatNumber(recommended.predicted_free_slots, language);
  const rate = formatNumber(recommended.hourly_rate, language);
  const distance = recommended.walking_distance_meters;
  const walk = Number.isFinite(distance)
    ? language === 'ta-IN'
      ? ` இலக்கிலிருந்து சுமார் ${formatNumber(distance, language)} மீட்டர் நடக்க வேண்டும்.`
      : language === 'hi-IN'
        ? ` गंतव्य से लगभग ${formatNumber(distance, language)} मीटर पैदल दूरी है।`
        : ` It is about ${formatNumber(distance, language)} metres from your destination by the planner's estimate.`
    : '';
  const camera = recommended.verification_status === 'verified_camera';
  const hasBay = recommended.recommended_slot_number && recommended.recommended_slot_number !== 'None';
  const destinationFull = Boolean(results.is_destination_parking_full);
  const expanded = Boolean(results.all_nearby_full);
  const demo = Boolean(recommended.is_demo_scenario);

  if (language === 'ta-IN') {
    return `${destinationFull ? 'நீங்கள் செல்லும் இடத்தில் பார்க்கிங் நிரம்பியுள்ளது. ' : ''}${expanded ? 'அருகிலுள்ள இடங்கள் நிரம்பியதால் தேடல் விரிவாக்கப்பட்டது. ' : ''}வருகை நேரத்தில் ${recommended.name}-இல் ${count} இடங்கள் கிடைக்கும் என கணிக்கப்பட்டுள்ளது. மணிக்கு ₹${rate}.${camera ? ' இந்தக் கணிப்பு கேமரா தரவைப் பயன்படுத்துகிறது.' : ''}${hasBay ? ` பரிந்துரைக்கப்பட்ட பே ${recommended.recommended_slot_number}; இது முன்பதிவு செய்யப்படவில்லை.` : ''}${walk}${demo ? ' இது நேரலை தரவு அல்ல; டெமோ நிலை.' : ''}`;
  }
  if (language === 'hi-IN') {
    return `${destinationFull ? 'आपकी मंज़िल पर पार्किंग भर गई है। ' : ''}${expanded ? 'पास की जगहें भर गई हैं, इसलिए खोज का दायरा बढ़ाया गया। ' : ''}आगमन के समय ${recommended.name} में ${count} जगहें उपलब्ध होने का अनुमान है। दर ₹${rate} प्रति घंटा है।${camera ? ' अनुमान में कैमरा डेटा का उपयोग हुआ है।' : ''}${hasBay ? ` सुझाया गया स्लॉट ${recommended.recommended_slot_number} है; यह आरक्षित नहीं है।` : ''}${walk}${demo ? ' यह लाइव डेटा नहीं, डेमो स्थिति है।' : ''}`;
  }

  const destinationStatus = destinationFull ? 'Parking at your destination is full. ' : '';
  const expandedSearch = expanded ? 'Nearby facilities are full, so the planner expanded its search. ' : '';
  const cameraSource = camera ? ' The prediction uses camera-backed data.' : '';
  const suggestedBay = hasBay
    ? ` Suggested bay ${recommended.recommended_slot_number} is predicted to be available; it is not reserved.`
    : '';
  const demoNotice = demo ? ' This is marked as a demo scenario, not live availability.' : '';
  return `${destinationStatus}${expandedSearch}The planner predicts ${count} space${recommended.predicted_free_slots === 1 ? '' : 's'} at ${recommended.name} at arrival, at ₹${rate} per hour.${cameraSource}${suggestedBay}${walk}${demoNotice}`;
}

export function formatAvailabilityResponse(results, language = 'en-IN') {
  const copy = getVoiceAssistantCopy(language);
  if (results?._usingFallback) return formatParkingResponse(results, language);
  const available = (results?.recommendations || []).filter(
    (lot) => !lot.is_full && Number(lot.predicted_free_slots) > 0
  );
  if (!available.length) return copy.noAvailable;

  const summary = available.slice(0, 3).map((lot) => {
    const count = formatNumber(lot.predicted_free_slots, language);
    const distance = Number.isFinite(lot.walking_distance_meters)
      ? language === 'ta-IN'
        ? `, இலக்கிலிருந்து ${formatNumber(lot.walking_distance_meters, language)} மீட்டர்`
        : language === 'hi-IN'
          ? `, गंतव्य से ${formatNumber(lot.walking_distance_meters, language)} मीटर`
          : `, ${formatNumber(lot.walking_distance_meters, language)} metres from destination`
      : '';
    if (language === 'ta-IN') return `${lot.name}: ${count} இடங்கள் கணிக்கப்பட்டுள்ளன${distance}`;
    if (language === 'hi-IN') return `${lot.name}: ${count} जगहों का अनुमान${distance}`;
    return `${lot.name}: ${count} predicted space${lot.predicted_free_slots === 1 ? '' : 's'}${distance}`;
  });

  if (language === 'ta-IN') {
    return `${results.is_destination_parking_full ? 'இலக்கிடத்தில் பார்க்கிங் நிரம்பியுள்ளது. ' : ''}${summary.join('. ')}`;
  }
  if (language === 'hi-IN') {
    return `${results.is_destination_parking_full ? 'मंज़िल पर पार्किंग भर गई है। ' : ''}${summary.join('. ')}`;
  }
  return `${results.is_destination_parking_full ? 'Parking at your destination is full. ' : ''}${summary.join('. ')}`;
}

export function formatBookingsResponse(bookings, language = 'en-IN') {
  const locale = language || 'en-IN';
  const details = bookings.slice(0, 3).map((booking) => {
    const start = new Date(booking.start_time);
    const end = new Date(booking.end_time);
    const time = `${start.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })} - ${end.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}`;
    return language === 'ta-IN'
      ? `${booking.lot_name || 'பார்க்கிங் இடம்'}, பே ${booking.slot_number || 'குறிப்பிடப்படவில்லை'}, ${time}`
      : language === 'hi-IN'
        ? `${booking.lot_name || 'पार्किंग स्थान'}, स्लॉट ${booking.slot_number || 'नहीं दिया गया'}, ${time}`
        : `${booking.lot_name || 'Parking facility'}, slot ${booking.slot_number || 'not listed'}, ${time}`;
  });
  if (language === 'ta-IN') return `உங்களிடம் ${formatNumber(bookings.length, language)} செயலில் உள்ள முன்பதிவுகள் உள்ளன. ${details.join('. ')}`;
  if (language === 'hi-IN') return `आपकी ${formatNumber(bookings.length, language)} सक्रिय बुकिंग हैं। ${details.join('. ')}`;
  return `You have ${bookings.length} active reservation${bookings.length === 1 ? '' : 's'}. ${details.join('. ')}`;
}
