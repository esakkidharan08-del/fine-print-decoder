import type { Clause, DocType, Finding, Locale } from "./types";
import { excerpt } from "./extract";

const PATTERNS: Array<{ test: RegExp; key: string }> = [
  { key: "deposit", test: /security deposit|deposit|refundable/i },
  { key: "rent", test: /monthly rent|rent|escalation|increase/i },
  { key: "notice", test: /notice period|notice|terminate|termination/i },
  { key: "exit", test: /lock[-\s]?in|early exit|penalty|forfeit|break the lease/i },
  { key: "entry", test: /entry|inspect|access the premises|landlord may enter/i },
  { key: "maintenance", test: /maintenance|repair|painting|cleaning/i },
  { key: "bond", test: /service bond|training cost|minimum service|bond/i },
  { key: "noncompete", test: /non[-\s]?compete|non[-\s]?solicit|restraint of trade/i },
  { key: "pay", test: /salary|ctc|variable pay|performance pay|bonus|stipend/i },
  { key: "probation", test: /probation|confirmation/i },
  { key: "ip", test: /intellectual property|work product|invention|assignment/i },
  { key: "autoRenew", test: /auto[-\s]?renew|automatically renew|renewal/i },
  { key: "cancel", test: /cancel|cancellation|unsubscribe/i },
  { key: "price", test: /price|fees|charge|change the terms|modify/i },
  { key: "data", test: /data|personal information|share|resell|third part/i },
  { key: "arbitration", test: /arbitration|class action|waive/i },
  { key: "liability", test: /liability|indemnify|hold harmless/i },
  { key: "loan", test: /emi|interest|prepayment|foreclosure|principal|collateral/i }
];

type RewriteKey = (typeof PATTERNS)[number]["key"];

