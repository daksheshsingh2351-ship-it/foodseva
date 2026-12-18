export type AppLanguage = "en" | "hi" | "mr" | "gu";

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: "English",
  hi: "हिन्दी",
  mr: "मराठी",
  gu: "ગુજરાતી",
};

export const UI_TRANSLATIONS: Record<
  AppLanguage,
  {
    brand: string;
    subtitle: string;
    foodFeed: string;
    mumbaiMap: string;
    myClaims: string;
    createListing: string;
    myListings: string;
    verifyPickup: string;
    impact: string;
    adminConsole: string;
    signOut: string;
    mealsRescued: string;
    foodWeightKg: string;
    co2SavedKg: string;
    verifiedPickups: string;
    activeBatches: string;
    portionsOpen: string;
  }
> = {
  en: {
    brand: "SecondServe (Mangaud FoodHelp)",
    subtitle: "Mumbai Surplus Food Rescue",
    foodFeed: "Food Feed",
    mumbaiMap: "3D Mumbai Map",
    myClaims: "My Claims",
    createListing: "Create Listing",
    myListings: "My Listings",
    verifyPickup: "Verify Pickup",
    impact: "Impact",
    adminConsole: "Trust Console",
    signOut: "Sign out",
    mealsRescued: "Meals Rescued",
    foodWeightKg: "Food Saved (kg)",
    co2SavedKg: "CO2 Prevented (kg)",
    verifiedPickups: "Verified Pickups",
    activeBatches: "Active Batches",
    portionsOpen: "Portions Open",
  },
  hi: {
    brand: "सेकंडसर्व (मंगाउद फूडहेल्प)",
    subtitle: "मुंबई अधिशेष भोजन बचाव",
    foodFeed: "भोजन फ़ीड",
    mumbaiMap: "3D मुंबई मैप",
    myClaims: "मेरे दावे",
    createListing: "लिस्टिंग बनाएं",
    myListings: "मेरी लिस्टिंग",
    verifyPickup: "पिकअप सत्यापित करें",
    impact: "प्रभाव डैशबोर्ड",
    adminConsole: "ट्रस्ट कंसोल",
    signOut: "साइन आउट",
    mealsRescued: "बचाए गए भोजन",
    foodWeightKg: "बचाया गया भोजन (kg)",
    co2SavedKg: "CO2 बचत (kg)",
    verifiedPickups: "सत्यापित पिकअप",
    activeBatches: "सक्रिय बैच",
    portionsOpen: "उपलब्ध हिस्से",
  },
  mr: {
    brand: "सेकंडसर्व (मंगाउद फूडहेल्प)",
    subtitle: "मुंबई अतिरिक्त अन्न मदत",
    foodFeed: "अन्न फीड",
    mumbaiMap: "3D मुंबई नकाशा",
    myClaims: "माझे दावे",
    createListing: "लिस्टिंग तयार करा",
    myListings: "माझ्या लिस्टिंग्ज",
    verifyPickup: "पिकअप तपासा",
    impact: "प्रभाव डॅशबोर्ड",
    adminConsole: "ट्रस्ट कंसोल",
    signOut: "साइन आउट",
    mealsRescued: "वाचवलेले जेवण",
    foodWeightKg: "वाचवलेले अन्न (kg)",
    co2SavedKg: "CO2 बचत (kg)",
    verifiedPickups: "सत्यापित पिकअप",
    activeBatches: "सक्रिय बॅचेस",
    portionsOpen: "उपलब्ध भाग",
  },
  gu: {
    brand: "સેકન્ડસર્વ (મંગાઉદ ફૂડહેલ્પ)",
    subtitle: "મુંબઈ વધારાનો ખોરાક બચાવ",
    foodFeed: "ફૂડ ફીડ",
    mumbaiMap: "3D મુંબઈ નકશો",
    myClaims: "મારા ક્લેમ",
    createListing: "લિસ્ટિંગ બનાવો",
    myListings: "મારા લિસ્ટિંગ્સ",
    verifyPickup: "પિકઅપ ચકાસો",
    impact: "ઇમ્પેક્ટ ડેશબોર્ડ",
    adminConsole: "ટ્રસ્ટ કન્સોલ",
    signOut: "સાઇન આઉટ",
    mealsRescued: "બચાવેલ ભોજન",
    foodWeightKg: "બચાવેલ ખોરાક (kg)",
    co2SavedKg: "CO2 બચત (kg)",
    verifiedPickups: "ચકાસાયેલ પિકઅપ",
    activeBatches: "સક્રિય બેચ",
    portionsOpen: "ઉપલબ્ધ ભાગ",
  },
};