const TEMPLATES: Record<RewriteKey, Record<Locale, string>> = {
  deposit: {
    en: "You pay a deposit. This clause should say how much it is, when it comes back, and what deductions are allowed.",
    ta: "நீங்கள் ஒரு வைப்புத்தொகை செலுத்துகிறீர்கள். அதன் தொகை, திரும்பும் காலம், என்ன கழிவுகள் அனுமதிக்கப்படுகின்றன என்பதை இந்த உள்ளடக்கம் கூற வேண்டும்.",
    hi: "आप जमा राशि देते हैं। इस खंड में यह बताना चाहिए कि राशि कितनी है, कब लौटेगी और क्या कटौती मान्य है।"
  },
  rent: {
    en: "This sets the monthly payment and any rent increase. A clear clause names the amount and how often it can change.",
    ta: "இது மாதாந்திர கட்டணத்தையும் வாடகை உயர்வையும் நிர்ணயிக்கிறது. தெளிவான உள்ளடக்கம் தொகையையும் மாற்றும் அதிர்வையும் குறிப்பிடும்.",
    hi: "यह मासिक भुगतान और किराये में वृद्धि तय करता है। स्पष्ट खंड में राशि और परिवर्तन की आवृत्ति होनी चाहिए।"
  },
  notice: {
    en: "This says how much warning is needed before ending the agreement. Both sides should have a clear, matching rule.",
    ta: "ஒப்பந்தத்தை முடிக்க முன் எவ்வளவு முன்னறிவிப்பு தேவை என்பதை இது கூறுகிறது. இரு பக்கங்களுக்கும் சமமான விதி இருக்க வேண்டும்.",
    hi: "यह बताता है कि समझौता समाप्त करने से पहले कितनी सूचना चाहिए। दोनों पक्षों के लिए स्पष्ट और समान नियम होना चाहिए।"
  },
  exit: {
    en: "This clause decides what you pay if you leave early. It should name the exact charge and when it no longer applies.",
    ta: "நீங்கள் முன்கூட்டியே வெளியேறினால் என்ன செலுத்த வேண்டும் என்பதை இது முடிவு செய்கிறது. சரியான கட்டணமும் அது எப்போது நீங்கும் என்பதும் குறிப்பிடப்பட வேண்டும்.",
    hi: "यह तय करता है कि जल्दी छोड़ने पर आपको क्या देना होगा। इसमें सही शुल्क और उसकी समाप्ति की तारीख़ होनी चाहिए।"
  },
  entry: {
    en: "This covers visits to the home. It should give you reasonable notice and a stated purpose.",
    ta: "இது வீட்டிற்குள் நுழைவது பற்றியது. முன்னறிவிப்பும் காரணமும் குறிப்பிடப்பட வேண்டும்.",
    hi: "यह घर में प्रवेश के बारे में है। इसमें उचित सूचना और कारण बताना चाहिए।"
  },
  maintenance: {
    en: "This assigns upkeep and end-of-tenancy charges. It should separate normal wear from damage you caused.",
    ta: "பராமரிப்பு மற்றும் இறுதி கட்டணங்களை இது வகைப்படுத்துகிறது. இயல்பான தேய்மானத்தையும் சேதத்தையும் வேறுபடுத்த வேண்டும்.",
    hi: "यह रखरखाव और अंतिम शुल्क तय करता है। सामान्य घिसाव और आपके द्वारा किए गए नुकसान को अलग बताना चाहिए।"
  },
  bond: {
    en: "This asks you to stay for a set time or repay a training cost. The amount should reduce fairly with service already given.",
    ta: "குறிப்பிட்ட காலம் இருக்க வேண்டும் என்றும் பயிற்சி செலவை திருப்ப வேண்டும் என்றும் இது கூறுகிறது. ஏற்கனவே செய்த சேவைக்கேற்ப தொகை குறைய வேண்டும்.",
    hi: "यह निर्धारित समय तक रहने या प्रशिक्षण लागत लौटाने के लिए कहता है। किया हुआ काम के अनुसार राशि कम होनी चाहिए।"
  },
  noncompete: {
    en: "This limits where you can work after leaving. Its scope, time and geography should be narrow and clearly stated.",
    ta: "வெளியேறிய பிறகு எங்கு வேலை செய்யலாம் என்பதை இது கட்டுப்படுத்துகிறது. நோக்கம், காலம், இடம் ஆகியவை குறுகியதாக இருக்க வேண்டும்.",
    hi: "यह छोड़ने के बाद आपके काम की जगह सीमित करता है। इसका दायरा, समय और क्षेत्र संकुचित और स्पष्ट होना चाहिए।"
  },
  pay: {
    en: "This describes fixed and variable pay. Guarantees, targets and payout timing should be explicit.",
    ta: "நிலையான மற்றும் மாறும் ஊதியத்தை இது விவரிக்கிறது. உத்தரவாதம், இலக்கு, கொடுக்கும் நேரம் தெளிவாக இருக்க வேண்டும்.",
    hi: "यह निश्चित और परिवर्तनीय वेतन बताता है। गारंटी, लक्ष्य और भुगतान समय स्पष्ट होने चाहिए।"
  },
  probation: {
    en: "This is a trial period. The length, review method and confirmation rules should be written down.",
    ta: "இது ஒரு சோதனைக்காலம். காலம், மதிப்பீட்டு முறை, உறுதிப்படுத்தல் விதிகள் எழுதப்பட வேண்டும்.",
    hi: "यह परीक्षण अवधि है। अवधि, समीक्षा तरीका और पुष्टि के नियम लिखे होने चाहिए।"
  },
  ip: {
    en: "This covers ownership of work you create. It should not take your unrelated personal work or ideas made outside work.",
    ta: "நீங்கள் உருவாக்கும் வேலையின் உரிமையை இது கையாளுகிறது. வேலைக்கு தொடர்பில்லாத தனிப்பட்ட படைப்புகளை இது எடுக்கக்கூடாது.",
    hi: "यह आपके बनाए गए काम की स्वामित्व बताता है। इसमें काम से असंबंधित व्यक्तिगत रचनाएँ शामिल नहीं होनी चाहिए।"
  },
  autoRenew: {
    en: "The plan continues and charges you again unless you cancel in time. A fair version makes cancellation easy and gives clear notice.",
    ta: "நீங்கள் சமயத்தில் ரத்து செய்யாவிட்டால் திட்டம் தொடர்ந்து கட்டணம் வசூலிக்கும். நல்ல விதி எளிய ரத்து மற்றும் தெளிவான அறிவிப்பு தரும்.",
    hi: "समय पर रद्द न करने पर योजना आगे बढ़ती है और फिर से शुल्क लेती है। उचित रूप में रद्द करना आसान और सूचना स्पष्ट होनी चाहिए।"
  },
  cancel: {
    en: "This explains how to cancel. Look for hidden steps, fees or a window that closes before you notice.",
    ta: "ரத்து செய்யும் முறையை இது விளக்குகிறது. மறைக்கப்பட்ட படிகள், கட்டணங்கள் அல்லது குறுகிய காலம் உள்ளதா எனப் பார்க்கவும்.",
    hi: "यह रद्द करने का तरीका बताता है। छिपे चरणों, शुल्क या कम समय सीमा पर ध्यान दें।"
  },
  price: {
    en: "This allows the other side to change cost or terms. It should require notice and let you leave without penalty.",
    ta: "செலவு அல்லது விதிமுறைகளை மாற்ற இது அனுமதிக்கிறது. முன்னறிவிப்பு தேவைப்பட வேண்டும் மற்றும் தண்டனையின்றி வெளியேறும் வாய்ப்பு இருக்க வேண்டும்.",
    hi: "यह दूसरे पक्ष को लागत या शर्तें बदलने देता है। इसमें सूचना और बिना जुर्माने छोड़ने की सुविधा होनी चाहिए।"
  },
  data: {
    en: "This describes what information is collected and shared. You should know who receives it and how to opt out.",
    ta: "என்ன தகவல் சேகரிக்கப்பட்டு பகிரப்படுகிறது என்பதை இது கூறுகிறது. யார் பெறுகிறார்கள், எப்படி விலகலாம் என்பது தெரிய வேண்டும்.",
    hi: "यह बताता है कि क्या जानकारी एकत्र और साझा की जाती है। प्राप्तकर्ता और छोड़ने का तरीका स्पष्ट होना चाहिए।"
  },
  arbitration: {
    en: "This changes how disputes are handled and may remove your usual options. Read it before agreeing.",
    ta: "இது தகராறு தீர்க்கும் முறையை மாற்றுகிறது. ஒப்புக்கொள்வதற்கு முன் கவனமாகப் படிக்கவும்.",
    hi: "यह विवाद समाधान का तरीका बदलता है। सहमत होने से पहले इसे पढ़ें।"
  },
  liability: {
    en: "This limits what the other side must pay if something goes wrong. It should not remove responsibility for serious failures.",
    ta: "பிரச்சினை ஏற்பட்டால் மறுபக்கம் செலுத்த வேண்டிய தொகையை இது கட்டுப்படுத்துகிறது. தீவிர தவறுக்கான பொறுப்பை நீக்கக்கூடாது.",
    hi: "यह तय करता है कि गड़बड़ी पर दूसरा पक्ष कितना देगा। गंभीर लापरवाही की ज़िम्मेदारी नहीं हटानी चाहिए।"
  },
  loan: {
    en: "This sets the repayment terms and charges for ending the loan early. The total payable amount should be easy to calculate.",
    ta: "திருப்பிச் செலுத்தும் விதிமுறைகளையும் முன்கூட்டியே மூடும் கட்டணங்களையும் இது நிர்ணயிக்கிறது. மொத்த தொகை எளிதில் கணக்கிடக்கடியதாக இருக்க வேண்டும்.",
    hi: "यह भुगतान की शर्तें और समय से पहले बंद करने के शुल्क तय करता है। कुल देय राशि आसानी से निकाली जा सकनी चाहिए।"
  }
};

const GENERIC: Record<Locale, string> = {
  en: "This clause sets a rule for the agreement. Check what you must do, what the other side must do, and when the rule applies.",
  ta: "இந்த உள்ளடக்கம் ஒப்பந்தத்திற்கு ஒரு விதியை நிர்ணயிக்கிறது. நீங்கள் என்ன செய்ய வேண்டும், மறுபக்கம் என்ன செய்ய வேண்டும், எப்போது இது பொருந்தும் என்பதைப் பார்க்கவும்.",
  hi: "यह खंड समझौते का एक नियम तय करता है। देखें कि आपको क्या करना है, दूसरे पक्ष को क्या करना है और यह कब लागू होता है।"
};

function keyForClause(clause: Clause): RewriteKey | null {
  for (const entry of PATTERNS) {
    if (entry.test.test(clause.text)) return entry.key;
  }
  return null;
}

export function rewriteClause(
  clause: Clause,
  locale: Locale = "en",
  findings: Finding[] = []
): string {
  const key = keyForClause(clause);
  const base = key ? TEMPLATES[key][locale] : GENERIC[locale];
  const relevant = findings.filter((finding) => finding.clauseId === clause.id);
  if (relevant.length === 0) return base;

  const lead = relevant[0];
  const suffix: Record<Locale, string> = {
    en: ` Watch point: ${excerpt(lead.explanation, 120)}`,
    ta: ` கவனிக்க வேண்டியது: ${excerpt(lead.explanation, 120)}`,
    hi: ` ध्यान देने वाली बात: ${excerpt(lead.explanation, 120)}`
  };
  return `${base}${suffix[locale]}`;
}

export function rewriteDocument(
  clauses: Clause[],
  findings: Finding[],
  documentType: DocType,
  locale: Locale = "en"
): Array<{ clauseId: string; original: string; plain: string }> {
  void documentType;
  return clauses.map((clause) => ({
    clauseId: clause.id,
    original: clause.text,
    plain: rewriteClause(clause, locale, findings)
  }));
}
